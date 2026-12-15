import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Compass, Expand, Minus, Moon, Plus, RotateCcw, Sun } from 'lucide-react';
import { SECTORS, type SectorId } from '../model/layout.ts';
import type { View } from '../view/camera.ts';
import type { mountStadium, ViewState } from '../view/engine.ts';

const presets=[
  {id:'overview',name:'General'}, {id:'aerial',name:'Aérea'},
  {id:'entrance',name:'Acceso'}, {id:'pitch',name:'Cancha'},
] as const;
const title:Record<View,string> = {
  overview:'Estadio completo',aerial:'Planta del estadio',entrance:'Ingreso exterior',pitch:'A nivel de cancha',
  poniente:'Tribuna principal',oriente:'Galería Andes',norte:'Sergio Salgado',sur:'Ever Cantero',
};

export function Viewer() {
  const host=useRef<HTMLDivElement>(null),canvas=useRef<HTMLCanvasElement>(null);
  const engine=useRef<ReturnType<typeof mountStadium>|null>(null);
  const [state, setState]=useState<ViewState>({view:'overview', light:'day',revision:0});
  const liveState=useRef(state);
  const [status,setStatus]=useState<'loading'|'ready'|'unavailable'>('loading');
  const [attempt,setAttempt]=useState(0);
  const active=SECTORS.find(sector=>sector.id===state.view);
  const go=useCallback((view:View)=>setState(current=>({...current,view,revision:current.revision+1})),[]);

  useEffect(()=>{liveState.current=state;engine.current?.update(state);},[state]);
  useEffect(()=>{
    let mounted=true;
    const element=canvas.current;
    if(!element)return;
    import('../view/engine.ts').then(({mountStadium})=>{
      if(!mounted)return;
      engine.current=mountStadium(element,{sector:(id:SectorId)=>go(id),lost:()=>setStatus('unavailable')},liveState.current);
      setStatus('ready');
    }).catch(()=>{
      if(mounted)setStatus('unavailable');
    });
    return ()=>{mounted=false;engine.current?.dispose();engine.current=null;};
  },[attempt,go]);

  function fullscreen() {
    if (document.fullscreenElement) void document.exitFullscreen().catch(()=>{});
    else void host.current?.requestFullscreen().catch(()=>{});
  }

  return <section className="explorer" id="explorador" tabIndex={-1} aria-labelledby="explorer-title">
    <div className="explorer-head"><h2 id="explorer-title">Explorador 3D</h2><span>El Salvador · Atacama</span></div>
    <div className="stage" ref={host} data-render={status} data-view={state.view} data-light={state.light}>
      <canvas key={attempt} ref={canvas} tabIndex={status==='ready'?0:-1} aria-label="Modelo 3D del Estadio El Cobre. Arrastra para girar, pellizca o usa la rueda para acercar."/>
      {status!=='ready'&&<div className="stage-fallback" role="status">
        <img src="/archivo-2.webp" alt="" width="1080" height="810"/>
        <div><p>{status==='loading'?'Cargando el estadio…':'El visor 3D requiere WebGL 2.'}</p>
        {status==='unavailable'&&<button className="button primary" onClick={()=>{setStatus('loading');setAttempt(attempt+1);}}>Reintentar</button>}</div>
      </div>}
      <div className="hud-top">
        <span className="hud-label" aria-live="polite"><Compass size={16} aria-hidden="true"/>{title[state.view]}</span>
        <div className="hud-group lights" aria-label="Iluminación">
          <button aria-label="Iluminación diurna" title="Día" aria-pressed={state.light==='day'} onClick={()=>setState(current=>({...current,light:'day'}))}><Sun size={17}/></button>
          <button aria-label="Iluminación nocturna" title="Noche" aria-pressed={state.light==='night'} onClick={()=>setState(current=>({...current,light:'night'}))}><Moon size={16}/></button>
        </div>
      </div>
      <div className="hud-group camera-tools" aria-label="Controles de cámara">
        <button aria-label="Acercar" title="Acercar" disabled={status!=='ready'} onClick={()=>engine.current?.zoom(.83)}><Plus size={19}/></button>
        <button aria-label="Alejar" title="Alejar" disabled={status!=='ready'} onClick={()=>engine.current?.zoom(1.2)}><Minus size={19}/></button>
        <button aria-label="Restablecer cámara" title="Restablecer cámara" onClick={()=>go('overview')}><RotateCcw size={17}/></button>
        {document.fullscreenEnabled&&<button aria-label="Pantalla completa" title="Pantalla completa" onClick={fullscreen}><Expand size={16}/></button>}
      </div>
      <div className="hud-bottom">
        <div className="hud-group presets" aria-label="Vistas del estadio">
          {presets.map(item=><button key={item.id} aria-pressed={state.view===item.id} onClick={()=>go(item.id)}>{item.name}</button>)}
        </div>
        <p>Arrastra para girar <span>·</span> Rueda o pellizca para acercar</p>
      </div>
    </div>
    <div className="stands">
      {SECTORS.map(sector=><button type="button" key={sector.id} aria-pressed={state.view===sector.id}
        onClick={()=>{go(sector.id);if(window.matchMedia('(max-width: 650px)').matches)host.current?.scrollIntoView({block:'nearest'});}}>
        <span><strong>{sector.name}</strong><small>{sector.id==='sur'?'Galería Sur':sector.id==='norte'?'Galería Norte':sector.id==='poniente'?'Poniente':'Oriente'}</small></span>
        <ArrowUpRight size={17} aria-hidden="true"/>
      </button>)}
    </div>
    <p className="scene-caption" aria-live="polite">{active?.description??'Reconstrucción interpretativa del recinto y su entorno.'}</p>
  </section>;
}
