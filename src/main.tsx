import { useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ArrowDown, ArrowUpRight, CircleHelp, MapPin, Menu, X } from 'lucide-react';
import { Viewer } from './ui/Viewer.tsx';
import { Archive } from './ui/Archive.tsx';
import './style.css';
import './ui/seat-plan.css';

const club='https://cdcobresal.cl/';
const anniversary=club+'2025/05/09/cobresal-celebro-su-46-aniversario-con-identidad-comunidad-e-historia/';
const links=[['#explorador','Asientos'],['#historia','Historia'],['#galeria','Galería']] as const;
const facts=[
  ['1 jun 1980','Inauguración'], ['11.240','Capacidad de referencia'],
  ['105 × 75 m','Medidas históricas de cancha'], ['Césped natural','Superficie'], ['Mario Recordón','Arquitecto'], ['Codelco','Propietario'],
];
const history=[
  {year:'1980',name:'El primer partido',copy:'El 1 de junio, Cobresal inauguró su estadio con un empate 1–1 ante Independiente de Cauquenes.',url:'https://futbolprofundo.com/estadios/estadio-el-cobre/'},
  {year:'1986',name:'La ampliación',copy:'La Copa Libertadores impulsó la ampliación a más de 20 mil plazas. El estadio llegó a tener más localidades que habitantes tenía el campamento, origen de su apodo «el estadio más grande del mundo».',url:club+'2018/07/18/1986-1988-un-grande-del-futbol-chileno/'},
  {year:'2015',name:'Cobresal campeón',copy:'El club ganó el Torneo de Clausura y obtuvo su primer título de Primera División.',url:anniversary},
  {year:'2025',name:'Dos tribunas con nombre propio',copy:'La Tribuna Norte pasó a llamarse Sergio Salgado y la Tribuna Sur, Ever Cantero. El club denomina al recinto Estadio El Cobre Codelco Salvador.',url:anniversary},
];

function Identity(){
  return <a className="brand" href="#inicio" aria-label="El Cobre 3D, inicio"><span className="brand-icon" aria-hidden="true"><i/></span><strong>EL COBRE <em>3D</em></strong></a>;
}

function App(){
  const help=useRef<HTMLDialogElement>(null);
  const [open,setOpen]=useState(false);
  return <>
    <a className="skip" href="#explorador">Ir al selector de asientos</a>
    <header className="topbar"><div className="shell nav-row">
      <Identity/>
      <button className="menu" aria-label={open?'Cerrar menú':'Abrir menú'} aria-controls="navigation" aria-expanded={open} onClick={()=>setOpen(!open)}>{open?<X size={21}/>:<Menu size={21}/>}</button>
      <nav id="navigation" className={open?'open':undefined} aria-label="Navegación principal">
        {links.map(([href,label])=><a key={href} href={href} onClick={()=>setOpen(false)}>{label}</a>)}
      </nav>
      <button className="help" onClick={()=>help.current?.showModal()} aria-label="Ayuda de controles"><CircleHelp size={18}/><span>Controles</span></button>
    </div></header>
    <main id="inicio" className="shell">
      <section className="intro" aria-labelledby="title">
        <div><p className="eyebrow location"><MapPin size={15} aria-hidden="true"/>El Salvador, Región de Atacama</p>
          <h1 id="title">Estadio El Cobre<span>.</span></h1><p className="intro-club">Club de Deportes Cobresal</p></div>
        <div className="intro-side"><p>Elige un asiento y mira la cancha desde su ubicación en la reconstrucción 3D de la casa de Cobresal.</p>
          <a href="#explorador" className="button primary">Encontrar mi asiento <ArrowDown size={17} aria-hidden="true"/></a></div>
      </section>
      <Viewer/>
      <section className="facts" id="ficha" aria-labelledby="facts-title">
        <h2 id="facts-title">Ficha técnica</h2>
        <dl>{facts.map(([number,label])=><div key={label}><dt>{label}</dt><dd>{number}</dd></div>)}</dl>
      </section>
      <section className="history" id="historia" aria-labelledby="history-title">
        <div className="section-top"><div><p className="eyebrow">Desde 1980</p><h2 id="history-title">Historia de El Cobre</h2></div>
          <p>En El Salvador, comuna de Diego de Almagro, el estadio comparte el paisaje y la historia del campamento minero.</p></div>
        <ol className="timeline">{history.map(item=><li key={item.year}>
          <span>{item.year}</span><h3>{item.name}</h3><p>{item.copy}</p><a href={item.url}>Ver fuente <ArrowUpRight size={13} aria-hidden="true"/></a>
        </li>)}</ol>
        <article className="club-card">
          <img src="/escudo-cobresal.webp" width="192" height="192" alt="Escudo del Club de Deportes Cobresal" loading="lazy"/>
          <div><p className="eyebrow">El club</p><h3>Club de Deportes Cobresal</h3>
            <p>Fundado el 5 de mayo de 1979, Cobresal nació en El Salvador. La historia del club está ligada a las familias del campamento y al trabajo minero.</p></div>
          <a href={club} className="button secondary">Sitio oficial <ArrowUpRight size={16} aria-hidden="true"/></a>
        </article>
      </section>
      <Archive/>
    </main>
    <footer className="footer"><div className="shell">
      <Identity/><span>Visualización independiente · El Salvador, Chile</span>
      <a href="#inicio">Volver al inicio ↑</a>
    </div></footer>
    <dialog className="help-dialog" ref={help} aria-labelledby="help-title">
      <div className="dialog-heading"><h2 id="help-title">Controles del explorador</h2><button aria-label="Cerrar controles" onClick={()=>help.current?.close()}><X size={20}/></button></div>
      <ul>
        <li>Arrastra para girar. En computador, usa las flechas con el visor enfocado.</li>
        <li>Usa la rueda, pellizca o pulsa los botones de acercar y alejar.</li>
        <li>Arrastra con el botón derecho o desplaza dos dedos juntos para mover el encuadre.</li>
        <li>Selecciona una tribuna en el modelo o en la lista para acercarte a ella.</li>
        <li>En el plano, elige sector, fila y asiento. La cámara se instala en esa localidad y puedes mirar alrededor sin salir de ella.</li>
      </ul>
    </dialog>
  </>;
}

createRoot(document.getElementById('root')!).render(<App/>);
