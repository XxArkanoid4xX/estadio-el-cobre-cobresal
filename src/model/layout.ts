export type Point = [x: number, y: number, z: number];
export type SectorId = 'poniente' | 'oriente' | 'norte' | 'sur';
export interface Sector {
  id: SectorId;
  name: string;
  description: string;
  sections: ReadonlyArray<readonly [number, number]>;
  rows: number;
  focus: Point;
}

export const FIELD = { width: 75, length: 105 } as const;
export const GROUND = -.18;
export const ROW_DEPTH = .72;
export const ROW_RISE = .35;
export const CABINS = [-31,-16.4,0,16.4,31].map(z=>({z,width:Math.abs(z)<30?9.4:7.7}));
export const SOUTH_SERVICE = [{x:-20,z:68.8,width:25},{x:17.4,z:70.2,width:17.9}];
const X = 29, Z = 45, RADIUS = 16.85;
const arc = Math.PI * RADIUS / 2;
const length = Z * 2;
const width = X * 2;
const northEnd = length + width + arc * 2;
const westEnd = northEnd + length;
export const PERIMETER = westEnd + width + arc * 2;

export const SECTORS: readonly Sector[] = [
  { id: 'poniente', name: 'Tribuna principal', description: 'Tribuna principal, con cubierta central y cabinas en la parte alta.',
    sections: [[northEnd + 1.7, westEnd - 2.1]], rows: 15, focus: [-49, 2.8, 0] },
  { id: 'oriente', name: 'Galería Andes', description: 'La gradería abierta mira hacia las cabinas y la cubierta de enfrente.',
    sections: [[1.9, length - 1.9]], rows: 10, focus: [49, 2.4, 0] },
  { id: 'norte', name: 'Sergio Salgado', description: 'Cabecera norte. Lleva el nombre del histórico goleador de Cobresal.',
    sections: [[length + 2.5, northEnd - 3]], rows: 12, focus: [0, 2.55, -64] },
  { id: 'sur', name: 'Ever Cantero', description: 'Cabecera sur. Su nombre homenajea al delantero campeón en 2015.',
    sections: [[westEnd + 4, westEnd + arc + 3], [westEnd + arc + width - 3, PERIMETER - 4.6]], rows: 8, focus: [0, 2.4, 62] },
];

export function rim(station: number, depth: number, height: number): Point {
  let s = ((station % PERIMETER) + PERIMETER) % PERIMETER;
  const r = RADIUS + depth;
  if (s < length) return [X + r, height, Z - s];
  s -= length;
  if (s < arc) return [X + r * Math.cos(s / RADIUS), height, -Z - r * Math.sin(s / RADIUS)];
  s -= arc;
  if (s < width) return [X - s, height, -Z - r];
  s -= width;
  if (s < arc) return [-X - r * Math.sin(s / RADIUS), height, -Z - r * Math.cos(s / RADIUS)];
  s -= arc;
  if (s < length) return [-X - r, height, -Z + s];
  s -= length;
  if (s < arc) return [-X - r * Math.cos(s / RADIUS), height, Z + r * Math.sin(s / RADIUS)];
  s -= arc;
  if (s < width) return [-X + s, height, Z + r];
  s -= width;
  return [X + r * Math.sin(s / RADIUS), height, Z + r * Math.cos(s / RADIUS)];
}

export function aisleLayout(start: number, end: number) {
  const count = Math.max(2, Math.round((end - start) / 16));
  return { count, step: (end - start) / count };
}

export function tread(row: number) {
  return { depth: ROW_DEPTH * row, height: .69 + ROW_RISE * row };
}
