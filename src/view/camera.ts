import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { SECTORS, type Point, type SectorId } from '../model/layout.ts';
import type { Seat } from '../data/locations.ts';
import { createSeatLook, seatPose } from './seat-camera.ts';

export type View = 'overview' | 'aerial' | 'entrance' | 'pitch' | 'seat' | SectorId;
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
    rotationFrom:T.Quaternion;
    rotationTo:T.Quaternion;
    target:T.Vector3;
    fovFrom:number;
    fovTo:number;
    start:number;
    duration:number;
  }
  let flight:Flight|null=null;
  let inside=false;
  const angles=new T.Euler(0,0,0,'YXZ');
  const look=createSeatLook(canvas,rotate,zoom);

  function rotate(x:number,y:number) {
    if(flight)return;
    angles.setFromQuaternion(camera.quaternion,'YXZ');
    angles.x=T.MathUtils.clamp(angles.x+y*.0048,-1.28,1.28);
    angles.y+=x*.005;
    angles.z=0;
    camera.quaternion.setFromEuler(angles);
    invalidate();
  }
  function setControls(target:T.Vector3) {
    orbit.target.copy(target);
    orbit.enabled=!inside;
    look.setEnabled(inside);
    if(!inside)orbit.update();
  }
  function go(view:View, seat:Seat|null, instant=false) {
    const wasInside=inside;
    const seated=view==='seat'&&seat?seatPose(seat,camera.aspect):null;
    inside=Boolean(seated);
    const current=seated??{...pose(view,camera.aspect),fov:44};
    const reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const to=new T.Vector3(...current.position),target=new T.Vector3(...current.target);
    const destination=camera.clone();
    destination.position.copy(to);
    destination.lookAt(target);
    camera.near=inside ? .08 : .35;
    orbit.enabled=false;
    look.setEnabled(false);
    if(instant||reduce){
      flight=null;
      camera.position.copy(to);
      camera.quaternion.copy(destination.quaternion);
      camera.fov=current.fov;
      camera.updateProjectionMatrix();
      setControls(target);
    }else{
      flight={
        from:camera.position.clone(),to,rotationFrom:camera.quaternion.clone(),
        rotationTo:destination.quaternion.clone(),target,fovFrom:camera.fov,fovTo:current.fov,
        start:performance.now(),duration:wasInside&&inside?430:760,
      };
    }
    invalidate();
  }
  function update(time:number) {
    if(!flight)return !inside&&orbit.update();
    const timeFactor=T.MathUtils.clamp((time-flight.start)/flight.duration,0,1);
    const ease=timeFactor*timeFactor*(3-2*timeFactor);
    camera.position.lerpVectors(flight.from,flight.to,ease);
    camera.quaternion.slerpQuaternions(flight.rotationFrom,flight.rotationTo,ease);
    camera.fov=T.MathUtils.lerp(flight.fovFrom,flight.fovTo,ease);
    camera.updateProjectionMatrix();
    if(timeFactor===1){
      const {target}=flight;
      flight=null;
      setControls(target);
    }
    return Boolean(flight);
  }
  function zoom(factor:number){
    if(flight)return;
    if(inside){
      camera.fov=T.MathUtils.clamp(camera.fov*factor,30,100);
      camera.updateProjectionMatrix();
      invalidate();
      return;
    }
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
    if(inside){
      rotate(event.key==='ArrowLeft'?24:event.key==='ArrowRight'?-24:0,
        event.key==='ArrowUp'?20:event.key==='ArrowDown'?-20:0);
      return;
    }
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
  function resize(aspect:number,seat:Seat|null) {
    if(inside&&seat){
      const nextFov=seatPose(seat,aspect).fov;
      if(flight)flight.fovTo=nextFov;
      else camera.fov=T.MathUtils.clamp(camera.fov*nextFov/seatPose(seat,camera.aspect).fov,30,100);
    }
    camera.aspect=aspect;
    camera.updateProjectionMatrix();
  }
  canvas.addEventListener('keydown',key);
  return {camera,go,zoom,update,resize,get moving(){return Boolean(flight);},
    dispose(){canvas.removeEventListener('keydown',key);look.dispose();orbit.removeEventListener('change',invalidate);orbit.dispose();}};
}
