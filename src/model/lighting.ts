import * as T from 'three';
import type { Point } from './layout.ts';
import { MeshBatch, metal } from './mesh.ts';

export type LightMode = 'day' | 'night';

export function buildLighting(shadows: boolean) {
  const group = new T.Group(), towers = new MeshBatch(), lenses = new MeshBatch();
  const hemisphere = new T.HemisphereLight('#eaf1fa', '#9d836c', 1.7);
  const sun = new T.DirectionalLight('#ffe4bf', 2.25);
  sun.position.set(-94,110,-47);
  sun.castShadow=shadows;
  sun.shadow.mapSize.set(1536,1536);
  Object.assign(sun.shadow.camera,{left:-106,right:106,top:104,bottom:-104,near:4,far:306});
  sun.shadow.bias=-.00032;
  sun.shadow.normalBias=.14;
  sun.shadow.autoUpdate=false;
  sun.shadow.needsUpdate=true;

  const glow = new T.MeshStandardMaterial({vertexColors:true,emissive:'#d6e7ff',emissiveIntensity:0,roughness:.56});
  const spots:T.SpotLight[]=[];
  for (const [x,z] of [[-56,-55],[55,-57],[-56,57],[54,58]]) {
    const h=28.4, yaw=Math.atan2(-x,-z), sin=Math.sin(yaw), cos=Math.cos(yaw);
    towers.box([x,.16,z],[2.14,.43,2.14],'#ad9f90',yaw);
    const vertices=[[-1,-1],[1,-1],[1,1],[-1,1]];
    const point=(index:number,y:number,size:number):Point=>[x+vertices[index][0]*size,y,z+vertices[index][1]*size];
    for(let i=0;i<9;i++) {
      const lo=i*h/9, hi=(i+1)*h/9, base=.51-i*.026, top=base-.026;
      for(let side=0;side<4;side++){
        const next=(side+1)%4;
        towers.beam(point(side,lo,base),point(side,hi,top),.036,'#727b78');
        towers.beam(point(side,lo,base),point(next,lo,base),.025,'#8d9086');
        towers.beam(point(side,lo,base),point(next,hi,top),.024,'#92968d');
        towers.beam(point(next,lo,base),point(side,hi,top),.024,'#92968d');
      }
    }
    towers.box([x,h+.95,z],[3.08,2.15,.41],'#4f5d5d',yaw);
    for(let row=0;row<3;row++) for(let column=0;column<4;column++){
      const along=(column-1.5)*.64;
      lenses.box([x+along*cos+sin*.29,h+.31+row*.56,z-along*sin+cos*.29],[.47,.47,.20],'#e0e4df',yaw);
    }
    const lamp=new T.SpotLight('#c9ddff',0,195,.73,.76,1.34);
    lamp.position.set(x+sin*.4,h+.6,z+cos*.4);
    lamp.target.position.set(Math.sign(x)*6,.1,Math.sign(z)*19);
    spots.push(lamp);
    group.add(lamp,lamp.target);
  }
  group.add(towers.mesh(metal),lenses.mesh(glow,false),hemisphere,sun,sun.target);
  function setMode(mode:LightMode) {
    const night=mode==='night';
    hemisphere.color.set(night?'#a5bae0':'#eaf1fa');
    hemisphere.groundColor.set(night?'#4c5060':'#9d836c');
    hemisphere.intensity=night?.70:1.7;
    sun.color.set(night?'#9bb2d9':'#ffe4bf');
    sun.intensity=night?.17:2.25;
    for(const lamp of spots) lamp.intensity=night?470:0;
    glow.emissiveIntensity=night?3.75:0;
  }
  return {group,setMode};
}
