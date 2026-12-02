import { availableCampaigns, original } from './game/campaign.ts';
import { currentStory } from './game/state.ts';
import Phaser from 'phaser';
import { Rpg } from './game/Rpg.ts';
import { currentLayout, desktopSize } from './game/responsive.ts';
import './style.css';

void start();
async function start(){
const params=new URLSearchParams(location.search);
const id=params.get('mision')??'C21';
const loader=currentStory()==='expediente-027'?availableCampaigns.expedienteAnterior:availableCampaigns[id as keyof typeof availableCampaigns];
const campaign=currentStory()==='original'||!loader?original:await loader();
const frame=document.querySelector<HTMLElement>('#frame')!;
const mode=currentLayout();
frame.dataset.layout=mode;
frame.classList.add('next-game');
new Phaser.Game({
  type: Phaser.CANVAS,
  parent: 'game',
  width: mode==='desktop'?desktopSize.width:frame.clientWidth,
  height: mode==='desktop'?desktopSize.height:frame.clientHeight,
  pixelArt: true,
  roundPixels: true,
  backgroundColor: '#17162b',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  audio: { noAudio: true },
  banner: false,
  scene: [new Rpg(campaign)]
});

}
