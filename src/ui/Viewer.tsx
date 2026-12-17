import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { currentMatchTime, readSun, type MatchTime, type SolarReading } from '../model/solar.ts';
import { SolarControls } from './SolarControls.tsx';
import { ArrowLeft, ArrowUpRight, Compass, Expand, Grid2X2, Minus, Moon, Plus, RotateCcw, Sun } from 'lucide-react';
import { seatDistance, seatsInRow, type Block, type Seat } from '../data/locations.ts';
import { SeatPlan, type PlanSelection } from './SeatPlan.tsx';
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
  seat:'Vista estimada desde el asiento',
};

export function Viewer() {
  const host=useRef<HTMLDivElement>(null),canvas=useRef<HTMLCanvasElement>(null);
  const engine=useRef<ReturnType<typeof mountStadium>|null>(null);
  const [state, setState]=useState<ViewState>({view:'overview', light:'day',revision:0,seat:null});
  const [planOpen,setPlanOpen]=useState(true);
  const [selection,setSelection]=useState<PlanSelection>({stand:null,block:null,row:null});
  const liveState=useRef(state);
  const [status,setStatus]=useState<'loading'|'ready'|'unavailable'>('loading');
  const [attempt,setAttempt]=useState(0);
  const [clock, setClock] = useState<MatchTime | null>(null);
  const sun = useMemo(() => clock ? readSun(clock) : null, [clock]);
  const [sample, setSample] = useState<{ sun: SolarReading; seat: string; exposure?: string }>();
  useEffect(() => {
    if (status !== 'ready') return;
    const request = requestAnimationFrame(() => {
      const exposure = engine.current?.setSolar(sun ?? undefined, state.seat);
      if (sun && state.seat) setSample({ sun, seat: state.seat.id, exposure });
    });
    return () => cancelAnimationFrame(request);
  }, [status, state.seat, sun]);
  const active=SECTORS.find(sector=>sector.id===state.view);
  const selected=state.seat;
  const rowSeats=selected&&state.view==='seat'?seatsInRow(selected.block,selected.row):[];
  const selectedIndex=rowSeats.findIndex(seat=>seat.id===selected?.id);
  const previous=rowSeats[selectedIndex-1],next=rowSeats[selectedIndex+1];
  const go=useCallback((view:View)=>setState(current=>({...current,view,revision:current.revision+1})),[]);
  const selectStand=useCallback((id:SectorId)=>{
    setSelection(current=>current.stand===id?current:{stand:id,block:null,row:null});
    setState(current=>({...current,view:id,revision:current.revision+1,
      seat:current.seat?.block.stand===id?current.seat:null}));
  },[]);

  function selectBlock(block:Block|undefined){
    setSelection(current=>({...current,block:block??null,row:null}));
    setState(current=>({...current,seat:current.seat?.block.id===block?.id?current.seat:null}));
  }

  function selectRow(row:number|null){
    setSelection(current=>({...current,row}));
    setState(current=>({...current,seat:current.seat?.row===row?current.seat:null}));
  }

  function showSeat(seat:Seat, focusView=true){
    setSelection({stand:seat.block.stand,block:seat.block,row:seat.row});
    setState(current=>({...current,seat,view:'seat',revision:current.revision+1}));
    setPlanOpen(false);
    if(focusView)requestAnimationFrame(()=>{
      host.current?.scrollIntoView({block:'nearest'});
      canvas.current?.focus({preventScroll:true});
    });
  }

  function openPlan(){
    setPlanOpen(true);
    go('aerial');
    requestAnimationFrame(()=>document.getElementById('plano')?.focus());
  }

  useEffect(()=>{liveState.current=state;engine.current?.update(state);},[state]);
  useEffect(()=>{
    let mounted=true;
    const element=canvas.current;
    if(!element)return;
    import('../view/engine.ts').then(({mountStadium})=>{
      if(!mounted)return;
      engine.current=mountStadium(element,{sector:selectStand,lost:()=>setStatus('unavailable')},liveState.current);
      setStatus('ready');
    }).catch(()=>{
      if(mounted)setStatus('unavailable');
    });
    return ()=>{mounted=false;engine.current?.dispose();engine.current=null;};
  },[attempt,selectStand]);

  function fullscreen() {
    if (document.fullscreenElement) void document.exitFullscreen().catch(()=>{});
    else void host.current?.requestFullscreen().catch(()=>{});
  }

  return <section className="explorer" id="explorador" tabIndex={-1} aria-labelledby="explorer-title">
    <div className="explorer-head">
      <h2 id="explorer-title">Encuentra tu asiento</h2>
      <div className="viewer-tabs" aria-label="Modo del explorador">
        <button type="button" aria-pressed={planOpen} aria-controls="plano" onClick={openPlan}><Grid2X2 size={15} aria-hidden="true"/> Plano</button>
        <button type="button" aria-pressed={!planOpen} onClick={()=>{setPlanOpen(false);go('overview');}}><Compass size={15} aria-hidden="true"/> Visor 3D</button>
      </div>
    </div>
    <div className="viewer-layout" data-plan={planOpen}>
      <div className="plan-column" hidden={!planOpen}>
        <SeatPlan selection={selection} selected={state.seat} onStand={selectStand} onBlock={selectBlock} onRow={selectRow} onSeat={showSeat}/>
      </div>
      <div className="viewer-column">
      <div className="stage" ref={host} data-render={status} data-view={state.view} data-light={sun ? (sun.altitude < -4 ? 'night' : 'day') : state.light}>
      <canvas key={attempt} ref={canvas} tabIndex={status==='ready'?0:-1} aria-label={
        state.view==='seat'?'Perspectiva 3D de la localidad. Arrastra o usa las flechas para mirar alrededor.':
          'Modelo 3D del Estadio El Cobre. Arrastra para girar, pellizca o usa la rueda para acercar.'}/>
      {status!=='ready'&&<div className="stage-fallback" role="status">
        <img src="/archivo-2.webp" alt="" width="1080" height="810"/>
        <div><p>{status==='loading'?'Cargando el estadio…':'El visor 3D requiere WebGL 2.'}</p>
        {status==='unavailable'&&<button className="button primary" onClick={()=>{setStatus('loading');setAttempt(attempt+1);}}>Reintentar</button>}</div>
      </div>}
      <div className="hud-top">
        <span className="hud-label" aria-live="polite"><Compass size={16} aria-hidden="true"/>{title[state.view]}</span>
        <div className="hud-group lights" aria-label="Iluminación">
          <button aria-label="Iluminación diurna" title="Día" aria-pressed={!clock && state.light==='day'} onClick={() => { setClock(null); setState(current=>({...current,light:'day'})); }}><Sun size={17}/></button>
          <button aria-label="Iluminación nocturna" title="Noche" aria-pressed={!clock && state.light==='night'} onClick={() => { setClock(null); setState(current=>({...current,light:'night'})); }}><Moon size={16}/></button>
        </div>
      </div>
    <SolarControls clock={clock} reading={sun} change={setClock} current={currentMatchTime} seatCode={state.seat?.id}
      exposure={sample?.sun === sun && sample?.seat === state.seat?.id ? sample?.exposure : undefined} />
      <div className="hud-group camera-tools" aria-label="Controles de cámara">
        <button aria-label="Acercar" title="Acercar" disabled={status!=='ready'} onClick={()=>engine.current?.zoom(.83)}><Plus size={19}/></button>
        <button aria-label="Alejar" title="Alejar" disabled={status!=='ready'} onClick={()=>engine.current?.zoom(1.2)}><Minus size={19}/></button>
        <button aria-label="Restablecer cámara" title="Restablecer cámara" onClick={()=>go(state.view==='seat'?'seat':'overview')}><RotateCcw size={17}/></button>
        {document.fullscreenEnabled&&<button aria-label="Pantalla completa" title="Pantalla completa" onClick={fullscreen}><Expand size={16}/></button>}
      </div>
      <div className="hud-bottom">
        <div className="hud-group presets" aria-label="Vistas del estadio">
          {state.view==='seat'?
            <button type="button" onClick={()=>{if(document.fullscreenElement)void document.exitFullscreen();openPlan();}}><ArrowLeft size={15} aria-hidden="true"/> Volver al plano</button>:
            presets.map(item=><button key={item.id} aria-pressed={state.view===item.id} onClick={()=>go(item.id)}>{item.name}</button>)}
        </div>
        <p>{state.view==='seat'?'Arrastra para mirar':'Arrastra para girar'} <span>·</span> Rueda o pellizca para acercar</p>
      </div>
    </div>
    <div className="stands">
      {SECTORS.map(sector=><button type="button" key={sector.id} aria-pressed={state.view===sector.id}
        onClick={()=>{selectStand(sector.id);if(window.matchMedia('(max-width: 650px)').matches)host.current?.scrollIntoView({block:'nearest'});}}>
        <span><strong>{sector.name}</strong><small>{sector.id==='sur'?'Galería Sur':sector.id==='norte'?'Galería Norte':sector.id==='poniente'?'Poniente':'Oriente'}</small></span>
        <ArrowUpRight size={17} aria-hidden="true"/>
      </button>)}
    </div>
    {state.seat&&<div className="seat-summary" aria-live="polite">
      <div>
        <strong>{SECTORS.find(item=>item.id===state.seat?.block.stand)?.name} · Sector {state.seat.block.number}</strong>
        <span>Fila {state.seat.row} · Asiento {state.seat.number} · {state.seat.id}</span>
        <small>{Math.round(seatDistance(state.seat))} m al centro del campo · Perspectiva 3D estimada</small>
      </div>
      {state.view!=='seat'&&selected&&<button className="button primary" onClick={()=>showSeat(selected)}>Ver desde mi asiento</button>}
      {state.view==='seat'&&<div className="seat-summary-actions">
        <button className="button secondary" disabled={!previous} onClick={()=>previous&&showSeat(previous,false)}>Asiento anterior</button>
        <button className="button secondary" disabled={!next} onClick={()=>next&&showSeat(next,false)}>Asiento siguiente</button>
        <button className="button secondary" onClick={openPlan}>Cambiar asiento</button>
      </div>}
    </div>}
    <p className="scene-caption" aria-live="polite">{active?.description??(state.view==='seat'?
      'La vista incluye las estructuras del modelo. Las obstrucciones reales pueden variar.':
      'Reconstrucción interpretativa del recinto y su entorno.')}</p>
    </div>
    </div>
  </section>;
}
