import { aisleLayout, CABINS, rim, ROW_DEPTH, SECTORS, SOUTH_SERVICE, tread, type Point, type SectorId } from '../model/layout.ts';

export interface Block {
  id: string;
  stand: SectorId;
  number: number;
  start: number;
  end: number;
}

export interface Seat {
  id: string;
  block: Block;
  row: number;
  number: number;
  position: Point;
}

const codes: Record<SectorId, string> = { poniente: 'P', oriente: 'A', norte: 'N', sur: 'S' };
const pad = (number: number) => String(number).padStart(2, '0');

export const locations = SECTORS.map(stand => {
  const blocks: Block[] = [];
  for (const [start, end] of stand.sections) {
    const aisle = aisleLayout(start, end);
    for (let i = 0; i < aisle.count; i++) {
      const number = blocks.length + 1;
      blocks.push({
        id: codes[stand.id] + '-B' + pad(number), stand: stand.id, number,
        start: start + i * aisle.step + .82,
        end: start + (i + 1) * aisle.step - .82,
      });
    }
  }
  return { ...stand, blocks };
});

export const rowOptions = (block: Block) => {
  const stand = locations.find(item => item.id === block.stand)!;
  return Array.from({ length: stand.rows }, (_, i) => i + 1).filter(row => seatsInRow(block, row).length);
};

export function seatsInRow(block: Block, row: number): Seat[] {
  const stand = SECTORS.find(item => item.id === block.stand);
  if (!stand || !Number.isInteger(row) || row < 1 || row > stand.rows) return [];
  const { depth, height } = tread(row - 1);
  const count = Math.floor((block.end - block.start) / .54);
  return Array.from({ length: count }, (_, i) => {
    const station = block.start + (block.end - block.start) * (i + .5) / count;
    const number = i + 1;
    return {
      id: block.id + '-F' + pad(row) + '-A' + pad(number),
      block, row, number,
      position: rim(station, depth + ROW_DEPTH * .55, height + .145),
    };
  }).filter(seat => {
    const [x, y, z] = seat.position;
    // Las plazas que coinciden con las cabinas o volúmenes de servicio del modelo no son seleccionables.
    if (block.stand === 'poniente' && x < -54.78) {
      if (x < -56.27 || CABINS.some(cabin => Math.abs(z - cabin.z) < cabin.width * .5 + .15)) {
        return false;
      }
    }
    if (block.stand === 'sur' && y < 3.44) {
      return !SOUTH_SERVICE.some(volume => Math.abs(x - volume.x) < volume.width * .5 + .55 && Math.abs(z - volume.z) < 4.15);
    }
    return true;
  });
}

export function findSeat(value: string): Seat | undefined {
  const match = value.trim().toUpperCase().match(/^([PANS])[\s-]*B(\d{1,2})[\s-]*F(\d{1,2})[\s-]*A(\d{1,2})$/);
  if (!match) return;
  const block = locations.flatMap(stand => stand.blocks).find(item => item.id === match[1] + '-B' + pad(Number(match[2])));
  if (block) return seatsInRow(block, Number(match[3])).find(seat => seat.number === Number(match[4]));
}

export function seatDistance(seat: Seat) {
  return Math.hypot(seat.position[0], seat.position[2]);
}
