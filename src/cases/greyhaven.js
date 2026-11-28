// Server-side development package. Only occupation and public family ties enter introductions.
import { greyhavenPreview } from './greyhaven-preview.js';

const title = 'The Last Bell at Greyhaven';
const rooms = [
  ['reception', 'Reception', 'Wet coats and lifeboat photographs surround the archive table. Dry archive overflow is stored on the shared lower linen shelf.', ['chart-room', 'upper-terrace', 'boathouse']],
  ['chart-room', 'Chart room', 'A desk lamp lights scattered ink and an overturned chair.', ['reception', 'upper-terrace']],
  ['upper-terrace', 'Upper terrace', 'The sheltered bench and glazed door give different views of the desk. The ferry-office clock faces the terrace.', ['reception', 'chart-room', 'ferry-office']],
  ['boathouse', 'Boathouse', 'The pump bench faces the open office hatch.', ['reception', 'ferry-office']],
  ['ferry-office', 'Ferry office', 'The bell rope hangs beside the handset at the open hatch.', ['boathouse', 'upper-terrace']],
].map(([id, name, description, connections]) => ({ id, name, description, connections }));

const topic = 'relationship_with_victim';
const people = [
  ['mara-vale', 'Mara Vale', 'reception', 'Guesthouse proprietor', 'I keep the guesthouse. Adrian was my brother.', 'Keep the household together.'],
  ['owen-vale', 'Owen Vale', 'boathouse', 'Rescue mechanic', 'I work on the rescue launch. Adrian was my uncle.', 'Keep the launch working.'],
  ['iris-vale', 'Iris Vale', 'upper-terrace', 'Oral historian', 'Adrian was my father. I work as an oral historian.', 'Preserve an accurate archive.'],
  ['ruth-bell', 'Ruth Bell', 'reception', 'Retired district nurse', 'I was the district nurse. I am retired now.', 'Secure an acknowledgment before the archive handover.'],
  ['jonah-reed', 'Jonah Reed', 'ferry-office', 'Shore ferry operator', 'I operate the ferry from the shore.', 'Give a fair account of the service.'],
  ['nell-pike', 'Nell Pike', 'ferry-office', 'Returning deckhand', 'I work on deck. I have come back from ferry duty.', 'Have the delay recorded honestly.'],
  ['bea-lorne', 'Bea Lorne', 'upper-terrace', 'Local-history editor', 'I edit local history. I came this morning for the archive work.', 'Correct the publication and respect her source.'],
];
const suspects = people.map(([id, name, locationId, role, introduction, motive]) => {
  const prior = greyhavenPreview.data.suspects.find(person => person.id === id);
  const relationshipToVictim = prior?.relationshipToVictim ?? (id === 'iris-vale' ? "Adrian's daughter." : role);
  return { id, name, locationId, accusationEligible: !['nell-pike', 'bea-lorne'].includes(id),
    personality: role, motive, relationshipToVictim, privateFacts: [], permittedLie: { enabled: false },
    publicDossier: { role, relationshipToVictim, background: introduction, relationships: prior?.publicDossier.relationships ?? [] },
    responses: { [topic]: { approvedContent: introduction, fallbackText: introduction } } };
});

function record(id, name, locationId, sections) {
  return { id, name, locationId, hotspots: sections.map(([label]) => label),
    description: sections.map(([, passage]) => passage).join('\n\n') };
}
const originalRecord = (id, label) => ({ ...greyhavenPreview.data.evidence.find(item => item.id === id), hotspots: [label] });
const evidence = [
  record('chart-room-desk', 'Chart-room scene', 'chart-room', [
    ['Desk and blotter', 'Spilled ink outlines a clean patch on the desk. A torn paper band stub numbered 41 lies under the blotter. The chair is overturned.'],
    ['Fixed telephone', 'The fixed handset is labeled “Ferry office—direct line.”'],
    ['Chart weight', 'A heavy chart weight lies on the floor beside the chair. Its position does not identify who handled it.']]),
  record('archive-schedule', 'Archive schedule', 'reception', [['Archive table', 'Adrian’s evening list reads “20:25 Owen—pump accounts; 20:35 Iris—family papers; 20:37 Ruth—Bell original and petition; 09:00 tomorrow—county archive.” The list records appointments.']]),
  record('ferry-watchbook', 'Ferry service record', 'ferry-office', [
    ['Clock and watchbook', 'The posted departure is 20:30, with a hold for a mooring snag. The operator logged the first signal at 20:30, held at berth, a 20:36–37 call about archive collection, then the repeated signal and departure at 20:42. The log records work instructions, not a transcript.'],
    ['Fixed office handset', 'The handset at the open hatch is labeled “Chart room—direct line.”']]),
  originalRecord('pump-worksheet', 'Pump bench'),
  record('terrace-sightline', 'Terrace sightlines', 'upper-terrace', [
    ['Glazed door', 'At the glass the desk is visible, close enough to read a large numeral on a sealing band. The chart rack blocks the inner doorway. The exterior ferry-office clock faces the terrace.'],
    ['Sheltered bench', 'From the bench the lit threshold is visible. Neither the desk nor the inner door can be seen from here.']]),
  record('bell-deposition', 'Folder on the shared shelf', 'reception', [['Communal linen cupboard', 'Under a dry cloth on the shared lower shelf is a folder marked “Bell deposition—original”, with a torn band numbered 41 and an ink smear. The engineer’s statement describes the board overruling Elias. Adrian’s signed receipt records delivery before trial.']]),
  record('research-copies', 'Research packet', 'upper-terrace', [['Research satchel', 'Iris’s satchel holds copies of the signed receipt and correspondence, including Adrian’s 15 October offer to describe an omission as a clerical error and Ruth’s request for a signed account before deposit. The cover email records Iris sending copies three days before the gathering.']]),
  originalRecord('repayment-demand', 'Tool tin'),
  record('crew-correction', 'Deck slip', 'ferry-office', [['Nell’s deck slip', 'Nell brought her own slip back from duty this morning. “Ready” is crossed out in the same hand. The slip records that the line held and the crew stood by.']]),
  record('copy-inventory', 'Working inventory', 'upper-terrace', [['Bea’s working sheet', 'Bea brought this working inventory for the archive. Under the heading “Bell deposition” she lists two enclosures: a receipt copy and a letter copy.']]),
];

const catalog = { schemaVersion: 2, version: 'greyhaven-introductions-v1', evidence: [], comparisons: [],
  profiles: suspects.map(({ id, name, publicDossier }) => ({ suspectId: id, traits: [publicDossier.role],
    speechStyle: { vocabulary: 'Public occupational introduction.', rhythm: 'Brief.' }, pressure: 'Repeat the introduction.',
    conversationalRules: ['Use the public introduction.'], baseline: [0,0,0], deltas: { repeat: [0,0,0], baseless: [0,0,0], evidence: [0,0,0], respect: [0,0,0] },
    framing: { calm: 'Well, ', repeat: 'As I said, ', pressure: 'Please listen. ', clarify: 'To be clear, ' },
    mannerisms: [{ id: 'pause', text: name + ' pauses.' }], social: 'Only introductions are available at this stage.' })),
  cores: suspects.map(({ id, publicDossier }) => ({ id: id + '-introduction', suspectId: id, role: 'base', topic,
    source: { kind: 'authored-testimony', topic }, stance: 'truth', basis: [{ kind: 'known', id: 'introduction' }],
    approvedContent: publicDossier.background, variants: [{ id: 'plain', prefix: '' }, { id: 'brief', prefix: '' }] })),
  policy: { caseId: 'greyhaven', accounts: [], rules: [], epistemics: suspects.map(({ id, publicDossier, motive }) => ({
    suspectId: id, knownFacts: [{ id: 'introduction', description: publicDossier.background }], beliefs: [], concealedFactIds: [], motivation: motive })) } };

export const greyhaven = { id: 'greyhaven', version: 'greyhaven-v1', mode: 'full', publicMetadata: { id: 'greyhaven', title, mode: 'full' },
  data: { title, investigationStage: 'physical', initialLocationId: 'reception', rooms, locations: rooms.map(room => room.name), suspects, evidence,
    victim: { name: 'Adrian Vale', description: 'The constable meets you at Greyhaven after breakfast, before Adrian Vale’s papers are due to leave for the county archive. She secured the rooms after last night’s alarm and has authorized you to inspect the station and speak to the people connected with the gathering. Five stayed to give statements. Nell has returned from ferry duty; Bea has arrived for her arranged archive work. Each has brought her own working papers. The constable has seated people where they can talk this morning. Ask where they were last night.' },
    murdererId: 'ruth-bell' }, catalog, solution: { murdererId: 'ruth-bell' } };
