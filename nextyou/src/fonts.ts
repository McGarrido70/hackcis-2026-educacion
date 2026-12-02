import { fonts } from './design.ts';
import '@fontsource/press-start-2p/latin-400.css';
import '@fontsource/pixelify-sans/latin-400.css';
import '@fontsource/pixelify-sans/latin-700.css';
import '@fontsource/vt323/latin-400.css';

export async function prepareFonts(){
  const spanish='ÁÉÍÓÚÜ áéíóúü Ññ ¿¡';
  await Promise.allSettled([
    document.fonts.load('16px "'+fonts.title+'"',spanish),
    document.fonts.load('16px "'+fonts.ui+'"',spanish),
    document.fonts.load('700 16px "'+fonts.ui+'"',spanish),
    document.fonts.load('16px "'+fonts.story+'"',spanish)
  ]);
}
