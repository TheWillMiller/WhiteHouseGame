'use client';
import { PUTTS, type PuttingState } from '@/lib/putting';

export function PuttingControls({ state, onAim, onPower, onAction }: {
  state: PuttingState;
  onAim: (angle: number) => void;
  onPower: (power: number) => void;
  onAction: (action: 'shoot' | 'reset' | 'pause' | 'exit', start?: number) => void;
}) {
  const locked = state.phase !== 'ready' || state.paused;
  return <section className="putting-controls" aria-label="Putting practice">
    <div className="putting-heading"><div><small>SOUTH LAWN PUTTING CLUB</small><h2>{state.name}</h2></div><button onClick={() => onAction('exit')} aria-label="Exit putting" aria-keyshortcuts="Escape">Exit</button></div>
    <div className="putting-score"><span><strong>{state.strokes}</strong> {state.strokes === 1 ? 'stroke' : 'strokes'}</span><span>Par {state.par}</span><span>{state.distance.toFixed(1)} m to cup</span></div>
    <output className="putting-status" aria-live="polite">{state.paused ? 'Paused. Your ball will wait.' : state.message}</output>
    <label className="putting-start">Starting position <select aria-label="Putting starting position" value={state.start} onChange={e => onAction('reset', Number(e.target.value))}>{PUTTS.map((putt, index) => <option value={index} key={putt.name}>{putt.name} · par {putt.par}</option>)}</select></label>
    <div className="putting-sliders">
      <label>Aim <span>{Math.round(state.angle * 180 / Math.PI)}°</span><input aria-label="Putting aim" aria-valuetext={`${Math.round(state.angle * 180 / Math.PI)} degrees`} type="range" min="-180" max="180" step="1" value={state.angle * 180 / Math.PI} disabled={locked} onChange={e => onAim(Number(e.target.value) * Math.PI / 180)}/></label>
      <label>Power <span>{Math.round(state.power * 100)}%</span><input aria-label="Putting power" aria-valuetext={`${Math.round(state.power * 100)} percent`} type="range" min="1" max="100" step="1" value={Math.round(state.power * 100)} disabled={locked} onChange={e => onPower(Number(e.target.value) / 100)}/></label>
    </div>
    <div className="putting-buttons"><button className="putting-hit" aria-keyshortcuts="Space" disabled={locked} onClick={() => onAction('shoot')}>{state.phase === 'rolling' ? 'Rolling…' : state.phase === 'holed' ? 'Holed!' : 'Putt'}</button><button aria-keyshortcuts="P" onClick={() => onAction('pause')}>{state.paused ? 'Resume' : 'Pause'}</button><button aria-keyshortcuts="R" onClick={() => onAction('reset')}>{state.phase === 'holed' ? 'Replay' : 'Reset'}</button></div>
    <p className="putting-help">Tap or drag the green to aim; Putt takes the shot. <span>← → aim · ↑ ↓ power · Space putt · P pause · R reset · Esc exit.</span></p>
  </section>;
}
