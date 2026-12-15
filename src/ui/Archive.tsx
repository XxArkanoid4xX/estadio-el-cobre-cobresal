import { useRef, useState } from 'react';
import { ArrowUpRight, X } from 'lucide-react';

const photos = [
  { id:'2',label:'La tribuna principal',alt:'Cubierta, cabinas y gradería de la tribuna principal vistas desde la cancha',
    author:'Ahmedd',year:'2010',file:'Estadio_El_Cobre_2.jpg',license:'CC BY-SA 4.0',licenseUrl:'https://creativecommons.org/licenses/by-sa/4.0/' },
  { id:'1',label:'El ingreso exterior',alt:'Acceso de metal rojo con cubierta y letrero Estadio El Cobre',
    author:'Ahmedd',year:'2010',file:'Estadio_El_Cobre_1.jpg',license:'CC BY-SA 4.0',licenseUrl:'https://creativecommons.org/licenses/by-sa/4.0/' },
  { id:'3',label:'Día de partido',alt:'Hinchas en las graderías y fotógrafos junto a la cancha del Estadio El Cobre',
    author:'Cristián D.',year:'2007',file:'Fotoestadio.jpg',license:'Dominio público',licenseUrl:'https://commons.wikimedia.org/wiki/File:Fotoestadio.jpg#Licensing' },
];
type Photo=(typeof photos)[number];

function Credits({photo}:{photo:Photo}) {
  return <span className="photo-credit">{photo.year} · <a href={'https://commons.wikimedia.org/wiki/File:'+photo.file}>{photo.author}</a> · <a href={photo.licenseUrl}>{photo.license}</a></span>;
}

export function Archive() {
  const dialog=useRef<HTMLDialogElement>(null), opener=useRef<HTMLButtonElement>(null);
  const [selected,setSelected]=useState<Photo>(photos[0]);
  return <section className="archive" id="galeria" aria-labelledby="archive-title">
    <div className="section-top"><div><p className="eyebrow">Archivo fotográfico</p><h2 id="archive-title">El Cobre en imágenes</h2></div>
      <p>Vistas históricas de la cancha, las graderías y el acceso exterior.</p></div>
    <div className="archive-grid">
      {photos.map(photo=><figure key={photo.id}>
        <button type="button" aria-label={'Ampliar · '+photo.label} onClick={event=>{opener.current=event.currentTarget;setSelected(photo);dialog.current?.showModal();}}>
          <img src={'/archivo-'+photo.id+'.webp'} width="1080" height="810" loading="lazy" decoding="async" alt={photo.alt}/>
          <ArrowUpRight size={20} aria-hidden="true"/>
        </button>
        <figcaption><strong>{photo.label}</strong><Credits photo={photo}/></figcaption>
      </figure>)}
    </div>
    <dialog ref={dialog} className="photo-dialog" aria-labelledby="photo-title" onClose={()=>opener.current?.focus()}>
      <div className="dialog-heading"><h3 id="photo-title">{selected.label}</h3><button aria-label="Cerrar fotografía" onClick={()=>dialog.current?.close()}><X size={20}/></button></div>
      <img src={'/archivo-'+selected.id+'.webp'} width="1080" height="810" loading="lazy" alt={selected.alt}/>
      <Credits photo={selected}/>
    </dialog>
  </section>;
}
