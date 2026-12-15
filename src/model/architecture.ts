import * as T from 'three';
import { MeshBatch, metal } from './mesh.ts';
import type { Point } from './layout.ts';

function textBoard(label: string[], background: string, foreground: string, size: [number, number], position: Point, yaw: number) {
  const canvas = document.createElement('canvas');
  canvas.width = 768; canvas.height = 256;
  const context = canvas.getContext('2d')!;
  context.fillStyle = background;
  context.fillRect(0,0,768,256);
  context.strokeStyle = '#d1bf9b';
  context.lineWidth = 7;
  context.strokeRect(10,10,748,236);
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillStyle = foreground;
  label.forEach((line, index) => {
    const small = label.length === 2 && index === 0;
    context.font = '750 ' + (small ? '42' : '78') + 'px system-ui';
    context.fillText(line,384,label.length === 1 ? 128 : 75 + index * 97,705);
  });
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  const board = new T.Mesh(new T.PlaneGeometry(...size), new T.MeshStandardMaterial({ map: texture, roughness: .9 }));
  board.rotation.y = yaw;
  board.position.set(...position);
  return board;
}

export function buildArchitecture() {
  const group = new T.Group(), structures = new MeshBatch(), steel = new MeshBatch(), glazing = new MeshBatch();
  const copper = '#b35636', cream = '#c5b09a';
  const shadow = '#35464a';
  structures.box([-58.1,1.89,0],[3.35,4.05,88.1],'#ae9985');
  for (const z of [-31,-16.4,0,16.4,31]) {
    const cabinWidth = Math.abs(z) < 30 ? 9.4 : 7.7;
    const y = Math.abs(z) < 7 ? 7.27 : 6.56;
    structures.box([-56.72,y-.78,z],[3.35,1.31,cabinWidth],copper);
    structures.box([-56.82,y+1.62,z],[3.82,.21,cabinWidth+.32],'#c17551');
    structures.box([-58.31,y+.4,z],[.18,1.8,cabinWidth], '#a5563b');
    for (const side of [-1,1]) structures.box([-56.78,y+.49,z+side*cabinWidth*.491],[3.37,1.84,.12],copper);
    glazing.quad([-54.99,y-.17,z-cabinWidth*.48],[-54.99,y-.17,z+cabinWidth*.48],
      [-55.28,y+1.5,z+cabinWidth*.48],[-55.28,y+1.5,z-cabinWidth*.48],shadow);
    for(let s=z-cabinWidth*.45;s<z+cabinWidth*.49;s+=1.35) {
      steel.beam([-54.95,y-.19,s],[-55.25,y+1.53,s],.035,'#c9b7a3');
    }
  }
  for (let z=-15.7;z<=15.8;z+=3.12) {
    const next=Math.min(z+3.12,16);
    structures.quad([-60.7,10.40,z],[-50.25,10.10,z],[-50.25,10.10,next],[-60.7,10.40,next],'#c2ab8a');
    structures.quad([-50.25,10.10,z],[-50.25,9.97,z],[-50.25,9.97,next],[-50.25,10.10,next],'#ad997d');
    steel.beam([-60.7,10.30,z],[-50.18,10.00,z],.086,'#a39481');
    steel.beam([-56.15,6.05,z],[-56.44,10.22,z],.085,'#b6a58d');
    steel.beam([-56.15,7.51,z],[-51.9,10.02,z],.073,'#b9a991');
    steel.beam([-60.7,10.33,z],[-60.7,10.33,next],.061,'#ad9e89');
    steel.beam([-50.24,10.04,z],[-50.24,10.04,next],.063,'#ad9e89');
  }
  for(let z=-16;z<16;z+=.84)steel.beam([-60.68,10.37,z],[-50.29,10.07,z],.017,'#a9a092');

  // Pórtico metálico con boleterías y cierre, basado en el registro exterior.
  structures.box([62,.48,34],[4.45,1.29,24.4],'#b6a797');
  structures.box([62,2.89,33],[5.2,.17,24.3],'#d1c2a7');
  structures.box([62.1,4.13,33],[.43,1.86,10.9],'#cdbda7');
  for(let z=21.4;z<=45.2;z+=4.69) {
    steel.beam([63.9,.19,z],[63.9,2.91,z],.095,copper);
    steel.beam([63.9,2.87,z],[63.9,2.20,z+1.25],.046,copper);
  }
  for(const z of [22.8,43.2]){
    structures.box([62.1,1.27,z],[2.65,2.65,2.35],cream);
    structures.box([63.46,1.75,z],[.055,.72,1.06],shadow);
  }
  for(let z=25;z<41.5;z+=.33)steel.beam([63.66,.25,z],[63.66,1.26,z],.021,'#a96449');
  for(const y of [.26,1.26])steel.beam([63.66,y,25],[63.66,y,41.6],.036,copper);
  group.add(textBoard(['ESTADIO','EL COBRE'],'#ded0b6','#8c3826',[10.55,1.65],[62.34,4.15,33],Math.PI/2));

  // Volúmenes de servicio tras el arco, sin reproducir interiores no documentados.
  for(const [x,z,width] of [[-20,68.8,25],[17.4,70.2,17.9]]) {
    structures.box([x,1.51,z],[width,3.28,7.25],cream);
    structures.box([x,3.21,z],[width+.56,.19,7.92],'#ac755d');
    for(let i=1;i<=3;i++){
      const dx=(i-2)*width*.24;
      structures.box([x+dx,1.34,z-3.67],[1.48,2.65,.082],i===2?'#98503a':'#31433e');
    }
  }
  for(const x of [8.2,15.2]) steel.beam([x,0,65.8],[x,6.35,65.8],.102,'#565d58');
  structures.box([11.7,4.21,65.8],[8.8,3.22,.35],'#263c51');
  group.add(textBoard(['ESTADIO EL COBRE','0    0'],'#274468','#ffe1ae',[8.52,3.06],[11.7,4.21,65.60],Math.PI));

  for(let t=-53;t<54;t+=5.4){
    steel.beam([63.7,0,t],[63.7,1.8,t],.05,'#858c80');
    if(t<16||t>46) for(const y of [.31,1.43]){
      steel.beam([63.7,y,t],[63.7,y,t+5.4],.021,'#a3a594');
    }
  }
  for(const z of [-13.2,13.2]){
    structures.box([-41.19,.11,z],[3.18,.23,8.5],'#8d7965');
    structures.box([-41.38,.45,z],[.58,.18,7.1],'#9b603f');
    for(const end of [-1,1]) {
      steel.beam([-42.01,.20,z+end*4.1],[-42.01,1.69,z+end*4.1],.045,'#b5a88f');
      steel.beam([-42.01,1.69,z+end*4.1],[-40.73,1.92,z+end*4.1],.048,'#c4b395');
      steel.beam([-40.73,1.92,z+end*4.1],[-39.83,1.53,z+end*4.1],.042,'#c4b395');
    }
    for(let i=0;i<6;i++){
      const a=-Math.PI/2+Math.PI*i/12,b=-Math.PI/2+Math.PI*(i+1)/12;
      const point=(angle:number, dz:number):Point=>[-42.04+2.15*Math.cos(angle),1.07+.83*Math.sin(angle+Math.PI/2),z+dz];
      glazing.quad(point(a,-4.17),point(a,4.17),point(b,4.17),point(b,-4.17),'#a1967c');
    }
  }
  group.add(structures.mesh(),steel.mesh(metal,false),glazing.mesh(new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,opacity:.87,roughness:.44}),false));
  return group;
}
