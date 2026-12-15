import assert from 'node:assert/strict';
import test from 'node:test';
import { findSeat, locations, rowOptions, seatsInRow } from '../src/data/locations.ts';
import { tread } from '../src/model/layout.ts';
import { createCamera } from '../src/view/camera.ts';
import { seatPose, SEATED_EYE_HEIGHT } from '../src/view/seat-camera.ts';

test('Cada código referencial es único, se puede buscar y corresponde a una grada', () => {
  const seen = new Set<string>();
  for (const stand of locations) {
    assert.ok(stand.blocks.length > 1);
    for (const block of stand.blocks) {
      const rows = rowOptions(block);
      assert.ok(rows.length > 2);
      for (const row of rows) {
        const seats = seatsInRow(block, row);
        for (const [i, seat] of seats.entries()) {
          assert.ok(!seen.has(seat.id));
          seen.add(seat.id);
          assert.deepEqual(findSeat(seat.id),seat);
          assert.equal(seat.position[1],tread(row - 1).height + .145);
          if(i>0)assert.ok(Math.hypot(seat.position[0] - seats[i-1].position[0],seat.position[2] - seats[i-1].position[2])>.53);
          if(stand.id==='poniente')assert.ok(seat.position[0]>=-56.27);
        }
      }
    }
  }
  assert.ok(seen.size > 1000);
  assert.equal(findSeat(' p b2 f5 a7 ')?.id,'P-B02-F05-A07');
  assert.equal(findSeat('X-B01-F01-A01'),undefined);
  assert.equal(findSeat('N-B01-F99-A99'),undefined);
  assert.equal(findSeat('N-B01-F00-A01'),undefined);
});

test('Cada cámara toma la altura y posición de su grada y mira hacia el campo', () => {
  const near=seatPose(findSeat('P-B02-F01-A07')!,1.4);
  const next=seatPose(findSeat('P-B02-F01-A08')!,1.4);
  const far=seatPose(findSeat('P-B02-F10-A07')!,1.4);
  const north=seatPose(findSeat('N-B02-F04-A07')!,1.4);
  assert.equal(near.position[1],tread(0).height+.145+SEATED_EYE_HEIGHT);
  assert.equal(near.position[1],next.position[1]);
  assert.notEqual(near.position[2],next.position[2]);
  assert.ok(far.position[1]>near.position[1]&&far.position[0]<near.position[0]);
  assert.ok(north.position[2]<-52.5);
  assert.deepEqual(north.target,[0,.35,0]);
});

test('El controlador sitúa y mantiene la cámara en el asiento durante el giro, zoom y cambio de proporción', (t) => {
  const previous=Object.getOwnPropertyDescriptor(globalThis,'window');
  let reduceMotion=true;
  Object.defineProperty(globalThis,'window',{value:{matchMedia:()=>({matches:reduceMotion})},configurable:true});
  t.after(()=>{
    if(previous)Object.defineProperty(globalThis,'window',previous);
    else Reflect.deleteProperty(globalThis,'window');
  });
  const node=Object.assign(new EventTarget(), {
    style:{}, clientHeight:550, getRootNode:()=>new EventTarget(),
    ownerDocument:new EventTarget(),
  }) as unknown as HTMLCanvasElement;
  const rig=createCamera(node,()=>{});
  t.after(()=>rig.dispose());
  const first=findSeat('P-B02-F01-A07')!;
  const second=findSeat('N-B02-F04-A07')!;
  rig.go('seat',first,true);
  const position=seatPose(first,rig.camera.aspect).position;
  assert.deepEqual(rig.camera.position.toArray(),position);

  const initialDirection=rig.camera.quaternion.toArray();
  const arrow=Object.assign(new Event('keydown'),{key:'ArrowLeft'});
  node.dispatchEvent(arrow);
  rig.update(performance.now());
  assert.notDeepEqual(rig.camera.quaternion.toArray(),initialDirection);
  const initialFov=rig.camera.fov;
  rig.zoom(.83);
  assert.ok(rig.camera.fov<initialFov);
  rig.resize(.9,first);
  assert.deepEqual(rig.camera.position.toArray(),position);
  rig.go('seat',first,true);
  assert.deepEqual(rig.camera.quaternion.toArray(),initialDirection);
  assert.equal(rig.camera.fov,seatPose(first,.9).fov);

  reduceMotion=false;
  rig.go('seat',second);
  const end=seatPose(second,.9).position;
  const start=performance.now();
  assert.equal(rig.update(start+200),true);
  assert.notDeepEqual(rig.camera.position.toArray(),position);
  assert.notDeepEqual(rig.camera.position.toArray(),end);
  assert.equal(rig.update(start+500),false);
  assert.deepEqual(rig.camera.position.toArray(),end);
  rig.go('aerial',second,true);
  assert.ok(rig.camera.position.y>260);
});
