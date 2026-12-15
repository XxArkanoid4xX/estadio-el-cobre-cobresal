import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir } from 'node:fs/promises';
import { chromium,devices } from 'playwright';
import { PerspectiveCamera,Vector3 } from 'three';
import { pose } from '../src/view/camera.ts';
import { SECTORS,rim,tread } from '../src/model/layout.ts';

const url=process.env.COBRE_URL||'http://127.0.0.1:4191/';
const evidence=process.env.COBRE_EVIDENCE;
if(evidence)await mkdir(evidence,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.COBRE_CHROMIUM,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const errors=[];
async function frame(page) {
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
}
async function open(context){
  const page=await context.newPage();
  page.on('pageerror',error=>errors.push(error.message));
  page.on('console',message=>{if(message.type()==='error')errors.push(message.text());});
  page.on('response',response=>{if(response.status()>=400)errors.push(response.url());});
  assert.equal((await page.goto(url,{waitUntil:'domcontentloaded'})).status(),200);
  const stage=page.locator('.stage');
  await page.locator('[data-render="ready"]').waitFor({timeout:65000});
  await page.evaluate(()=>document.fonts.ready);
  await frame(page);
  return {page,stage,canvas:page.locator('canvas')};
}
async function rendered(canvas,maskControls=true){
  const screenshot=maskControls?await canvas.screenshot({style:'.stage .hud-top,.stage .hud-bottom,.stage .camera-tools { visibility:hidden!important; } .stage canvas { outline:none!important; }'}):await canvas.screenshot();
  return createHash('sha256').update(screenshot).digest('hex');
}
async function save(locator,name){
  if(evidence)await locator.screenshot({path:evidence+'/'+name+'.png'});
}
async function size(page){
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth));
}
async function mode(page,stage,name,value){
  await page.getByRole('button',{name,exact:true}).click();
  assert.equal(await stage.getAttribute('data-view'),value);
  await frame(page);
}

try {
  const desktop=await browser.newContext({viewport:{width:1440,height:940},reducedMotion:'reduce'});
  const {page,stage,canvas}=await open(desktop);
  await size(page);
  const general=await canvas.screenshot();
  await save(stage,'general');

  await canvas.focus();
  await page.keyboard.press('ArrowLeft');
  await frame(page);
  assert.notDeepEqual(await canvas.screenshot(),general,'rotación mediante teclado');

  const box=await canvas.boundingBox();
  await page.mouse.move(box.x+box.width*.46,box.y+box.height*.48);
  await page.mouse.down();
  await page.mouse.move(box.x+box.width*.54,box.y+box.height*.51,{steps:6});
  await page.mouse.up();
  await frame(page);
  const orbited=await canvas.screenshot();
  assert.notDeepEqual(orbited,general,'rotación manual');
  await page.getByRole('button',{name:'Acercar',exact:true}).click();
  await frame(page);
  assert.notDeepEqual(await canvas.screenshot(),orbited,'zoom');
  await page.getByRole('button',{name:'Restablecer cámara'}).click();

  await mode(page,stage,'Aérea','aerial');
  await save(stage,'aerea');
  const area=await canvas.boundingBox(),aspect=area.width/area.height;
  const overhead=pose('aerial',aspect);
  const camera=new PerspectiveCamera(44,aspect,.35,1300);
  camera.position.set(...overhead.position);
  camera.lookAt(...overhead.target);
  camera.updateMatrixWorld();
  const north=SECTORS.find(sector=>sector.id==='norte');
  const [a,b]=north.sections[0];
  const row=tread(4);
  const coord=new Vector3(...rim((a+b)/2,row.depth+.27,row.height+.05)).project(camera);
  await page.mouse.click(area.x+(coord.x+1)*.5*area.width,area.y+(1-coord.y)*.5*area.height);
  assert.equal(await stage.getAttribute('data-view'),'norte','clic en gradería 3D');

  await mode(page,stage,'Acceso','entrance');
  await save(stage,'acceso');
  await mode(page,stage,'Cancha','pitch');
  const day=await canvas.screenshot();
  await save(stage,'cancha');
  await page.getByRole('button',{name:'Iluminación nocturna'}).click();
  await frame(page);
  assert.equal(await stage.getAttribute('data-light'),'night');
  assert.notDeepEqual(await canvas.screenshot(),day,'noche diferente de día');
  await mode(page,stage,'General','overview');
  await save(stage,'noche');
  await page.getByRole('button',{name:'Iluminación diurna'}).click();

  for(const sector of SECTORS){
    await page.getByRole('button',{name:new RegExp('^'+sector.name)}).click();
    assert.equal(await stage.getAttribute('data-view'),sector.id);
  }
  await page.getByRole('button',{name:'Ayuda de controles'}).click();
  await page.getByRole('dialog',{name:'Controles del explorador'}).waitFor();
  await page.keyboard.press('Escape');
  await page.getByRole('dialog',{name:'Controles del explorador'}).waitFor({state:'hidden'});
  for(const picture of await page.locator('.archive-grid img,.club-card img').all()){
    await picture.scrollIntoViewIfNeeded();
    assert.ok(await picture.evaluate(async image=>{await image.decode();return image.naturalWidth>100;}));
  }
  await page.getByRole('button',{name:'Ampliar · El ingreso exterior'}).click();
  const dialog=page.getByRole('dialog',{name:'El ingreso exterior'});
  await dialog.waitFor();
  await dialog.getByRole('img').evaluate(image=>image.decode());
  await page.keyboard.press('Escape');
  await dialog.waitFor({state:'hidden'});
  await page.getByRole('button',{name:'Plano',exact:true}).click();
  await page.getByRole('button',{name:/^Principal en el plano/}).click();
  await page.getByLabel('Sector',{exact:true}).selectOption('P-B02');
  await page.getByLabel('Fila',{exact:true}).selectOption('1');
  await save(page.locator('.seat-plan'),'plano');
  await page.getByRole('button',{name:'Asiento 7',exact:true}).click();
  assert.equal(await stage.getAttribute('data-view'),'seat');
  assert.match(await page.locator('.seat-summary').innerText(),/P-B02-F01-A07/);
  await frame(page);
  const seatLow=await rendered(canvas);
  await save(stage,'asiento-bajo');

  await canvas.focus();
  await page.keyboard.press('ArrowRight');
  await frame(page);
  const turned=await rendered(canvas);
  assert.notDeepEqual(turned,seatLow,'giro en primera persona');
  await page.getByRole('button',{name:'Acercar',exact:true}).click();
  await frame(page);
  const zoomed=await rendered(canvas);
  assert.notEqual(zoomed,turned,'zoom en primera persona');
  await page.getByRole('button',{name:'Restablecer cámara'}).click();
  await frame(page);
  assert.notEqual(await rendered(canvas),zoomed,'restablecer cambia el encuadre');
  assert.match(await page.locator('.seat-summary').innerText(),/P-B02-F01-A07/);
  await page.getByRole('button',{name:'Asiento siguiente',exact:true}).click();
  await frame(page);
  assert.match(await page.locator('.seat-summary').innerText(),/P-B02-F01-A08/);
  assert.notDeepEqual(await rendered(canvas),seatLow,'perspectiva distinta en la misma fila');

  await page.getByRole('button',{name:'Volver al plano',exact:true}).click();
  assert.equal(await stage.getAttribute('data-view'),'aerial');
  assert.equal(await page.getByLabel('Fila',{exact:true}).inputValue(),'1');
  assert.equal(await page.getByRole('button',{name:'Asiento 8',exact:true}).getAttribute('aria-pressed'),'true');
  await page.getByLabel('Fila',{exact:true}).selectOption('10');
  await page.getByRole('button',{name:'Asiento 7',exact:true}).click();
  await frame(page);
  assert.match(await page.locator('.seat-summary').innerText(),/P-B02-F10-A07/);
  const seatHigh=await rendered(canvas);
  assert.notDeepEqual(seatHigh,seatLow,'distinta altura y distancia');
  await save(stage,'asiento-alto');

  await page.getByRole('button',{name:'Cambiar asiento',exact:true}).click();
  await page.getByLabel('Buscar por código').fill('N-B01-F99-A09');
  await page.getByRole('button',{name:'Buscar asiento',exact:true}).click();
  await page.getByRole('alert').filter({hasText:'No encontramos ese asiento'}).waitFor();
  await page.getByLabel('Buscar por código').fill(' n b2 f4 a7 ');
  await page.getByRole('button',{name:'Buscar asiento',exact:true}).click();
  assert.equal(await stage.getAttribute('data-view'),'seat');
  assert.match(await page.locator('.seat-summary').innerText(),/N-B02-F04-A07/);
  await frame(page);
  assert.notDeepEqual(await rendered(canvas),seatHigh,'tribuna distinta');
  await save(stage,'asiento-norte');
  await desktop.close();

  const tablet=await browser.newContext({...devices['iPad (gen 7)'],reducedMotion:'reduce'});
  const tabletView=await open(tablet);
  await size(tabletView.page);
  await tabletView.page.getByRole('button',{name:'Aérea',exact:true}).tap();
  assert.equal(await tabletView.stage.getAttribute('data-view'),'aerial');
  await tablet.close();

  const mobile=await browser.newContext({...devices['iPhone 13'],reducedMotion:'reduce'});
  const phone=await open(mobile);
  await size(phone.page);
  await save(phone.stage,'movil');
  await phone.canvas.scrollIntoViewIfNeeded();
  const touch=await mobile.newCDPSession(phone.page), bounds=await phone.canvas.boundingBox();
  const x=Math.round(bounds.x+bounds.width*.45),y=Math.round(bounds.y+bounds.height*.47);
  const beforeTouch=await phone.canvas.screenshot();
  await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
  for(let i=1;i<=5;i++)await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+i*5,y:y+i}]});
  await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await frame(phone.page);
  const afterTouch=await phone.canvas.screenshot();
  assert.notDeepEqual(afterTouch,beforeTouch,'rotación táctil');
  const fingers=d=>[{x:x-d,y,id:1},{x:x+d,y,id:2}];
  await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:fingers(25)});
  for(let i=1;i<=5;i++)await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:fingers(25+i*5)});
  await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await frame(phone.page);
  assert.notDeepEqual(await phone.canvas.screenshot(),afterTouch,'zoom táctil');
  await phone.page.getByRole('button',{name:'Plano',exact:true}).tap();
  await phone.page.getByRole('button',{name:/^Andes en el plano/}).tap();
  await phone.page.getByLabel('Sector',{exact:true}).selectOption('A-B02');
  await phone.page.getByLabel('Fila',{exact:true}).selectOption('6');
  await phone.page.getByRole('button',{name:'Asiento 9',exact:true}).tap();
  assert.equal(await phone.stage.getAttribute('data-view'),'seat');
  await size(phone.page);
  await save(phone.stage,'asiento-movil');
  await phone.canvas.scrollIntoViewIfNeeded();
  const seatBox=await phone.canvas.boundingBox();
  const seatX=Math.round(seatBox.x+seatBox.width*.43),seatY=Math.round(seatBox.y+seatBox.height*.42);
  const mobileSeat=await rendered(phone.canvas,false);
  await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:seatX,y:seatY}]});
  for(let i=1;i<=5;i++)await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:seatX+i*5,y:seatY+i}]});
  await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await frame(phone.page);
  assert.notDeepEqual(await rendered(phone.canvas,false),mobileSeat,'giro táctil desde el asiento');
  await phone.page.getByRole('button',{name:'Volver al plano',exact:true}).tap();
  assert.equal(await phone.stage.getAttribute('data-view'),'aerial');
  assert.equal(await phone.page.getByRole('button',{name:'Asiento 9',exact:true}).getAttribute('aria-pressed'),'true');
  await phone.page.getByRole('button',{name:'Abrir menú'}).tap();
  await phone.page.getByRole('navigation').getByRole('link',{name:'Galería'}).tap();
  assert.ok(phone.page.url().endsWith('#galeria'));
  await mobile.close();

  const fallback=await browser.newContext({viewport:{width:1100,height:800}});
  await fallback.addInitScript(()=>{
    const getContext=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(type,...args){
      return /^webgl/.test(type)?null:getContext.call(this,type,...args);
    };
  });
  const nonWebgl=await fallback.newPage();
  await nonWebgl.goto(url);
  await nonWebgl.locator('[data-render="unavailable"]').waitFor();
  await nonWebgl.getByRole('button',{name:'Reintentar'}).waitFor();
  await fallback.close();
  assert.deepEqual(errors,[],'sin errores de página, red ni consola en WebGL');
  console.log('WebGL, selección y búsqueda de asientos, perspectivas distintas, regreso al plano, controles de teclado y táctiles, galería y alternativa sin WebGL verificados.');
} finally {
  await browser.close();
}
