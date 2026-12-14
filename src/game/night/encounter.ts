import { t } from './i18n';
import { welcomeDealer } from './welcome';
import { dialogue, type Sister } from './story';
import { lowMotion, cue } from './stage';
import './encounter.css';

import { met } from './encounterMemory';

export function encounter(
  layer: HTMLElement,
  goal: 15 | 30,
  source: (s: string) => HTMLImageElement,
  exit: () => void,
  play: (r: Sister) => void,
  heard = false,
) {
  const known = met(),
    still = lowMotion();
  layer.innerHTML = `<section class="threshold" data-scene="hello">
   <div class="inn"><div class="fire"></div><div class="sky"></div></div>
   <div class="haze"></div><div class="warm"></div><div class="frost"></div>
   <div class="person host"></div><div class="person seat l"></div><div class="person seat r"></div>
   <div class="shade"></div><div class="story" aria-live="polite"></div>
   </section>`;
  const root = layer.querySelector<HTMLElement>('.threshold')!;
  const inner = root.querySelector<HTMLElement>('.inn')!;
  const story = root.querySelector<HTMLElement>('.story')!;
  const room = source('mesa');
  inner.prepend(room);
  const slots = Array.from(root.querySelectorAll<HTMLElement>('.person'));
  const keys = ['AB', 'RB', 'MB'];
  for (let i = 0; i < 3; i++) {
    const img = source(keys[i]),
      canvas = document.createElement('canvas');
    const size = img.naturalWidth / 3;
    canvas.width = canvas.height = size;
    canvas.getContext('2d')!.drawImage(img, size * 2, 0, size, size, 0, 0, size, size);
    canvas.setAttribute('aria-hidden', 'true');
    slots[i].append(canvas);
  }
  root.classList.toggle('known', known);
  root.classList.toggle('remembered', heard);
  const allTimers = new Set<number>();
  function after(duration: number, cb: () => void) {
    const timer = window.setTimeout(() => {
      allTimers.delete(timer);
      if (root.isConnected) cb();
    }, duration);
    allTimers.add(timer);
  }
  let choice: Sister | undefined,
    done = false;
  let state = 0;
  const steps = dialogue(heard);
  const left = steps.findIndex((step) => step.id === 'leftCall');
  const right = steps.findIndex((step) => step.id === 'rightCall');
  function setStage(s: string) {
    root.dataset.scene = s;
    root.classList.toggle('seated', state >= left);
    root.classList.toggle('both', state >= right);
  }
  function focusTitle() {
    story.querySelector<HTMLElement>('[tabindex="-1"]')?.focus({ preventScroll: true });
  }
  function showHelp() {
    story.innerHTML = welcomeDealer(goal, true);
    story.querySelector<HTMLButtonElement>('[data-help]')!.onclick = () => {
      draw();
      story.querySelector<HTMLButtonElement>('[data-help]')!.focus();
    };
    focusTitle();
  }
  function draw() {
    const { id, speaker, text, action } = steps[state];
    const speech = id === 'leftCall' || id === 'rightCall';
    const terms = id === 'stakes';
    setStage(id);
    story.innerHTML = `<section class="chat ${terms ? 'terms' : ''}">
     <h2 tabindex="-1">${speaker}</h2><p>«${text}»</p>
     ${terms ? `<small>${t('goal', goal)} &nbsp; · &nbsp; ${t('soul')} 100 &nbsp; · &nbsp; ${t('lives', 3)}</small>` : ''}
     <div class="row">
      ${terms ? `<button data-home>${t('home')}</button><button data-help>${t('how')}</button>` : ''}
      <button class="gold" data-next>${action}</button></div></section>`;
    if (terms) {
      story.querySelector<HTMLButtonElement>('[data-help]')!.onclick = showHelp;
      story.querySelector<HTMLButtonElement>('[data-home]')!.onclick = exit;
    }
    const next = story.querySelector<HTMLButtonElement>('[data-next]')!;
    next.disabled = true;
    after(still ? 120 : speech ? 880 : 260, () => {
      next.disabled = false;
    });
    next.onclick = () => {
      next.disabled = true;
      cue(172, 0.13);
      state++;
      if (state === steps.length) select();
      else draw();
    };
    focusTitle();
  }
  function select() {
    setStage('select');
    story.innerHTML = `<div class="choose">
    <div class="ask"><small>${t('goal', goal)}</small><h2 tabindex="-1">${t('who')}</h2></div>
    <div class="seats"><button data-r="R" aria-pressed="false">${t('onLeft')}</button><button data-r="M" aria-pressed="false">${t('onRight')}</button></div>
    <footer><p></p><button id="play" class="gold" disabled>${t('withHer')}</button></footer>
   </div>`;
    const confirm = story.querySelector<HTMLButtonElement>('#play')!;
    const buttons = story.querySelectorAll<HTMLButtonElement>('[data-r]');
    for (const button of buttons)
      button.onclick = () => {
        if (done) return;
        choice = button.dataset.r === 'R' ? 'R' : 'M';
        const current = choice;
        root.dataset.pick = choice;
        buttons.forEach((b) => b.setAttribute('aria-pressed', String(button === b)));
        const sentence = story.querySelector('footer p')!;
        sentence.textContent = '';
        confirm.disabled = true;
        after(still ? 0 : choice === 'M' ? 470 : 105, () => {
          if (done || current !== choice) return;
          sentence.textContent = '«' + t(current === 'R' ? 'tauntL' : 'tauntR') + '»';
          confirm.disabled = false;
        });
      };
    confirm.onclick = () => {
      if (done || !choice) return;
      done = true;
      const chosen = choice;
      setStage('reveal');
      story.innerHTML = `<section class="chat">
        <h2 tabindex="-1">???</h2><p>«${t(chosen === 'M' ? 'meetM' : 'meetR')}»</p>
        <div class="row"><button data-deal class="gold" disabled>${t('deal')}</button></div>
      </section>`;
      const deal = story.querySelector<HTMLButtonElement>('[data-deal]')!;
      after(still ? 120 : 980, () => {
        deal.disabled = false;
      });
      deal.onclick = () => {
        deal.disabled = true;
        play(chosen);
      };
      focusTitle();
    };
    focusTitle();
  }
  draw();
  return () => {
    allTimers.forEach((timer) => clearTimeout(timer));
    room.remove();
  };
}
