import { prepareFonts } from './fonts.ts';
import './design.css';

void prepareFonts().then(()=>{
  if(new URLSearchParams(location.search).has('juego')){
    void import('./game-entry.ts');
  }else{
    void import('./orientador/app.ts');
  }
});
