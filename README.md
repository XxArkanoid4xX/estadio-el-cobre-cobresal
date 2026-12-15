# Estadio El Cobre 3D

Explorador independiente del Estadio El Cobre Codelco Salvador, en El Salvador, comuna de Diego de Almagro. Reúne una reconstrucción 3D, vistas de cancha y exterior, cuatro sectores seleccionables, iluminación diurna y nocturna, archivo fotográfico y fichas del estadio y del Club de Deportes Cobresal.

## Investigación

- [Club de Deportes Cobresal · Memoria 2016, reseña histórica](https://cdcobresal.cl/wp-content/uploads/2018/09/Memoria-2016.pdf#page=3) y [ampliación del estadio en 1986](https://cdcobresal.cl/2018/07/18/1986-1988-un-grande-del-futbol-chileno/).
- [Cobresal · Denominación de las tribunas Sergio Salgado y Ever Cantero y memoria del campeonato de 2015](https://cdcobresal.cl/2025/05/09/cobresal-celebro-su-46-aniversario-con-identidad-comunidad-e-historia/).
- [Codelco · Historia de El Salvador y comparación entre aforo histórico y población](https://www.codelco.com/prensa/2013/ciudad-minera-el-salvador-cumple-54-anos-de-historia).
- [Transfermarkt · Propietario, superficie, dimensiones históricas y capacidad de referencia](https://www.transfermarkt.es/cd-cobresal/stadion/verein/17482) y [Fútbol Profundo · Fecha de inauguración y atribución a Mario Recordón](https://futbolprofundo.com/estadios/estadio-el-cobre/).
- [Globo Esporte · Referencia satelital del perímetro, cancha de práctica y relación urbana](https://ge.globo.com/futebol/times/corinthians/noticia/2016/02/cidade-de-7-mil-estadio-para-20-mil-conheca-o-local-da-estreia-do-timao.html).
- [Cobresal · Vista de cancha y franjas de color](https://x.com/ClubDepCobresal/status/1637166962575900675), [Emol · Bancas, luminarias y perfil del campamento](https://www.emol.com/noticias/Deportes/2020/04/28/984531/Cobresal-El-Salvador.html) y [En Cancha · Vista del campo y denominación del recinto](https://www.encancha.cl/futbol-chileno/primera/2025/05/16/mitico-estadio-del-futbol-chileno-cambiara-su-nombre/).
- [Bolavip · Referencia fotográfica del marcador azul detrás de un arco](https://bolavip.com/cl/colocolo/viaje-relampago-la-planificacion-de-colo-colo-para-ir-a-el-salvador-y-no-dejar-de-pensar-en-fluminense).
- [Cruzados · Denominación Galería Andes](https://cruzados.cl/news/detail/venta-de-entradas-cobresal-vs-universidad-catolica-2/) y [Cobresal · Venta de entradas y diferenciación de tribunas](https://cdcobresal.cl/2025/02/24/cobresal-informa-detalles-sobre-la-venta-de-entradas-para-el-duelo-ante-universidad-de-chile/).

La planta, la cubierta central, las cabinas, las bancas, el ingreso y el cierre se reconstruyen a partir de imágenes de distintas épocas. La forma del marcador está documentada y su posición precisa se aproxima. Los niveles, pasillos, cantidades de filas, geometría secundaria, edificios cercanos y luces son interpretativos. El aforo de 11.240 es una referencia publicada, distinta de la ampliación histórica y del aforo habilitado en un partido. El paisaje se modela con una malla procedural inspirada en la topografía visible. El interior de los vestuarios se omite por falta de referencias suficientes.

## Créditos de imágenes

Las fotografías históricas se redimensionaron y codificaron en WebP.

- [Estadio El Cobre 1](https://commons.wikimedia.org/wiki/File:Estadio_El_Cobre_1.jpg) y [Estadio El Cobre 2](https://commons.wikimedia.org/wiki/File:Estadio_El_Cobre_2.jpg), Ahmedd, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
- [Fotoestadio](https://commons.wikimedia.org/wiki/File:Fotoestadio.jpg), Cristián D., dominio público.
- Escudo de Cobresal, utilizado para identificar al club. [Archivo publicado por el Club de Deportes Cobresal](https://cdcobresal.cl/wp-content/uploads/2026/08/Insignia-1-300x300.png).

## Desarrollo

Node.js 24, React, TypeScript, Three.js, OrbitControls y Vite. La escena se carga por separado de la interfaz. La geometría se agrupa por material. El renderizado se activa bajo demanda y el perfil móvil reduce la densidad de píxeles y desactiva el mapa de sombras. Si falta WebGL 2, el visor ofrece una alternativa fotográfica y permite reintentar.

```sh
npm ci
npm run dev
npm run lint
npm run typecheck
npm test
npm run build
npm run preview -- --port 4191
```

Con Chromium de Playwright instalado, `npm run test:browser` comprueba la compilación servida localmente. Se puede definir `COBRE_URL` para apuntar a otro despliegue y `COBRE_EVIDENCE` para guardar capturas. Los parámetros de compilación para Vercel están en `vercel.json`.
