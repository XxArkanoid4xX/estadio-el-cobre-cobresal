import * as T from 'three';
import { artificialPower, type SolarReading } from './solar.ts';
import type { Point } from './layout.ts';
import { MeshBatch, metal } from './mesh.ts';

export type LightMode = 'day' | 'night';

export function buildLighting(shadows: boolean) {
  const group = new T.Group(), towers = new MeshBatch(), lenses = new MeshBatch();
  const hemisphere = new T.HemisphereLight('#eaf1fa', '#9d836c', 1.7);
  const sun = new T.DirectionalLight('#ffe4bf', 2.25);
  sun.position.set(-94,110,-47);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(shadows ? 1536 : 1024);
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
    const lamp = new T.SpotLight('#e1ebff', 0, 195, .76, .91, 1.31);
    lamp.position.set(x+sin*.4,h+.6,z+cos*.4);
    lamp.target.position.set(-Math.sign(x)*9, 0, Math.sign(z)*22);
    lamp.castShadow = x * z < 0;
    if (lamp.castShadow) {
      lamp.shadow.mapSize.setScalar(shadows ? 1024 : 512);
      lamp.shadow.camera.near = 2.5;
      lamp.shadow.camera.far = 137;
      lamp.shadow.normalBias = .10;
      lamp.shadow.bias = -.00027;
      lamp.shadow.intensity = .67;
    }
    spots.push(lamp);
    group.add(lamp,lamp.target);
  }
  group.add(towers.mesh(metal),lenses.mesh(glow,false),hemisphere,sun,sun.target);
  function setMode(mode: LightMode, light?: SolarReading) {
    const power = light ? artificialPower(light.altitude) : mode === 'night' ? 1 : 0;
    const daylight = light ? T.MathUtils.smoothstep(light.altitude, -7, 14) : 1 - power;
    hemisphere.color.set('#aec1e2').lerp(new T.Color('#eaf1fa'), daylight);
    hemisphere.groundColor.set('#5a5968').lerp(new T.Color('#9d836c'), daylight);
    hemisphere.intensity = T.MathUtils.lerp(1.15, 1.7, daylight);
    if (light) sun.position.set(...light.direction).multiplyScalar(173);
    else sun.position.set(-94, 110, -47);
    sun.visible = light ? light.altitude > 0 : mode === 'day';
    sun.intensity = light ? 2.78 * Math.pow(Math.max(0, light.direction[1]), .52) : 2.25;
    sun.color.set(light && light.altitude < 15 ? '#ffd4ae' : '#ffe4bf');
    sun.shadow.needsUpdate = sun.visible;
    glow.emissiveIntensity = 3.75 * power;
    for (const projector of spots) {
      projector.visible = power > .002;
      projector.intensity = (projector.castShadow ? 655 : 535) * power;
    }
  }
  return { group, setMode };
}
