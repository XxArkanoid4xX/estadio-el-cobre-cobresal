# Estadio El Cobre 3D

Explorador independiente del Estadio El Cobre Codelco Salvador, en El Salvador, comuna de Diego de Almagro. El plano permite elegir tribuna, sector, fila y asiento y ver la cancha desde esa localidad en 3D. También conserva las vistas generales, de cancha y de exterior, la iluminación diurna y nocturna, el archivo fotográfico y las fichas históricas del estadio y del Club de Deportes Cobresal.

## Plano y perspectiva

Abre «Plano», elige una tribuna en el mapa, selecciona sector y fila y pulsa un asiento. También puedes buscar un código del visor como `P-B02-F05-A07`. Arrastra, usa las flechas o amplía el campo visual desde la posición elegida. «Volver al plano» conserva la localidad y «Asiento anterior» o «Asiento siguiente» permiten comparar ubicaciones de la misma fila.

- **Documentado.** Cobresal confirma las denominaciones Sergio Salgado y Ever Cantero. La denominación Galería Andes consta en publicaciones de venta. Las categorías de acceso para locales y visitantes pueden variar en cada encuentro.
- **Referencial.** Los sectores del plano siguen los pasillos del modelo, las filas siguen las gradas y cada posición se distribuye sobre las bancas. Los códigos identifican puntos del visor. Para confirmar una localidad de un evento, consulta la distribución publicada por la organización.
- **Cámara.** Se sitúa 0,79 m sobre la superficie de la banca, con orientación inicial hacia el centro del campo. Girar modifica la orientación y el zoom modifica el campo visual, ambos con el mismo punto de observación. Las vallas, bancas técnicas, barandas, graderías y estructuras de la escena aparecen en la perspectiva cuando quedan delante de la cámara. Las cabinas y volúmenes de servicio se excluyen de la distribución de puntos. La geometría y posibles obstrucciones reales requieren planos o medición en terreno.

La geometría del anillo, las alturas y los pasillos se comparten entre el modelo y el catálogo referencial. `src/data/locations.ts` genera las localidades y resuelve sus códigos. `src/ui/SeatPlan.tsx` presenta el selector y `src/view/seat-camera.ts` calcula la posición y gestos de la cámara en primera persona.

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

## Luz del partido y alrededores

El simulador calcula la posición solar con SunCalc y la hora civil de Chile. Su eje de cancha utiliza una orientación cartográfica aproximada de 1,0° respecto al norte geográfico. La exposición individual cruza la geometría de la escena a la altura de ojos. Dos proyectores de referencia aportan sombras y el resto completa la cobertura visual. La intensidad es ilustrativa. [Cancha en OpenStreetMap](https://www.openstreetmap.org/way/89699131).

La altura de ojos se referencia a la superficie de una banca, con 0,79 m de altura de una persona sentada. [Referencias antropométricas](https://openspecengineering.com/anthropometric-data). La conexión con el barrio se aprecia en los primeros tramos de calzada, vereda y el cruce del acceso. [Contexto de Codelco](https://www.youtube.com/watch?v=djRzEOQ8Eoc).
