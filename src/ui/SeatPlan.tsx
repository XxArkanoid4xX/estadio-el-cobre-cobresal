import { useState, type FormEvent } from 'react';
import { MapPin, Search } from 'lucide-react';
import { findSeat, locations, rowOptions, seatsInRow, type Block, type Seat } from '../data/locations.ts';
import { FIELD, ROW_DEPTH, rim, type SectorId } from '../model/layout.ts';

const labels: Record<SectorId, { text: string; x: number; z: number }> = {
  norte: { text: 'Norte', x: 0, z: -68 }, oriente: { text: 'Andes', x: 55, z: 0 },
  sur: { text: 'Sur', x: 0, z: 71 }, poniente: { text: 'Principal', x: -55, z: 0 },
};
const bounds = { x: 76, z: 83 };
const example = 'P-B02-F05-A07';

function outline(start: number, end: number, depth: number) {
  const steps = Math.ceil((end - start) / 2);
  const trace = (offset: number, reverse: boolean) => Array.from({ length: steps + 1 }, (_, i) => {
    const [x, , z] = rim(start + (end - start) * (reverse ? steps - i : i) / steps, offset, 0);
    return x.toFixed(2) + ',' + z.toFixed(2);
  });
  return trace(0, false).concat(trace(depth, true)).join(' ');
}

const diagram = locations.map(stand => ({
  id: stand.id,
  blocks: stand.blocks.map(block => ({ id: block.id, points: outline(block.start, block.end, stand.rows * ROW_DEPTH) })),
}));

export interface PlanSelection {
  stand: SectorId|null;
  block: Block|null;
  row: number|null;
}

interface Props {
  selection: PlanSelection;
  selected: Seat|null;
  onStand: (stand: SectorId) => void;
  onBlock: (block: Block|undefined) => void;
  onRow: (row: number|null) => void;
  onSeat: (seat: Seat) => void;
}

export function SeatPlan({ selection, selected, onStand, onBlock, onRow, onSeat }: Props) {
  const [query, setQuery] = useState('');
  const [error, setError] = useState(false);
  const { stand: standId, block, row } = selection;
  const stand = locations.find(item => item.id === standId);
  const seats = block && row ? seatsInRow(block, row) : [];

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const seat = findSeat(query);
    setError(!seat);
    if (seat) {
      setQuery(seat.id);
      onSeat(seat);
    }
  }

  return <aside id="plano" className="seat-plan" aria-labelledby="plan-title" tabIndex={-1}>
    <div className="plan-heading">
      <h3 id="plan-title">Plano de asientos</h3>
      <span>Referencial</span>
    </div>
    <p className="plan-note">Distribución, filas y códigos propios de esta reconstrucción. Consulta a Cobresal por tu localidad oficial.</p>
    <div className="seat-map" role="group" aria-label="Tribunas en el plano">
      <svg viewBox={[-bounds.x, -bounds.z, bounds.x * 2, bounds.z * 2].join(' ')} aria-hidden="true">
        <rect fill="#263c2d" x={-FIELD.width / 2} y={-FIELD.length / 2} width={FIELD.width} height={FIELD.length} rx="1"/>
        <g fill="none" stroke="#90a58b" strokeWidth=".75">
          <rect x={-FIELD.width / 2} y={-FIELD.length / 2} width={FIELD.width} height={FIELD.length} rx="1"/>
          <path d={`M${-FIELD.width/2} 0 h${FIELD.width} M-20 -52.5 v16 h40 v-16 M-20 52.5 v-16 h40 v16`}/>
          <circle r="9.15"/>
        </g>
        {diagram.map(item => <g key={item.id} data-active={item.id === standId}>
          {item.blocks.map(entry => <polygon key={entry.id} points={entry.points} data-active={entry.id === block?.id}/>)}
        </g>)}
        {selected && <circle className="plan-pin" cx={selected.position[0]} cy={selected.position[2]} r="2.7"/>}
      </svg>
      {locations.map(item => {
        const label = labels[item.id];
        return <button type="button" key={item.id} aria-label={label.text+' en el plano · '+item.name}
          aria-pressed={item.id === standId} onClick={() => onStand(item.id)}
          style={{ left: (label.x+bounds.x)/(bounds.x*2)*100+'%', top: (label.z+bounds.z)/(bounds.z*2)*100+'%' }}>
          {label.text}
        </button>;
      })}
    </div>
    <div className="plan-fields">
      <div>
        <label htmlFor="plan-block">Sector</label>
        <select id="plan-block" value={block?.id ?? ''} disabled={!stand} onChange={event => onBlock(stand?.blocks.find(item => item.id === event.target.value))}>
          <option value="">{stand ? 'Elige un sector' : 'Elige una tribuna'}</option>
          {stand?.blocks.map(item => <option key={item.id} value={item.id}>Sector {item.number}</option>)}
        </select>
      </div>
      <div>
        <label htmlFor="plan-row">Fila</label>
        <select id="plan-row" disabled={!block} value={row ?? ''} onChange={event => onRow(Number(event.target.value) || null)}>
          <option value="">Elige una fila</option>
          {block && rowOptions(block).map(number => <option key={number} value={number}>Fila {number}</option>)}
        </select>
      </div>
    </div>
    {seats.length > 0 && <div className="row-seats">
      <div><strong>Asientos · Fila {row}</strong><span>Vista hacia la cancha</span></div>
      <div className="seat-buttons" role="group" aria-label={`Asientos de fila ${row}`}>
        {seats.map(seat => <button key={seat.id} type="button" aria-label={'Asiento '+seat.number}
          aria-pressed={selected?.id === seat.id} onClick={() => onSeat(seat)}>{seat.number}</button>)}
      </div>
    </div>}
    <form className="seat-search" onSubmit={search} role="search" aria-label="Buscar un asiento">
      <label htmlFor="seat-code">Buscar por código</label>
      <div><input id="seat-code" autoComplete="off" autoCapitalize="characters" spellCheck={false}
        maxLength={32} placeholder={example} value={query} onChange={event => { setQuery(event.target.value); setError(false); }}
        aria-invalid={error} aria-describedby="code-help" required/>
        <button type="submit" aria-label="Buscar asiento"><Search size={18} aria-hidden="true"/></button>
      </div>
      <p id="code-help" role={error?'alert':undefined}>
        {error ? 'No encontramos ese asiento. Revisa el código del plano.' : 'Ejemplo de código referencial: '+example}
      </p>
    </form>
    <details className="plan-guide">
      <summary><MapPin size={15} aria-hidden="true"/> Del plano a la cancha</summary>
      <ol>
        <li>Elige una tribuna, un sector y una fila en el plano.</li>
        <li>Selecciona un asiento. Arrastra para mirar desde ese punto y usa el zoom.</li>
        <li>Vuelve al plano para comparar con otra localidad.</li>
      </ol>
    </details>
  </aside>;
}
