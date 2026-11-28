import { useState } from 'react';
import { useInvestigation } from '../state/InvestigationProvider.jsx';
import { sceneFor, genericScene, evidenceFor, genericEvidence } from '../presentation/asset-manifest.js';
import Artwork from '../components/Artwork.jsx';
import Portrait from '../components/Portrait.jsx';
import PublicDossier from '../components/PublicDossier.jsx';
import DialoguePanel from '../components/DialoguePanel.jsx';
import ReadingDialog from '../components/ReadingDialog.jsx';
export default function InvestigationScreen({ onAccuse }) {
  const { state, dispatch, client, canAct } = useInvestigation();
  const room = state.snapshot.rooms.find(({ id }) => id === state.snapshot.currentLocationId);
  const people = state.snapshot.suspects.filter(({ locationId }) => locationId === room.id);
  const clues = state.snapshot.evidence.filter(({ locationId }) => locationId === room.id);
  const physical = state.snapshot.investigationStage === 'physical';
  const objects = clues.flatMap(clue => (clue.hotspots ?? [clue.name]).map((label, index) => ({ clue, label, index })));
  const selected = people.find(({ id }) => id === state.suspectId);
  const [inspecting, setInspecting] = useState(null);
  const [reviewing, setReviewing] = useState(null);
  const scene = sceneFor(room.name);
  return <section className={'room-experience ' + (state.screen === 'dialogue' && selected ? 'interrogating' : '')} aria-label={'Investigation in ' + room.name}>
    <Artwork className="room-backdrop" asset={scene} fallback={genericScene} decorative /><div className="room-shade" />
    {state.screen === 'dialogue' && selected ? <DialoguePanel key={selected.id} suspect={selected} /> : <>
      <header className="room-heading"><p className="eyebrow">{physical ? 'GREYHAVEN / CURRENT ROOM' : state.case?.mode === 'preview' ? 'GREYHAVEN PREVIEW / CURRENT ROOM' : 'ASHCROFT MANOR / CURRENT ROOM'}</p><h1 tabIndex="-1">{room.name}</h1><p className="room-description">{room.description ?? scene.caption}</p></header>
      <div className="room-arrival"><span className="eyebrow">THE CASE</span><p>{state.snapshot.victim.description}</p><small>Current whereabouts are not accounts of the night of the murder.</small></div>
      <div className="room-inhabitants" aria-label="People present"><p className="eyebrow">IN THIS ROOM</p>
        {people.length ? people.map((suspect) => <article className="room-person" key={suspect.id}><Portrait suspect={suspect} /><div><h2>{suspect.name}</h2><PublicDossier suspect={suspect} /><button className="primary" disabled={state.endedKnown || state.expired} onClick={() => dispatch({ type: 'SUSPECT', id: suspect.id })}>Speak with {suspect.name} <span aria-hidden="true">→</span></button></div></article>) : <p className="room-empty">Nobody is here to question.</p>}
      </div>
      <aside className="room-objects" aria-label="Evidence in this room"><p className="eyebrow">EXAMINE THE ROOM</p>
        {objects.length ? objects.map(({ clue, label, index }) => <button className="room-object" key={clue.id + index} disabled={!state.inspected[clue.id] && !canAct} onClick={async () => { if (state.inspected[clue.id]) setReviewing({ id: clue.id, index, label, focused: !!clue.hotspots }); else { setInspecting(clue.id); await client.inspect(clue.id); } }}><Artwork asset={evidenceFor(clue.id)} fallback={genericEvidence} decorative /><span>{label}<small>{state.inspected[clue.id] ? 'Review observation' : 'Inspect evidence'}</small></span><span aria-hidden="true">↗</span></button>) : <p className="room-empty">No case evidence is recorded in this room.</p>}
        {inspecting && state.inspected[inspecting] && <div className="room-observation" role="status"><h3>{state.inspected[inspecting].name}</h3><p>{state.inspected[inspecting].description.split('\n\n').map((part, index) => <span key={index} style={{ display: 'block' }}>{clues.find(item => item.id === inspecting)?.hotspots?.length > 1 && <strong>{clues.find(item => item.id === inspecting).hotspots[index]} — </strong>}{part}</span>)}</p><button onClick={() => setInspecting(null)}>Close observation</button></div>}
        <button className="room-journal" onClick={() => dispatch({ type: 'NAVIGATE', screen: 'journal' })}>Open evidence journal <small>{state.snapshot.dialogue.inspectedEvidenceIds.length} of {state.snapshot.evidence.length} inspected</small></button>
      </aside>
    </>}
    <footer className="room-exits"><div><span className="eyebrow">LEAVE THE ROOM</span><div className="exit-links">{state.snapshot.rooms.filter(({ id }) => id !== room.id && (!room.connections || room.connections.includes(id))).map((exit) => <button key={exit.id} disabled={!canAct} onClick={() => client.travel(exit.id)}>Go to {exit.name} <span aria-hidden="true">→</span></button>)}</div></div>{physical ? <p role="note">Final accusations are unavailable during physical investigation.</p> : state.case?.mode === 'preview' ? <div role="note" aria-label="Final accusation unavailable"><strong>Final accusation unavailable</strong><p>The full murder cannot be solved in this preview. Continue investigating the repair dispute or start another case.</p></div> : <button className="danger" disabled={!canAct} onClick={() => onAccuse(selected?.id)}>Make an accusation</button>}</footer>
    {reviewing && state.inspected[reviewing.id] && <ReadingDialog title={'Observation — ' + reviewing.label} onClose={() => setReviewing(null)}><p>{reviewing.focused ? state.inspected[reviewing.id].description.split('\n\n')[reviewing.index] : state.inspected[reviewing.id].description}</p></ReadingDialog>}
  </section>;
}
