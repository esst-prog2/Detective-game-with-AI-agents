import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { caseRegistry, createCaseRegistry } from '../src/cases/registry.js';
import { greyhaven } from '../src/cases/greyhaven.js';
import { greyhavenPreview } from '../src/cases/greyhaven-preview.js';
import { createInvestigationServer } from '../src/http-api.js';
import { createSessionStore } from '../src/investigation-sessions.js';
import { runCli } from '../src/cli.js';

const registry = createCaseRegistry({ definitions: [greyhaven], defaultCaseId: 'greyhaven' });
const stations = [
  ['reception', ['chart-room','upper-terrace','boathouse'], ['mara-vale','ruth-bell'], ['archive-schedule','bell-deposition']],
  ['chart-room', ['reception','upper-terrace'], [], ['chart-room-desk']],
  ['upper-terrace', ['reception','chart-room','ferry-office'], ['iris-vale','bea-lorne'], ['terrace-sightline','research-copies','copy-inventory']],
  ['ferry-office', ['boathouse','upper-terrace'], ['jonah-reed','nell-pike'], ['ferry-watchbook','crew-correction']],
  ['boathouse', ['reception','ferry-office'], ['owen-vale'], ['pump-worksheet','repayment-demand']],
];
test('unpublished physical package, approved graph, personnel, introductions and ten receipts', async () => {
  assert.equal(caseRegistry.resolve('greyhaven'), null);
  assert.deepEqual(registry.list(), [{ id: 'greyhaven', mode: 'full', title: 'The Last Bell at Greyhaven' }]);
  const game = registry.createInvestigation('greyhaven', { performer: { perform() { assert.fail('unexpected provider call'); } } });
  const initial = game.getPublicView();
  assert.equal(initial.currentLocationId, 'reception');
  assert.equal(initial.rooms.length, 5);
  assert.equal(initial.evidence.length, 10);
  assert.equal(initial.suspects.length, 7);
  assert.equal(game.travelTo('ferry-office').code, 'travel_unavailable');
  assert.doesNotMatch(JSON.stringify(initial), /murdererId|epistemics|concealedFact|ultimatum|20:36|band stub numbered 41|Secure an acknowledgment/);
  for (const [id, exits, people, records] of stations) {
    assert.equal(game.travelTo(id).kind, 'travel');
    const view = game.getPublicView();
    const room = view.rooms.find(room => room.id === id);
    assert.deepEqual(room.connections, exits);
    assert.ok(room.description);
    assert.deepEqual(view.suspects.filter(person => person.locationId === id).map(person => person.id), people);
    assert.deepEqual(view.evidence.filter(item => item.locationId === id).map(item => item.id), records);
    for (const person of people) {
      const npc = game.getPublicSuspect(person);
      const supporting = ['nell-pike','bea-lorne'].includes(person);
      assert.equal(npc.accusationEligible === false, supporting);
      for (const confirmed of [false, true]) assert.equal(game.resolveAccusation(person, confirmed).code, supporting ? 'ineligible_accusation' : 'investigation_incomplete');
      const answer = await game.interact(person, { choiceId: 'ask-relationship-with-victim' });
      assert.equal(answer.kind, 'answer');
      assert.ok(answer.dialogue.includes(npc.dossier.background));
      assert.equal((await game.interact(person, { choiceId: 'present-pump-payment' })).code, 'dialogue_option_unavailable');
    }
    for (const record of records) {
      const sheet = game.inspectPublicEvidence(record);
      assert.equal(sheet.id, record);
      assert.deepEqual(game.inspectPublicEvidence(record), sheet);
    }
  }
  assert.equal(game.receivedObservations().length, 10);
  assert.equal(game.getLifecycle().status, 'active');
  const sheets = Object.fromEntries(game.receivedObservations().map(item => [item.id,item.description]));
  for (const original of greyhavenPreview.data.evidence) assert.equal(sheets[original.id], original.description);
  for (const [id, terms] of Object.entries({
    'chart-room-desk': ['41','Ferry office—direct line','beside the chair'], 'archive-schedule': ['20:37','appointments'],
    'ferry-watchbook': ['20:30','20:36–37','20:42','not a transcript','Chart room—direct line'],
    'terrace-sightline': ['At the glass','From the bench','inner door'], 'bell-deposition': ['shared lower shelf','signed receipt','before trial'],
    'research-copies': ['copies','three days'], 'crew-correction': ['Nell brought her own','same hand'], 'copy-inventory': ['Bea brought','receipt copy and a letter copy'],
  })) for (const term of terms) assert.ok(sheets[id].includes(term), id + ' missing ' + term);
  assert.deepEqual(registry.createInvestigation().getPublicView(), initial);
});

test('public HTTP refuses remote inspection and all verdicts without advancing revision or leaking facts', async t => {
  const server = createInvestigationServer({ store: createSessionStore({ registry }) });
  server.listen(0,'127.0.0.1'); await once(server,'listening');
  t.after(() => new Promise(resolve => { server.closeAllConnections(); server.close(resolve); }));
  const root = 'http://127.0.0.1:' + server.address().port + '/api/investigations';
  const post = async (url, body) => (await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})).json();
  const { data } = await post(root,{});
  const url = root + '/' + data.sessionId;
  for (const person of data.state.suspects) {
    const reply = await post(url + '/accusations',{suspectId:person.id,confirmed:true,expectedRevision:0});
    assert.equal(reply.error.code, person.accusationEligible === false ? 'ineligible_accusation' : 'investigation_incomplete');
    assert.equal(reply.data,null);
  }
  assert.equal((await post(url+'/evidence/inspect',{evidenceId:'chart-room-desk',expectedRevision:0})).error.code,'evidence_not_here');
  assert.deepEqual((await (await fetch(url)).json()).data,data);
});

test('CLI offers the three distinct chart-room controls, reads a complete first sheet and focuses later review', async () => {
  for (const first of ['1','2','3']) {
    const entries = ['1','2','/choices','1','6','1','2',first,'2','2','7','4','5'];
    let output = '';
    const game = registry.createInvestigation();
    await runCli({ write: text => { output += text; }, ask: async () => { assert.ok(entries.length); return entries.shift(); } }, { game, caseId: 'greyhaven' });
    assert.match(output,/after breakfast/);
    assert.match(output,/Ruth Bell: .*district nurse/);
    assert.match(output,/1\. Desk and blotter\s+2\. Fixed telephone\s+3\. Chart weight/);
    assert.match(output,/clean patch[\s\S]+Ferry office—direct line[\s\S]+on the floor/);
    assert.match(output,/Fixed telephone: The fixed handset/);
    assert.match(output,/Final accusations are unavailable/);
    assert.equal(game.receivedObservations().length,1);
  }
});
