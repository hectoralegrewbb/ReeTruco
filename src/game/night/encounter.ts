import { humorText } from './humor';
import { t } from './i18n';
import { welcomeDealer } from './welcome';
import { dialogue, type Sister } from './story';
import { lowMotion, cue } from './stage';
import { drawBody } from './tailArt';
import { drawTail, Tail } from './tail';
import './encounter.css';

import { chatText, nickname, type Profile } from './chat';
import { met } from './encounterMemory';

const gestures: Readonly<Record<string, string>> = Object.freeze({
  inn: 'AA1', rain: 'repasador', rainReply: 'AA5', hello: 'AA4', limbo: 'AA5',
  pulseGone: 'AD2', died: 'AA8', watchReply: 'AD2', watchSilence: 'AA5',
  terms: 'AD5', lives: 'AA4', stakes: 'AC5', register: 'AB9',
});

export function encounterPose(scene: string): string {
  return Object.hasOwn(gestures, scene) ? gestures[scene] : 'AA1';
}

export function encounter(
  layer: HTMLElement,
  goal: 15 | 30,
  source: (s: string) => HTMLImageElement,
  exit: () => void,
  play: (r: Sister, profile: Profile) => void,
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
  const portraits: ((delta: number, reduced: boolean) => void)[] = [];
  const keys = ['AA', 'RB', 'MB'];
  for (let i = 0; i < 3; i++) {
    const img = source(keys[i]),
      canvas = document.createElement('canvas');
    const size = img.naturalWidth / 3;
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    if (i === 0) ctx.drawImage(img, 0, 0, size, size, 0, 0, size, size);
    else {
      const body = document.createElement('canvas');
      body.width = body.height = size;
      const id = keys[i] + '3';
      drawBody(body.getContext('2d')!, img, id);
      const melina = i === 2;
      const tail = new Tail(melina, melina ? 1 : -1);
      portraits.push((delta, reduced) => {
        ctx.clearRect(0, 0, size, size);
        ctx.save();
        ctx.scale(size / 400, size / 400);
        ctx.translate(200, melina ? 361 : 352);
        drawTail(ctx, tail.sample(id, delta, 198, reduced), melina);
        ctx.restore();
        ctx.drawImage(body, 0, 0);
      });
    }
    canvas.setAttribute('aria-hidden', 'true');
    slots[i].append(canvas);
  }
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let frame = 0,
    last = 0;
  function animate(time: number) {
    if (!root.isConnected || motion.matches) return;
    if (time - last >= 32) {
      portraits.forEach((paint) => paint(last ? (time - last) / 1000 : 0, false));
      last = time;
    }
    frame = requestAnimationFrame(animate);
  }
  function refreshTails() {
    cancelAnimationFrame(frame);
    last = 0;
    portraits.forEach((paint) => paint(0, motion.matches));
    if (!motion.matches && root.classList.contains('seated')) frame = requestAnimationFrame(animate);
  }
  motion.addEventListener('change', refreshTails);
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
  const host = slots[0].querySelector('canvas')!;
  let current = 'AA1';
  function dealer(id: string) {
    if (current === id) return;
    const standalone = id === 'repasador';
    const image = source(standalone ? id : id.slice(0, 2));
    const pos = standalone ? 0 : Number(id[2]) - 1;
    const size = standalone ? image.naturalWidth : image.naturalWidth / 3;
    if (!motion.matches) {
      const old = host.cloneNode(false) as HTMLCanvasElement;
      old.getContext('2d')!.drawImage(host, 0, 0);
      host.after(old);
      const blend = old.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 280, easing: 'ease-in-out' });
      blend.onfinish = blend.oncancel = () => old.remove();
      host.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' });
    }
    current = id;
    const ctx = host.getContext('2d')!;
    ctx.clearRect(0, 0, host.width, host.height);
    ctx.drawImage(image, (pos % 3) * size, Math.floor(pos / 3) * size, size, size, 0, 0, host.width, host.height);
  }
  function setStage(s: string) {
    root.dataset.scene = s;
    const seated = root.classList.contains('seated');
    const choosing = s === 'select' || s === 'reveal';
    const sisters = choosing || state === left || state === right;
    if (!sisters) dealer(encounterPose(s));
    root.classList.toggle('seated', sisters);
    root.classList.toggle('both', choosing || state === right);
    if (seated !== root.classList.contains('seated')) refreshTails();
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
    const line = speaker ? '«' + text + '»' : text;
    story.innerHTML = `<section class="chat ${terms ? 'terms' : ''} ${speaker ? '' : 'silence'}">
     ${speech || !speaker ? '<p tabindex="-1">' : `<h2 tabindex="-1">${speaker}</h2><p>`}${line}</p>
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
      if (state === steps.length) register();
      else draw();
    };
    focusTitle();
  }
  function register() {
    setStage('register');
    const copy = chatText();
    story.innerHTML = `<form class="chat register" autocomplete="off">
      <h2 tabindex="-1">Don Alfredo</h2>
      <p>«${copy.ask}»</p>
      <input data-alias aria-label="${copy.alias}" placeholder="${copy.alias}" maxlength="24" autocomplete="off" autocorrect="off" spellcheck="false" aria-describedby="aliasInfo">
      <span id="aliasInfo" role="status">${copy.info}</span>
      <div class="row"><button type="button" data-blank>${copy.blank}</button>
      <button type="submit" class="gold" disabled>${copy.write}</button></div></form>`;
    const form = story.querySelector('form')!;
    const input = form.querySelector<HTMLInputElement>('[data-alias]')!;
    const submit = form.querySelector<HTMLButtonElement>('[type=submit]')!;
    const info = form.querySelector('#aliasInfo')!;
    input.oninput = () => {
      submit.disabled = !nickname(input.value);
      const invalid = submit.disabled && !!input.value;
      input.setAttribute('aria-invalid', String(invalid));
      info.textContent = invalid ? copy.error : copy.info;
    };
    form.querySelector<HTMLButtonElement>('[data-blank]')!.onclick = () => select({ alias: '' });
    form.onsubmit = (event) => {
      event.preventDefault();
      const alias = nickname(input.value);
      if (alias) select({ alias });
    };
    focusTitle();
  }
  function select(profile: Profile) {
    setStage('select');
    story.innerHTML = `<div class="choose">
    <div class="ask"><small>${t('goal', goal)}</small><h2 tabindex="-1">${t('who')}</h2></div>
    <div class="seats"><button data-r="R" aria-pressed="false" aria-label="${t('onLeft')}"></button><button data-r="M" aria-pressed="false" aria-label="${t('onRight')}"></button></div>
    <footer><p></p><button id="play" class="gold" disabled>${t('withHer')}</button></footer>
   </div>`;
    if (!profile.alias) story.querySelector('footer p')!.textContent = humorText().A1;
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
        <p tabindex="-1">«${t(chosen === 'M' ? 'meetM' : 'meetR')}»</p>
        <div class="row"><button data-deal class="gold" disabled>${t('deal')}</button></div>
      </section>`;
      const deal = story.querySelector<HTMLButtonElement>('[data-deal]')!;
      after(still ? 120 : 980, () => {
        deal.disabled = false;
      });
      deal.onclick = () => {
        deal.disabled = true;
        play(chosen, profile);
      };
      focusTitle();
    };
    focusTitle();
  }
  draw();
  return () => {
    cancelAnimationFrame(frame);
    motion.removeEventListener('change', refreshTails);
    allTimers.forEach((timer) => clearTimeout(timer));
    room.remove();
  };
}
