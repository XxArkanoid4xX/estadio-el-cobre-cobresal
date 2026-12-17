import * as T from 'three';
import { MeshBatch } from './mesh.ts';

function random(x: number, z: number) {
  const n=Math.sin(x*127.1+z*311.7)*43758.5453;
  return n-Math.floor(n);
}

const peaks = [
  [171,-214,39,112],[248,-120,55,107],[325,-222,63,147],[244,139,48,99],
  [315,165,52,128],[-235,-205,33,111],[-333,-24,43,134],[-180,282,44,135],
];

function heightAt(x:number,z:number) {
  const apron = Math.max(Math.abs(x)/101,Math.abs(z)/153);
  const blend = T.MathUtils.smoothstep(apron, .88, 1.68);
  let relief = 0;
  for(const [cx,cz,height,radius] of peaks){
    const distance = Math.hypot((x-cx)*.93,(z-cz)*1.08)/radius;
    relief += height*Math.max(0,1-distance)**1.18;
  }
  const textures=Math.sin(x*.065+z*.039)*2.5+Math.cos(z*.094-x*.017)*2.0+(random(x,z)-.5)*4.2 + Math.sin(x*.16-z*.058)*1.35;
  return -.23+blend*(relief+textures);
}

function desertGrain() {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=160;
  const ctx=canvas.getContext('2d')!;
  const grains=ctx.createImageData(160,160);
  for(let z=0;z<160;z++) for(let x=0;x<160;x++){
    const value=208+random(x,z)*42;
    const pixel=(z*160+x)*4;
    grains.data.set([value,value,value,255],pixel);
  }
  ctx.putImageData(grains,0,0);
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;
  texture.wrapS=texture.wrapT=T.RepeatWrapping;
  texture.repeat.set(14,14);
  texture.anisotropy=4;
  return texture;
}

export function buildLandscape() {
  const group = new T.Group(), roads = new MeshBatch(), buildings = new MeshBatch();
  const size=890, divisions=90;
  const terrain = new T.PlaneGeometry(size,size,divisions,divisions);
  terrain.rotateX(-Math.PI/2);
  const positions=terrain.getAttribute('position'), colors=new Float32Array(positions.count*3);
  const dark=new T.Color('#867970'), light=new T.Color('#bda087'), sand=new T.Color('#b9a591'), color=new T.Color();
  for(let i=0;i<positions.count;i++){
    const x=positions.getX(i),z=positions.getZ(i),h=heightAt(x,z);
    positions.setY(i,h);
    const weather=.34+.23*Math.sin(x*.095+z*.053)+.15*Math.sin(x*.137-z*.096)+random(x,z)*.19;
    color.copy(dark).lerp(light,weather).lerp(sand,Math.exp(-h*.032)*.61);
    colors.set(color.toArray(),i*3);
  }
  terrain.setAttribute('color',new T.BufferAttribute(colors,3));
  terrain.computeVertexNormals();
  const soil = new T.Mesh(terrain,new T.MeshStandardMaterial({map:desertGrain(),vertexColors:true,roughness:.99}));
  soil.receiveShadow=true;
  group.add(soil);

  function road(x1:number,z1:number,x2:number,z2:number,width:number,color:string,y=-.13) {
    const dx=x2-x1,dz=z2-z1;
    roads.box([(x1+x2)/2,y,(z1+z2)/2],[width,.12,Math.hypot(dx,dz)],color,Math.atan2(dx,dz));
  }
  const loop=[[-67,-71],[-44,-83],[34,-83],[64,-71],[77,-37],[77,51],[52,80],[-42,81],[-68,62],[-75,26],[-75,-42],[-67,-71]];
  for(let i=0;i<loop.length-1;i++){
    const [x1,z1]=loop[i],[x2,z2]=loop[i+1];
    road(x1,z1,x2,z2,5.6,'#8c8174');
    road(x1+1.9,z1,x2+1.9,z2,.23,'#b5a890',-.055);
  }
  road(73,63,91,112,6.6,'#806f61');
  road(74,-51,102,-82,7.3,'#82756a');
  road(79,64,114,34,10.2,'#b29b81',-.196);
  road(79,64,114,34,6.2,'#72685e',-.122);
  road(76,63,98,66,11.7,'#b19d86',-.142);
  road(76,63,98,66,7.1,'#867867',-.067);
  for (let i = 0; i < 5; i++) {
    roads.box([80.3 + i * .74, .006, 64.25 + i * .106], [.35, .024, 5.4], '#cbbfa9', 1.42);
  }
  road(19,82,-2,113,4.6,'#998674');
  roads.box([-13,-.13,115],[39,.1,54],'#72745a');
  roads.box([-13,-.065,115],[33,.045,48],'#6b7959');
  for(let i=-1;i<=1;i+=2){
    roads.box([-13+i*13.8,-.03,115],[.095,.02,42],'#d1c6a6');
    roads.box([-13,-.03,115+i*21],[27.65,.02,.095],'#d1c6a6');
  }
  roads.box([-13,-.03,115],[27.65,.02,.095],'#cec6ab');

  const wall = ['#c1ac91','#b9ae9b','#c2b7aa','#ad9f87','#ac937a'];
  const roof = ['#87766c','#b4876d','#a4a198','#b4aa99','#ae9b84'];
  for(let street=0;street<4;street++) {
    const x=88+street*12.5;
    for(let house=0;house<10;house++) {
      const z=-54+house*14+street*3;
      if (street===0&&Math.abs(z)<23) continue;
      const seed=random(street,house),height=2.05+seed*1.75,size=4.1+seed*2.45;
      const level=heightAt(x,z);
      buildings.box([x,level+height/2,z],[size,height,7.1],wall[Math.floor(seed*wall.length)],-.12);
      const top=level+height, color=roof[Math.floor(random(house,street)*roof.length)];
      const half=size/2+.19, run=3.81;
      buildings.quad([x-half,top,z-run],[x-half,top,z+run],[x,top+.67,z+run],[x,top+.67,z-run],color);
      buildings.quad([x,top+.67,z-run],[x,top+.67,z+run],[x+half,top,z+run],[x+half,top,z-run],color);
      buildings.box([x-size*.5-.05,level+height*.55,z],[.12,.66,1.44],'#59615c',-.12);
    }
  }
  for(let i=0;i<23;i++){
    const z=(i-11)*7.8, x=i%3===0?-64.7:69.5;
    const c=(random(i,83)-.5)*.8;
    buildings.beam([x,0,z],[x+c,2.1,z],.095,'#655746');
    for(let j=0;j<4;j++){
      const angle=j*Math.PI/2+c;
      buildings.beam([x+c,1.47,z],[x+c+.68*Math.cos(angle),2.52,z+.74*Math.sin(angle)],.18,'#73765b');
    }
  }
  group.add(roads.mesh(undefined,false),buildings.mesh());
  return group;
}
