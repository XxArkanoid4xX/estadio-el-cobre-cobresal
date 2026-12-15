import * as T from 'three';
import { rim, PERIMETER, ROW_DEPTH, SECTORS, tread, type SectorId, type Point } from './layout.ts';
import { MeshBatch, makeLineSegments, metal } from './mesh.ts';

function surface(batch: MeshBatch, a: number, b: number, near: number, far: number, low: number, high: number, color: string) {
  const count = Math.max(1, Math.ceil((b - a) / 2));
  for (let i = 0; i < count; i++) {
    const p = T.MathUtils.lerp(a, b, i / count), q = T.MathUtils.lerp(a, b, (i + 1) / count);
    batch.quad(rim(q, near, low), rim(p, near, low), rim(p, far, high), rim(q, far, high), color);
  }
}

export function buildTerraces() {
  const concrete = new MeshBatch(), paint = new MeshBatch(), rails = new MeshBatch();
  const group = new T.Group(), hitMeshes: T.Mesh[] = [];
  const locked = new T.MeshBasicMaterial({ side: T.DoubleSide });
  const emphasis = new T.MeshBasicMaterial({ color: '#edd295', side: T.DoubleSide });
  const highlights = new Map<SectorId, T.Mesh>();
  for (const sector of SECTORS) {
    const target = new MeshBatch(), highlight = new MeshBatch();
    for (const [start, end] of sector.sections) {
      const size = end - start;
      const aisleCount = Math.max(2, Math.round(size / 16));
      const aisleStep = size / aisleCount;
      const back = tread(sector.rows - 1);
      surface(concrete, start, end, back.depth + ROW_DEPTH, back.depth + ROW_DEPTH + 2.25, back.height, back.height, '#b4a592');
      surface(concrete, start, end, back.depth + ROW_DEPTH + 2.25, back.depth + ROW_DEPTH + 2.25, -.16, back.height, '#9f8e7c');
      surface(concrete, start, end, -.67, -.67, -.13, .69, '#6c8365');
      surface(concrete, start, end, -.68, .018, .69, .69, '#c0b39d');
      surface(highlight, start, end, -.64, -.43, .708, .708, '#ffffff');
      for (let row = 0; row < sector.rows; row++) {
        const { depth, height } = tread(row);
        const below = row ? tread(row - 1).height : .16;
        surface(concrete, start, end, depth, depth + ROW_DEPTH, height, height, row % 2 ? '#bfb2a0' : '#cabeab');
        surface(concrete, start, end, depth, depth, below, height, '#ac9c88');
        surface(target, start, end, depth, depth + ROW_DEPTH, height + .05, height + .05, '#ffffff');
        for (let aisle = 0; aisle < aisleCount; aisle++) {
          const left = start + aisleStep * aisle, right = left + aisleStep;
          // Las diagonales de color siguen las bancas. Los pasillos conservan su ancho.
          const slant = (row / Math.max(1, sector.rows - 1) - .5) * 4.6;
          const split = left + aisleStep * .49 + slant;
          const white = '#e5dfd3', orange = row % 3 === 0 ? '#d65b2d' : '#e76532';
          for (const [a, b, color] of [[left + .63, split, orange], [split, right - .65, white]] as const) {
            if (b > a) {
              surface(paint, a, b, depth + .25, depth + .58, height + .145, height + .145, color);
              surface(paint, a, b, depth + .25, depth + .25, height + .025, height + .145, color);
            }
          }
          if (aisle > 0) {
            surface(concrete, left - .57, left + .57, depth - .34, depth, height - .17, height - .17, '#b2ad96');
            if (row % 3 === 0) {
              rails.beam(rim(left-.58,depth+.2,height),rim(left-.58,depth+.2,height+.76),.025,'#777d72');
              const next = Math.min(row + 3, sector.rows - 1);
              const t = tread(next);
              rails.beam(rim(left-.58,depth+.2,height+.76),rim(left-.58,t.depth+.2,t.height+.76),.024,'#a2a49a');
            }
          }
        }
      }
      const rear = back.depth + ROW_DEPTH + 2;
      for (let s = start; s < end; s += 2.8) {
        rails.beam(rim(s,rear,back.height),rim(s,rear,back.height+.9),.04,'#7e8275');
        rails.beam(rim(s,rear,back.height+.9),rim(Math.min(s+2.8,end),rear,back.height+.9),.032,'#a4a294');
      }
    }
    const proxy = target.mesh(locked, false);
    proxy.visible = false;
    proxy.userData.sector = sector.id;
    hitMeshes.push(proxy);
    const line = highlight.mesh(emphasis, false);
    line.visible = false;
    highlights.set(sector.id, line);
    group.add(proxy, line);
  }
  group.add(concrete.mesh(), paint.mesh(undefined, false), rails.mesh(metal, false));
  return { group, hitMeshes, highlights };
}

export function buildFence() {
  const posts = new MeshBatch(), wires: Point[][] = [];
  const height = 2.15, depth = -1.11;
  for (let s = 0; s < PERIMETER; s += 2.65) {
    const n = Math.min(s + 2.65, PERIMETER);
    posts.beam(rim(s,depth,.04),rim(s,depth,height),.043,'#8d9991');
    posts.beam(rim(s,depth,height),rim(s,depth-.31,height+.34),.031,'#8d9991');
    posts.beam(rim(s,depth,height),rim(n,depth,height),.022,'#aab3a8');
    for(let y=.26;y<height;y+=.2) wires.push([rim(s,depth,y),rim(n,depth,y)]);
    for(let t=s;t<n;t+=.17) wires.push([rim(t,depth,.1),rim(t,depth,height)]);
  }
  const group=new T.Group();
  group.add(posts.mesh(metal,false),makeLineSegments(wires,0xa4b0a1,.22));
  return group;
}
