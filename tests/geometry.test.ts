import assert from 'node:assert/strict';
import test from 'node:test';
import { FIELD, PERIMETER, SECTORS, rim, tread } from '../src/model/layout.ts';

test('Campo histórico y cuatro sectores sin solapes de graderías',()=>{
  assert.deepEqual(FIELD,{width:75,length:105});
  assert.equal(SECTORS.length,4);
  const sections=SECTORS.flatMap(sector=>sector.sections).sort((a,b)=>a[0]-b[0]);
  for(const [index,[start,end]] of sections.entries()){
    assert.ok(start>=0&&end<=PERIMETER&&end>start);
    if(index>0)assert.ok(start>sections[index-1][1]);
  }
});

test('El anillo es continuo y deja distancia alrededor de la cancha',()=>{
  assert.deepEqual(rim(0,0,0),rim(PERIMETER,0,0));
  for(let s=0;s<PERIMETER;s+=.5){
    const [x,,z]=rim(s,-1.11,0);
    assert.ok(Math.abs(x)>FIELD.width/2||Math.abs(z)>FIELD.length/2);
  }
});

test('Cada fila queda más alta y más atrás que la anterior',()=>{
  for(const sector of SECTORS) {
    for(let row=1;row<sector.rows;row++){
      const a=tread(row-1),b=tread(row);
      assert.ok(b.depth>a.depth&&b.height>a.height);
    }
  }
});
