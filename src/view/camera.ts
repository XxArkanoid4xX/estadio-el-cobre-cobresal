import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { SECTORS, type Point, type SectorId } from '../model/layout.ts';

export type View = 'overview' | 'aerial' | 'entrance' | 'pitch' | SectorId;
export const VIEWS = [
  { id:'overview', name:'General' }, { id:'aerial', name:'Aérea' },
  { id:'entrance', name:'Acceso' }, { id:'pitch', name:'Cancha' },
] as const;

export function pose(view:View,aspect:number):{position:Point;target:Point} {
  const fit=aspect<1.1?1.12/Math.max(.66,aspect):1;
  if(view==='aerial')return {position:[0,262*Math.max(1,.83/aspect),.4],target:[0,1.2,0]};
  if(view==='entrance')return {position:[99,12.8,73],target:[61,2.1,32]};
  if(view==='pitch')return {position:[35,2.3,-31],target:[-47,4,4]};
  const sector=SECTORS.find(item=>item.id===view);
  if(sector){
    const [x,y,z]=sector.focus;
    const length=Math.hypot(x,z);
    return {position:[x-x*56*fit/length,y+18*fit,z-z*56*fit/length],target:sector.focus};
  }
  return {position:[-122*fit,96*fit,-125*fit],target:[0,4.4,1]};
}

export function createCamera(canvas: HTMLCanvasElement, invalidate: () => void) {
  const camera = new T.PerspectiveCamera(44,1.5,.35,1300);
  const orbit = new OrbitControls(camera, canvas);
  orbit.maxPolarAngle=Math.PI*.498;
  orbit.minDistance=4;
  orbit.maxDistance=450;
  orbit.enableDamping=true;
  orbit.dampingFactor=.12;
  orbit.rotateSpeed=.72;
  orbit.zoomSpeed=.82;
  orbit.addEventListener('change',invalidate);
  const initial=pose('overview',camera.aspect);
  camera.position.set(...initial.position);
  orbit.target.set(...initial.target);
  orbit.update();

  interface Flight {
    from:T.Vector3;
    to:T.Vector3;
    lookFrom:T.Vector3;
    lookTo:T.Vector3;
    start:number;
    duration:number;
  }
  let flight:Flight|null=null;
  function go(view:View, instant=false) {
    const current=pose(view,camera.aspect);
    const reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const to=new T.Vector3(...current.position), lookTo=new T.Vector3(...current.target);
    if(instant||reduce){
      flight=null;
      orbit.enabled=true;
      camera.position.copy(to);
      orbit.target.copy(lookTo);
      orbit.update();
    }else{
      orbit.enabled=false;
      flight={from:camera.position.clone(),to,lookFrom:orbit.target.clone(),lookTo,start:performance.now(),duration:760};
    }
    invalidate();
  }
  function update(time:number) {
    if(!flight)return orbit.update();
    const timeFactor=T.MathUtils.clamp((time-flight.start)/flight.duration,0,1);
    const ease=timeFactor*timeFactor*(3-2*timeFactor);
    camera.position.lerpVectors(flight.from,flight.to,ease);
    orbit.target.lerpVectors(flight.lookFrom,flight.lookTo,ease);
    camera.lookAt(orbit.target);
    if(timeFactor===1){
      orbit.enabled=true;
      flight=null;
      orbit.update();
    }
    return Boolean(flight);
  }
  function zoom(factor:number){
    if(flight)return;
    const vector=camera.position.clone().sub(orbit.target);
    vector.setLength(T.MathUtils.clamp(vector.length()*factor,orbit.minDistance,orbit.maxDistance));
    camera.position.copy(orbit.target).add(vector);
    orbit.update();
    invalidate();
  }
  function key(event:KeyboardEvent){
    if(event.key==='+'||event.key==='-'){
      event.preventDefault();
      zoom(event.key==='+'?.83:1.2);
      return;
    }
    if(flight||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key))return;
    event.preventDefault();
    const direction=new T.Spherical().setFromVector3(camera.position.clone().sub(orbit.target));
    if(event.key==='ArrowLeft')direction.theta-=.13;
    if(event.key==='ArrowRight')direction.theta+=.13;
    if(event.key==='ArrowUp')direction.phi-=.1;
    if(event.key==='ArrowDown')direction.phi+=.1;
    direction.phi=T.MathUtils.clamp(direction.phi,.005,orbit.maxPolarAngle);
    camera.position.copy(orbit.target).add(new T.Vector3().setFromSpherical(direction));
    orbit.update();
    invalidate();
  }
  canvas.addEventListener('keydown',key);
  return {camera,go,zoom,update,get moving(){return Boolean(flight);},
    dispose(){canvas.removeEventListener('keydown',key);orbit.removeEventListener('change',invalidate);orbit.dispose();}};
}
