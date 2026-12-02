# Recursos visuales de Ciudad Horizonte

La versión 2.0 usa arte procedural original del proyecto. Los escenarios exteriores están en `src/game/streets.ts`, el mobiliario y la iluminación del estudio en `src/game/officeArt.ts`, los personajes en `src/game/sprites.ts` y las conversaciones en `src/game/cinematics.ts`. Los iconos de inventario se dibujan con CSS. Los juegos citados en el encargo sirven como referencia de color, contraste y composición.

## Recursos investigados para futuros escenarios

| Recurso | Autor y procedencia | Licencia | Uso potencial |
| --- | --- | --- | --- |
| [Tiny Town](https://kenney.nl/assets/tiny-town) | Kenney, sitio oficial | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) | Vegetación, caminos y mobiliario exterior en cuadrícula de 16 px. |
| [Tiny City](https://kenney.nl/assets/tiny-city) | Kenney, sitio oficial | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) | Edificios y variantes urbanas para ampliar Ciudad Horizonte. |

Los paquetes de Kenney se documentan como opciones reutilizables y no se distribuyen en esta versión.

## Tipografías de VocaQuest V3.0

| Fuente | Autoría | Procedencia | Licencia |
| --- | --- | --- | --- |
| Press Start 2P | Press Start 2P Project Authors | [Google Fonts](https://github.com/google/fonts/tree/main/ofl/pressstart2p) | [SIL OFL 1.1](public/licenses/press-start-2p.txt) |
| Pixelify Sans | Pixelify Sans Project Authors | [Google Fonts](https://github.com/google/fonts/tree/main/ofl/pixelifysans) | [SIL OFL 1.1](public/licenses/pixelify-sans.txt) |
| VT323 | VT323 Project Authors | [Google Fonts](https://github.com/google/fonts/tree/main/ofl/vt323) | [SIL OFL 1.1](public/licenses/vt323.txt) |

Vite sirve los archivos de Fontsource desde el propio proyecto. Se usa el subconjunto latino con acentos, ñ y signos de apertura. En pantallas pequeñas aumenta el tamaño de VT323 y se ajusta el interlineado para mantener la legibilidad.

## Audio V4.0

Las melodías y los efectos son composiciones originales sintetizadas en el navegador mediante Web Audio. La partitura y los efectos están en `src/game/audio.ts`. Se distribuyen como secuencias de notas y se generan a demanda, así que no requieren archivos de audio comprimidos ni descargas de pistas. La música hace fundidos al cambiar de ambiente y los menús superpuestos mantienen la pista en curso.
