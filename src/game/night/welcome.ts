import { face } from './cards';
import { language, languages, t } from './i18n';

export function loadingCount(ratio: number) {
  const progress = Number.isFinite(ratio) ? Math.min(1, Math.max(0, ratio)) : 0;
  return {
    cards: Math.floor(40 * progress),
    souls: Math.floor(7 * progress),
    percent: Math.floor(100 * progress),
  };
}

export function loader(layer: HTMLElement) {
  layer.innerHTML = `<section class="dealing">
    <div class="shuffle" aria-hidden="true">${(['basto', 'espada', 'oro'] as const).map((suit, i) => face({ suit, value: i === 2 ? 7 : 1 }, 'R')).join('')}</div>
    <h1>Ree<i>Truco</i></h1>
    <div class="spirits" aria-hidden="true">${'<i></i>'.repeat(7)}</div>
    <div class="loadNumbers"><span>${t('cards')} <b></b> / 40</span><strong></strong><span>${t('souls')} <b></b> / 7</span></div>
    <progress max="100" aria-label="${t('loading')}"></progress>
    <p role="status">${t('loading')}</p></section>`;
  const [cards, souls] = layer.querySelectorAll('.loadNumbers b');
  const percent = layer.querySelector('strong')!;
  const bar = layer.querySelector('progress')!;
  const lights = layer.querySelectorAll('.spirits i');
  function update(n: number) {
    const result = loadingCount(n);
    bar.value = result.percent;
    cards.textContent = String(result.cards);
    souls.textContent = String(result.souls);
    percent.textContent = result.percent + '%';
    lights.forEach((s, i) => s.classList.toggle('lit', i < result.souls));
  }
  update(0);
  return update;
}

export function mainMenu() {
  const options = Object.entries(languages)
    .map(
      ([code, name]) => `<option value="${code}" ${language() === code ? 'selected' : ''}>${name}</option>`,
    )
    .join('');
  return `<div class="intro titleScreen">
   <label class="locale"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="4" ry="10"/><path d="M2 12h20M4 6.5q8 3 16 0M4 17.5q8-3 16 0"/></svg><select aria-label="${t('language')}">${options}</select></label>
   <div class="brand"><small>${t('oneNight')}</small>
   <h1>Ree<i>Truco</i></h1></div>
   <footer><p id="length">${t('length')}</p>
   <div class="row" role="group" aria-labelledby="length"><button data-mode="15">${t('easy')} · 15</button><button data-mode="30">${t('normal')} · 30</button></div>
   <button class="gold" id="play">${t('start')}</button></footer>
 </div>`;
}

export function welcomeDealer(goal: 15 | 30, help: boolean) {
  const copy = help
    ? [t('h1'), 'Envido · ' + t('envidoRule'), t('h3'), t('h4'), t('h5'), t('h6')]
        .map((line) => `<p>${line}</p>`)
        .join('')
    : `${t('intro')}<p>${t('rules', goal)}</p>`;
  return `<section class="panel dealer ${help ? 'long' : ''}" aria-labelledby="dealerName">
   <h2 id="dealerName" tabindex="-1">${help ? 'Don Alfredo' : '???'}</h2>
   <div class="copy" tabindex="0">${copy}</div>
   <div class="row"><button data-help>${t(help ? 'back' : 'how')}</button>
   ${help ? '' : `<button class="gold" data-next>${t('pick')}</button>`}</div>
 </section>`;
}

export function chooseRival(goal: 15 | 30) {
  return `<div class="intro rivals">
   <div class="brand"><small>${t('goal', goal)}</small><h2 tabindex="-1">${t('choose')}</h2></div>
   <div class="duo"><button data-r="R"><strong>${t('onLeft')}</strong><em>${t('bold')}</em></button>
   <button data-r="M"><strong>${t('onRight')}</strong><em>${t('quiet')}</em></button></div>
   <footer><p aria-live="polite"></p><button class="gold" id="play" disabled>${t('deal')}</button></footer>
 </div>`;
}
