import { dealDelay, dealDuration, flight, release } from './choreography';

type Origin = { x: number; y: number; width: number; angle: number };

function center(el: Element): Origin {
  const { left, top, width, height } = el.getBoundingClientRect();
  const angle = parseFloat(getComputedStyle(el).rotate) || 0;
  return { x: left + width / 2, y: top + height / 2, width: (el as HTMLElement).offsetWidth, angle };
}

function move(node: HTMLElement, from: Origin, delay: number, duration: number, deal = false) {
  const to = center(node);
  const dx = from.x - to.x,
    dy = from.y - to.y;
  const scale = from.width / Math.max(to.width, 1);
  const arc = Math.min(24, Math.hypot(dx, dy) * 0.1);
  // Los desplazamientos son relativos al centro en pantalla, incluso en cartas rotadas.
  const rotate = from.angle - to.angle;
  const radians = (to.angle * Math.PI) / 180;
  const cos = Math.cos(radians),
    sin = Math.sin(radians);
  const frame = (x: number, y: number, size: number, angle: number) =>
    `translate(${x * cos + y * sin}px,${y * cos - x * sin}px) rotate(${angle}deg) scale(${size})`;
  node.animate(
    [
      { transform: frame(dx, dy, scale, rotate), opacity: deal ? 0 : 1 },
      {
        transform: frame(dx * 0.49, dy * 0.49 - arc, (1 + scale) * 0.53, rotate * 0.4),
        opacity: 1,
        offset: 0.48,
      },
      { transform: 'none', opacity: 1 },
    ],
    { delay, duration, easing: 'cubic-bezier(.2,.48,.28,1)', fill: 'backwards' },
  );
}

export function dealCards(root: HTMLElement, mano: number) {
  const deck = root.querySelector<HTMLElement>('.mazo');
  const box = root.getBoundingClientRect();
  const source = deck?.offsetWidth
    ? center(deck)
    : {
        x: box.left + box.width * 0.78,
        y: box.top + box.height * 0.43,
        width: box.height * 0.045,
        angle: -9,
      };
  root
    .querySelectorAll<HTMLElement>('.hand .card')
    .forEach((el, i) => move(el, source, dealDelay(i, 0, mano), dealDuration, true));
  // Los dorsos del HUD cuentan cartas. El reparto físico termina en las manos.
  const actor = parseFloat(root.style.getPropertyValue('--actor'));
  const edge = parseFloat(root.style.getPropertyValue('--edge'));
  const offset = root.dataset.rival === 'M' ? 0 : -0.11;
  root.querySelectorAll<HTMLElement>('.dorsos i').forEach((counter, i) => {
    const delay = dealDelay(i, 1, mano);
    const card = document.createElement('i');
    card.className = 'inTransit';
    card.style.left = box.width / 2 + (offset + (i - 1) * 0.049) * actor + 'px';
    card.style.top = edge - actor * 0.31 + 'px';
    card.style.rotate = (i - 1) * 11 + 'deg';
    root.querySelector('.hud')!.append(card);
    move(card, source, delay, dealDuration, true);
    card.animate([{ opacity: 1 }, { opacity: 0 }], { delay: delay + dealDuration, duration: 90 }).onfinish =
      () => card.remove();
    counter.animate([{ opacity: 0 }, { opacity: 1 }], {
      delay: delay + dealDuration - 70,
      duration: 120,
      fill: 'backwards',
    });
  });
}

function cards(root: HTMLElement) {
  return Array.from(root.querySelectorAll<HTMLElement>('.hand .card, .played'));
}
function key(el: HTMLElement) {
  return el.querySelector('.face')!.getAttribute('aria-label')!;
}

/** Una sola captura por acción, justo antes de reconstruir el DOM. */
export function captureCards(root: HTMLElement) {
  const origins = new Map(cards(root).map((el) => [key(el), center(el)]));
  const grips = Array.from(root.querySelectorAll<HTMLElement>('.rig'), center);
  const box = root.getBoundingClientRect();
  const actor = parseFloat(root.style.getPropertyValue('--actor'));
  const edge = parseFloat(root.style.getPropertyValue('--edge'));
  return () => {
    if (root.dataset.panel !== 'play') return;
    for (const node of cards(root)) {
      const source = origins.get(key(node));
      if (node.matches('.played.fresh')) {
        const rival = node.classList.contains('them');
        const first = root.querySelectorAll('.played.them').length === 1;
        const right = node.querySelector('.deck-D') && first;
        const sign = right ? 1 : -1;
        const from = rival
          ? {
              x: box.left + box.width / 2 + sign * actor * 0.158,
              y: box.top + edge + actor * (!first && !node.querySelector('.deck-M') ? -0.19 : 0.024),
              width: actor * 0.167,
              angle: sign * 7,
            }
          : source;
        if (from) move(node, from, rival ? release : 0, flight, rival);
      } else if (source) {
        const to = center(node);
        if (Math.abs(source.x - to.x) + Math.abs(source.y - to.y) < 0.5) continue;
        // Se mueve el dibujo y queda estable el área táctil de la carta.
        const target = node.querySelector<HTMLElement>('.face')!;
        const a = (to.angle * Math.PI) / 180;
        const dx = source.x - to.x,
          dy = source.y - to.y;
        target.animate(
          [
            {
              transform: `translate(${dx * Math.cos(a) + dy * Math.sin(a)}px,${dy * Math.cos(a) - dx * Math.sin(a)}px) rotate(${source.angle - to.angle}deg)`,
            },
            { transform: 'none' },
          ],
          { duration: 225, easing: 'ease-out' },
        );
      }
    }
    root.querySelectorAll<HTMLElement>('.rig').forEach((el, i) => {
      if (!grips[i]) return;
      const dx = grips[i].x - center(el).x;
      if (dx)
        el.animate([{ transform: `translateX(${dx}px)` }, { transform: 'none' }], {
          duration: 225,
          easing: 'ease-out',
        });
    });
  };
}

/** La barra y el anotador solo reaccionan al cambio que los originó. */
export function captureHud(root: HTMLElement) {
  const previous = Array.from(
    root.querySelectorAll('.sheet b, .nightTitle small, .speech'),
    (el) => el.textContent,
  );
  const soul = root.querySelector<HTMLElement>('.bar i')?.style.width;
  return () => {
    const bar = root.querySelector<HTMLElement>('.bar i');
    if (bar && soul && bar.style.width !== soul)
      bar.animate([{ width: soul }, { width: bar.style.width }], { duration: 275, easing: 'ease-out' });
    root.querySelectorAll<HTMLElement>('.sheet b, .nightTitle small, .speech').forEach((node, i) => {
      if (previous[i] === node.textContent || previous[i] === undefined) return;
      if (node.matches('.sheet b')) {
        node.animate([{ scale: '1.3', color: '#ad1227' }, { scale: '1' }], {
          duration: 290,
          easing: 'ease-out',
        });
        const mark = node.parentElement?.querySelector('.tally svg:last-child path');
        mark?.animate(
          [
            { strokeDasharray: '110', strokeDashoffset: '110' },
            { strokeDasharray: '110', strokeDashoffset: '0' },
          ],
          { duration: 270 },
        );
      } else
        node.animate(
          [
            { opacity: 0.45, translate: '0 3px' },
            { opacity: 1, translate: '0 0' },
          ],
          { duration: 185, easing: 'ease-out' },
        );
    });
  };
}
