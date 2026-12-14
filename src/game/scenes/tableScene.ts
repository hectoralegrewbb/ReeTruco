import * as Phaser from 'phaser';
import { BasicAi, initialCards, type TrucoAi } from '../../ai/basicAi';
import {
  normalRules,
  calculateEnvido,
  cardLabel,
  sameCard,
  type TrucoMatch,
  type HandAction,
  type MatchEvent,
  type MatchRules,
} from '../../engine';
import { actionLabel, eventText } from '../labels';
import {
  Night,
  canRescue,
  names,
  opening,
  progress,
  readTell,
  relics,
  type Sister,
  type Tell,
} from '../night/story';
import { Book } from '../night/book';
import { Replay } from '../night/replay';
import { Stage, overlay, cue, sound, anger, lowMotion } from '../night/stage';
import { idlePose, playPose } from '../night/rivalHand';
import { callLabel, fadeIn, shake, stamp } from '../night/effects';
import { escapeText, face } from '../night/cards';
import { captureCards, captureHud, dealCards } from '../night/cardMotion';
import { flight, landing } from '../night/choreography';
import { icons, scoreSheet, tableProps, topBar } from '../night/hud';

const human = 0,
  rival = 1;
type Panel =
  | 'play'
  | 'intro'
  | 'book'
  | 'help'
  | 'room'
  | 'end'
  | 'choice'
  | 'offer'
  | 'result'
  | 'soul'
  | 'quit'
  | 'menu'
  | 'wager';
type Button = { label: string; onTap: () => void; disabled?: boolean; envido?: boolean };

export class TableScene extends Phaser.Scene {
  private match!: TrucoMatch;
  private ai!: TrucoAi;
  private layer!: HTMLElement;
  private stage!: Stage;
  private night!: Night;
  private replay!: Replay;
  private book = new Book();
  private messages: string[] = [];
  private panel: Panel = 'intro';
  private fadedPanel?: Panel;
  private previous: Panel = 'play';
  private aiThinking = false;
  private buttons: Button[] = [];
  private tell!: Tell;
  private seen = false;
  private evidence = false;
  private inspected = false;
  private accused = false;
  private chamuyo = false;
  private peekText = '';
  private memo = '';
  private lastPose = '';
  private gesture?: Phaser.Time.TimerEvent;
  private result: [string, string] = ['', ''];
  private endingPose = '';
  private checkpoint = { seal: 1, step: 0, caught: 0, used: false };
  private clock = '00:00';
  private lastPlayed = '';
  private pan = 0;
  private rage = false;
  constructor() {
    super('table');
  }

  init(data: { rules?: MatchRules; rival?: Sister }): void {
    const rules = data.rules?.targetScore === 15 ? data.rules : normalRules;
    this.night = new Night(data.rival === 'M' ? 'M' : 'R', rules.targetScore);
    this.panel = 'intro';
    this.pan = 0;
    this.clock = '00:00';
    this.newMatch(rules);
  }

  private newMatch(rules: MatchRules) {
    this.replay = new Replay(rules);
    this.match = this.replay.create();
    this.night.checkpoint = 0;
    if (this.who !== 'D') {
      this.clock = '00:00';
      this.night.caught = 0;
      this.night.clues.clear();
    }
    this.night.seals = this.who === 'D' ? 7 : 1;
    this.night.pause = this.night.usedBet = this.night.bet = this.night.peek = false;
    this.checkpoint = { seal: this.night.seals, step: 0, caught: this.night.caught, used: false };
    this.resetHand();
  }

  private get who() {
    return this.night.rival;
  }
  private get name() {
    return names[this.who];
  }
  private get done() {
    return this.match.winner !== null || this.match.hand.isFinished;
  }

  private resetHand() {
    this.clearPose();
    this.aiThinking = this.seen = this.accused = this.chamuyo = this.inspected = false;
    this.peekText = this.memo = this.lastPlayed = '';
    const [us, them] = this.match.score;
    this.ai = new BasicAi({
      bluffChance: { R: 0.2, M: 0.105, D: 0.235 }[this.who] + (us - them >= 5 ? 0.09 : 0),
    });
    this.tell = readTell(
      this.who,
      initialCards(this.match.hand.getView(), rival),
      this.night.seals,
      us - them,
      Math.random(),
    );
    this.messages = [this.match.hand.mano === human ? 'Sos mano.' : this.name + ' es mano.'];
    if (this.night.peek) {
      this.peekText = 'Viste el ' + cardLabel(this.match.hand.getView().remainingCards[1][0]) + '.';
      this.night.peek = false;
    }
  }

  create(): void {
    this.fadedPanel = undefined;
    this.layer = overlay(this);
    this.stage = new Stage(this, this.layer);
    this.layer.onclick = (e) => {
      const b = (e.target as Element).closest<HTMLButtonElement>('button[data-i]');
      if (!b || b.disabled || !this.layer.contains(b)) return;
      const cmd = this.buttons[Number(b.dataset.i)];
      if (cmd && !cmd.disabled) {
        if (cmd.label !== 'Silenciar') cue();
        cmd.onTap();
      }
    };
    this.render();
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.clearPose());
  }

  private clearPose() {
    this.gesture?.remove(false);
    this.gesture = undefined;
    this.evidence = this.rage = false;
    this.lastPose = '';
  }

  private act(id: string, duration: number, evidence = false, fury = false) {
    this.clearPose();
    this.lastPose = id;
    this.evidence = evidence;
    this.rage = fury;
    if (fury) cue(this.who === 'M' ? 103 : 66, 1.9);
    this.gesture = this.time.delayedCall(duration, () => {
      const needsRefresh = this.inspected || this.evidence || this.rage;
      this.clearPose();
      this.inspected = false;
      if (this.panel === 'play') {
        if (needsRefresh) this.render();
        else this.drawStage();
        this.scheduleAi();
      }
    });
  }

  private get rivalCards() {
    return this.match.hand.getView().remainingCards[1].length;
  }

  private drawStage() {
    const panel = this.panel;
    const id =
      panel === 'intro'
        ? 'AB3'
        : panel === 'help'
          ? 'AC1'
          : panel === 'offer'
            ? 'DD4'
            : panel === 'result'
              ? this.endingPose
              : panel === 'choice'
                ? this.who === 'R'
                  ? 'RE6'
                  : 'MD2'
                : panel === 'end'
                  ? this.match.winner === 1
                    ? this.who === 'R'
                      ? 'RE3'
                      : this.who === 'D'
                        ? 'DD5'
                        : 'MD1'
                    : this.who === 'R'
                      ? 'RE6'
                      : this.who === 'D'
                        ? 'DD6'
                        : 'MD2'
                  : this.lastPose || idlePose(this.who, this.rivalCards);
    this.stage.show(id, panel === 'room', this.seen && id === this.tell.pose);
    this.layer.dataset.rival = this.who;
    this.layer.dataset.fury = this.rage && panel === 'play' ? this.who : '';
    this.layer.classList.toggle('proof', this.evidence && panel === 'play');
    this.layer.classList.toggle('reading', this.seen && id === this.tell.pose);
  }

  private beginHand() {
    this.panel = 'play';
    // Las pistas físicas siempre preceden al turno, nunca corren detrás de un diálogo.
    const trial =
      this.night.seals >= 2 &&
      (this.match.handCount % 3 === 0 || (!this.night.caught && this.night.checkpoint > 0));
    const real = trial && (this.match.handCount % 3 !== 1 || this.who === 'D');
    if (trial) {
      this.inspected = true;
      this.act(
        real ? { R: 'RC5', M: 'MB9', D: 'DB9' }[this.who] : { R: 'RC3', M: 'MB7', D: 'DB7' }[this.who],
        2200,
        real,
      );
    } else this.act(this.match.handCount === 1 ? this.who + 'B3' : this.tell.pose, 900);
    this.render();
    if (!lowMotion()) dealCards(this.layer, this.match.hand.mano);
    this.scheduleAi();
  }

  private applyAction(action: HandAction): void {
    if (this.panel !== 'play' || this.done || this.inspected || !this.match.hand.isLegal(action)) return;
    const animate = action.type === 'playCard' && !lowMotion() ? captureCards(this.layer) : undefined;
    const wasFalta = this.match.hand.getView().envidoChain.includes('faltaEnvido');
    const events = this.match.apply(action);
    this.replay.add(action);
    this.clearPose();
    this.inspected = false;
    if (action.type === 'playCard') cue(165, 0.08);
    this.lastPlayed = action.type === 'playCard' ? cardLabel(action.card) : '';
    this.log(events);
    const n = this.night;
    let lead = '';
    let reaction = '';
    let rage = false;
    let hold = 740;
    if (action.player === rival) {
      if (action.type === 'truco') cue(132, 0.26);
      const level = this.match.hand.getView().trucoPendingLevel ?? 2;
      const index =
        action.type === 'envido'
          ? ['envido', 'realEnvido', 'faltaEnvido'].indexOf(action.call) + 1
          : action.type === 'truco'
            ? level + 2
            : action.type === 'quiero'
              ? 7
              : 8;
      const pose =
        action.type === 'playCard'
          ? playPose(this.who, this.rivalCards)
          : action.type === 'mazo'
            ? this.who + 'B6'
            : this.who === 'R'
              ? 'RD' + Math.max(1, index - 2)
              : this.who + 'C' + index;
      lead = pose;
    }
    const call = callLabel(action, this.match.hand.getView().trucoPendingLevel ?? 2);
    if (call)
      stamp(
        this.layer,
        call === 'Falta envido' && n.seals === 7 ? 'Falta del alma' : call,
        action.player === rival,
      );
    if (action.type === 'truco') shake(this.layer);
    if (events.some((e) => e.type === 'trickResolved') && !this.done) {
      const side = this.match.hand.getView().trickResults.at(-1);
      if (side === 0) reaction = { R: 'RE4', M: 'MD2', D: 'DD2' }[this.who];
      if (side === 1) reaction = { R: 'RE2', M: 'MD1', D: 'DD1' }[this.who];
    }
    const final = events.find((e) => e.type === 'handFinished');
    const envido = events.find((e) => e.type === 'envidoResolved');
    if (envido?.accepted && wasFalta && n.seals === 7 && envido.winner === 1)
      n.changeSoul(-(n.goal - this.match.score[0]));
    const p = progress(this.match.score, n.goal, this.who === 'D');
    if (this.clock < p.time) this.clock = p.time;
    if (this.done) {
      const wonBy = this.match.winner ?? final!.winner;
      n.closeHand(this.match.score, this.match.winner, wonBy);
      const cards = initialCards(this.match.hand.getView(), rival).map(cardLabel).join(', ');
      this.memo = this.tell.evidence + ' · ' + cards;
      const claim =
        this.match.handCount === 1 && !this.seen
          ? ''
          : this.tell.remark + ' · ' + (this.tell.honest ? 'Verdad' : 'Farol') + ' · ';
      this.book.write(this.name + ' · ' + claim + this.tell.evidence + ' · ' + cards);
      if (n.pause) {
        this.replay.checkpoint();
        this.checkpoint = { seal: n.seals, step: n.checkpoint, caught: n.caught, used: n.usedBet };
      }
      const big = wonBy === 0 && (this.match.winner === 0 || (final?.points ?? 0) >= 3);
      rage = big;
      hold = big ? 2100 : 950;
      reaction = big
        ? anger[this.who]
        : this.who === 'R'
          ? wonBy
            ? 'RE2'
            : 'RE4'
          : this.who + (wonBy ? 'D1' : 'D2');
    } else if (events.some((e) => e.type === 'trucoAccepted' && e.level === 4) && !n.usedBet)
      this.panel = 'wager';
    if (n.soul === 0) this.exhaust();
    // Se anima en orden: soltar el naipe, apoyarlo, reaccionar. Un gesto nuevo
    // cancela la segunda parte y nunca se arrastra un temporizador a otra mano.
    if (this.panel === 'play' && (lead || reaction)) {
      const delay =
        !reaction || lowMotion()
          ? 0
          : action.type === 'playCard'
            ? lead
              ? landing
              : flight
            : lead
              ? 285
              : 0;
      if (delay) {
        this.act(lead || idlePose(this.who, this.rivalCards), delay + hold);
        const token = this.gesture;
        this.time.delayedCall(delay, () => {
          if (this.gesture !== token || this.panel !== 'play') return;
          this.act(reaction, hold, false, rage);
          this.drawStage();
        });
      } else this.act(reaction || lead, hold, false, rage);
    }
    this.render();
    animate?.();
    this.lastPlayed = '';
    this.scheduleAi();
  }

  private scheduleAi(): void {
    const hand = this.match.hand;
    if (
      this.done ||
      this.panel !== 'play' ||
      hand.actor !== rival ||
      this.aiThinking ||
      this.inspected ||
      this.evidence ||
      this.rage
    )
      return;
    this.aiThinking = true;
    this.time.delayedCall(this.who === 'M' ? 1050 : 820, () => {
      if (hand !== this.match.hand) return;
      this.aiThinking = false;
      if (this.panel !== 'play' || this.done || hand.actor !== rival || this.evidence || this.rage) return;
      this.applyAction(this.ai.decide(hand.getView(), hand.legalActions(rival), rival));
    });
  }

  private nextHand(): void {
    if (!this.done || this.match.winner !== null) return;
    this.match.startNextHand();
    this.replay.next();
    this.night.pause = false;
    this.resetHand();
    this.beginHand();
  }

  private log(events: MatchEvent[]): void {
    for (const event of events) {
      if (event.type === 'scoreChanged') continue;
      const text =
        event.type === 'matchFinished'
          ? event.winner === 0
            ? 'Ganaste el partido.'
            : this.name + ' ganó el partido.'
          : event.type === 'trickResolved'
            ? event.result === 'parda'
              ? 'Parda.'
              : event.result === 0
                ? 'Ganaste la baza.'
                : this.name + ' ganó la baza.'
            : event.type === 'cardPlayed'
              ? (event.player === 0 ? 'Jugaste ' : this.name + ' jugó ') + cardLabel(event.card)
              : eventText(event);
      if (text)
        this.messages.push(
          text
            .replaceAll('Malena', this.name)
            .replace('Vos se fue al mazo.', 'Te fuiste al mazo.')
            .replace('Falta envido', this.night.seals === 7 ? 'Falta del alma' : 'Falta envido'),
        );
    }
    this.messages = this.messages.slice(-2);
  }

  private open(panel: Panel) {
    this.panel = panel;
    this.render();
    this.scheduleAi();
  }
  private popup(panel: Panel) {
    if (this.inspected || this.rage) return;
    this.previous = this.panel;
    this.open(panel);
  }
  private exhaust() {
    this.clearPose();
    this.night.attempts--;
    if (this.night.attempts <= 0)
      this.finish(
        ['La condena', 'Alfredo baja la mirada. Ahora hay otra silla de este lado del contrato.'],
        'AE1',
      );
    else this.panel = 'soul';
  }
  private revive() {
    const n = this.night;
    n.soul = 100;
    n.pause = n.bet = n.peek = false;
    this.match = this.replay.restore();
    this.clock = progress(this.match.score, n.goal, this.who === 'D').time;
    n.checkpoint = this.checkpoint.step;
    n.seals = this.checkpoint.seal;
    n.caught = this.checkpoint.caught;
    n.usedBet = this.checkpoint.used;
    this.resetHand();
    this.beginHand();
  }
  private finish(ending: [string, string], id: string) {
    if (this.night.attempts > 0) this.clock = '06:00';
    this.result = ending;
    this.endingPose = id;
    this.panel = 'result';
    this.book.write(ending.join(' · '));
    this.render();
  }
  private choose(stay: boolean) {
    this.finish(this.night.ending(stay), this.who === 'R' ? (stay ? 'RF6' : 'RF5') : stay ? 'MD5' : 'MD6');
  }
  private rescue() {
    if (!canRescue(this.night, this.match.winner)) return;
    this.night.startRescue();
    this.newMatch(this.match.rules);
    this.beginHand();
  }
  private cmd(label: string, onTap: () => void, cls = '', disabled = false, body?: string, style = '') {
    const i = this.buttons.push({ label, onTap, disabled }) - 1;
    return `<button data-i="${i}" aria-label="${escapeText(label)}" class="${cls}" ${disabled ? 'disabled' : ''} style="${style}">${body ?? escapeText(label)}</button>`;
  }
  private renderTricks(): string {
    const view = this.match.hand.getView();
    return (
      '<div class="tricks">' +
      view.tricks
        .map((pair, i) => {
          if (!pair[0] && !pair[1]) return '';
          const result = view.trickResults[i];
          return (
            '<div class="pair">' +
            ([1, 0] as const)
              .map((p) => {
                const card = pair[p];
                return card
                  ? `<div class="played ${p ? 'them' : 'us'} ${result === p ? 'won' : ''} ${cardLabel(card) === this.lastPlayed ? 'fresh' : ''}">${face(card, this.who, true)}</div>`
                  : '<div></div>';
              })
              .join('') +
            '</div>'
          );
        })
        .join('') +
      '</div>'
    );
  }

  private buttonSpecs(): Button[] {
    if (this.match.winner !== null)
      return [
        {
          label: 'Ver desenlace',
          onTap: () => {
            this.clearPose();
            this.open('end');
          },
        },
      ];
    if (this.done)
      return [
        ...(this.night.pause
          ? [
              {
                label: 'Explorar',
                onTap: () => {
                  this.clearPose();
                  this.memo = 'Buscá pistas antes de seguir jugando.';
                  this.open('room');
                },
              },
            ]
          : []),
        { label: 'Siguiente mano', onTap: () => this.nextHand() },
      ];
    const view = this.match.hand.getView();
    return this.match.hand
      .legalActions(human)
      .filter((a) => a.type !== 'playCard')
      .map((a) => {
        const label = actionLabel(
          a,
          (view.trucoPendingLevel ?? view.trucoLevel) + 1,
          view.pendingCall?.kind === 'truco',
        );
        return {
          label: this.night.seals === 7 && label === 'Falta envido' ? 'Falta del alma' : label,
          onTap: () => this.applyAction(a),
          envido: a.type === 'envido',
        };
      });
  }

  private render(): void {
    const entering = this.panel !== this.fadedPanel;
    const animateHud = !entering && !lowMotion() ? captureHud(this.layer) : undefined;
    if (entering) this.layer.querySelector('.stamp')?.remove();
    this.fadedPanel = this.panel;
    this.buttons = [];
    this.drawStage();
    const n = this.night;
    const cmd = this.cmd.bind(this);
    const back = () => this.open(this.previous);
    const exit = () => this.scene.start('menu');
    const box = (title: string, content: string, buttons: string, cls = '') =>
      `<section class="panel ${cls}"><h2>${escapeText(title)}</h2><div class="copy">${content}</div><div class="row">${buttons}</div></section>`;
    const corner =
      cmd('Libreta', () => this.popup('book'), '', this.inspected || this.rage, icons.book) +
      cmd('Menú', () => this.popup('menu'), '', this.inspected || this.rage, icons.gear);
    let header = topBar({
      soul: n.soul,
      attempts: n.attempts,
      clock: this.clock,
      seals: n.seals,
      buttons: corner,
    });
    if (this.panel !== 'room')
      header += tableProps() + scoreSheet(this.match.score, this.name, n.goal, this.match.handCount);
    let area = '';
    switch (this.panel) {
      case 'intro':
        area = box(
          'Don Alfredo',
          '«Bienvenido al limbo. Soy el que reparte. Tenés hasta el alba para recuperar tu alma. El reloj solo avanza cuando se anotan puntos.»<p>Primero a ' +
            n.goal +
            '. Sin flor. Cada cinco puntos podés levantarte al terminar la mano.</p>',
          cmd('Cómo jugar', () => this.popup('help')) + cmd('Que reparta', () => this.beginHand(), 'gold'),
        );
        break;
      case 'help':
        area = box(
          'Don Alfredo',
          `«Dos bazas y te llevás la mano. Si empatan la primera, decide la próxima que tenga ganador. Con tres pardas gana quien es mano.»
        <p><b>Tu envido · ${calculateEnvido(initialCards(this.match.hand.getView(), 0))}</b> — Dos del mismo palo suman 20 más sus tantos. Las figuras valen cero. Cantá antes de tirar tu primera carta.</p>
        <p>Las bravas mandan. De mayor a menor, ancho de espada, ancho de basto, siete de espada y siete de oro. Siguen 3, 2, anchos falsos, 12, 11, 10, otros 7, 6, 5 y 4.</p>
        <p>Mirar fijo repite un gesto. Puede mentir. Para acusar buscá un naipe que se desliza junto a la muñeca. Acertar recupera 10 de alma y errar cuesta 10.</p>
        <p>Al llegar a cero gastás una vida y volvés al último descanso. Con tres agotadas perdés tu alma. En el séptimo sello perder una falta querida cuesta también el alma equivalente a los puntos que te faltan.</p>`,
          cmd('Volver', back, 'gold'),
          'long',
        );
        break;
      case 'book':
        area = box(
          'La libreta',
          (this.book.temporary
            ? 'Solo disponible en esta sesión. '
            : 'En este dispositivo · últimas 80 notas.') +
            (this.book.notes.length
              ? this.book.notes.map((s) => '<p>' + escapeText(s) + '</p>').join('')
              : '<p>Al terminar la primera mano, compará lo que dijo con lo que tenía.</p>'),
          cmd(
            'Borrar notas',
            () => {
              if (window.confirm('¿Borrar toda la libreta de este dispositivo?')) {
                this.book.clear();
                this.render();
              }
            },
            '',
            !this.book.notes.length,
          ) + cmd('Volver', back, 'gold'),
          'long',
        );
        break;
      case 'quit':
        area = box(
          '¿Abandonás la mesa?',
          'Perdés el avance de esta partida. Conservás las notas.',
          cmd('Salir', exit) + cmd('Seguir', back, 'gold'),
        );
        break;
      case 'menu':
        area = box(
          'La mesa',
          'La partida queda en pausa.',
          cmd('Cómo jugar', () => this.open('help')) +
            cmd(sound() ? 'Silenciar' : 'Activar sonido', () => {
              sound(!sound());
              this.render();
            }) +
            cmd('Salir', () => this.open('quit')) +
            cmd('Volver', back, 'gold'),
        );
        break;
      case 'wager':
        area = box(
          'Vale cuatro querido',
          'Una vez por partido podés apostar también 15 de alma. La mano sigue valiendo cuatro puntos.',
          cmd('Paso', () => this.open('play')) +
            cmd(
              'Me juego el alma',
              () => {
                n.bet = n.usedBet = true;
                this.open('play');
              },
              'gold',
            ),
        );
        break;
      case 'soul':
        area = box(
          'Se apagó tu alma',
          'Quedan ' + n.attempts + ' vidas. Alfredo te devuelve al último descanso o al comienzo del duelo.',
          cmd('Volver con 100 de alma', () => this.revive(), 'gold'),
        );
        break;
      case 'room':
        area =
          '<div class="pan"><div class="room">' +
          relics
            .map((r, i) =>
              cmd(
                (n.clues.has(i) ? '✓ ' : '✦ ') + r.title,
                () => {
                  if (!n.clues.has(i)) this.book.write(r.text);
                  n.clues.add(i);
                  this.memo = r.text;
                  this.render();
                },
                'spot',
                false,
                undefined,
                'left:' + r.x + '%;top:' + r.y + '%',
              ),
            )
            .join('') +
          '</div></div>' +
          cmd(
            'Mover la vista',
            () => {
              const strip = this.layer.querySelector('.pan')!;
              strip.scrollLeft =
                strip.scrollLeft >= strip.scrollWidth - strip.clientWidth - 3
                  ? 0
                  : strip.scrollLeft + strip.clientWidth * 0.75;
            },
            'panButton',
            false,
            'Deslizar ↔',
          ) +
          box(
            'La pulpería',
            escapeText(this.memo),
            cmd(
              n.peek ? 'Pacto aceptado' : 'Ver una carta · −10',
              () => {
                n.changeSoul(-10);
                n.peek = true;
                this.memo = 'En la próxima mano vas a ver una de sus cartas.';
                this.render();
              },
              '',
              n.peek || n.soul <= 10,
            ) + cmd('Volver a la mesa', () => this.nextHand(), 'gold'),
            'explore',
          );
        break;
      case 'end':
        if (this.who === 'D') {
          const freed = this.match.winner === 0;
          area = box(
            freed ? 'El contrato se rompe' : 'La casa cobra',
            freed
              ? 'Alfredo puede cruzar la puerta con vos.'
              : 'El Diablo se queda con el crupier. Tu libertad sigue en pie.',
            cmd(
              'Continuar',
              () =>
                this.finish(
                  freed
                    ? [
                        'Dos al amanecer',
                        '«La primera ronda la pago yo, pibe.» Alfredo deja el mazo y te sigue a la calle.',
                      ]
                    : ['Una sola sombra', 'Cruzás la puerta. Del otro lado, Alfredo vuelve a repartir.'],
                  freed ? 'AE6' : 'AD6',
                ),
              'gold',
            ),
          );
        } else if (this.match.winner === 0) {
          const unlocked = canRescue(n, this.match.winner);
          area = box(
            'El séptimo sello',
            unlocked
              ? 'El reloj da una campanada. Alfredo mira el contrato. «Vos también viste cómo lo hizo.»'
              : 'El contrato se abre. ' + this.name + ' espera tu decisión.',
            cmd('Decidir mi destino', () => this.open('choice'), 'gold') +
              (unlocked ? cmd('Preguntar por Alfredo', () => this.open('offer')) : ''),
          );
        } else {
          area = box(
            'La deuda sigue',
            'Te quedan ' + n.soul + ' de alma. Podés pedir revancha en esta misma noche.',
            cmd('Abandonar', exit) +
              cmd(
                'Revancha',
                () => {
                  this.newMatch(this.match.rules);
                  this.beginHand();
                },
                'gold',
              ),
          );
        }
        break;
      case 'offer':
        area = box(
          'La última cláusula',
          '«Un partido más, por el alma del crupier. La tuya ya es libre.»',
          cmd('Declinar', () => this.open('choice')) + cmd('Retar al Diablo', () => this.rescue(), 'gold'),
        );
        break;
      case 'choice':
        area = box(
          'Antes del alba',
          this.who === 'M'
            ? '«Si te vas ahora… ¿te vas a acordar de mí?»'
            : '«Ya ganaste. ¿Y si te quedás por gusto?»',
          cmd('Irme', () => this.choose(false), 'gold') + cmd('Quedarme', () => this.choose(true)),
        );
        break;
      case 'result':
        area = box(this.result[0], escapeText(this.result[1]), cmd('Volver al inicio', exit, 'gold'));
        break;
      case 'play':
        area = this.playArea();
    }
    this.layer.dataset.panel = this.panel;
    const focus =
      this.layer.contains(document.activeElement) && document.activeElement?.matches(':focus-visible')
        ? document.activeElement.getAttribute('aria-label')
        : null;
    const strip = this.layer.querySelector('.pan');
    if (strip) this.pan = strip.scrollLeft;
    // La chimenea y el cartel sobreviven a una actualización del anotador.
    if (!this.layer.firstElementChild)
      this.layer.innerHTML = '<div class="atmosphere"><i></i><i></i><i></i></div><div class="hud"></div>';
    this.layer.querySelector('.hud')!.innerHTML = header + area;
    if (entering) fadeIn(this.layer);
    animateHud?.();
    const room = this.layer.querySelector('.pan');
    if (room) room.scrollLeft = this.pan;
    if (focus)
      Array.from(this.layer.querySelectorAll('button'))
        .find((b) => b.ariaLabel === focus)
        ?.focus({ preventScroll: true });
  }

  private playArea() {
    const n = this.night,
      cmd = this.cmd.bind(this);
    const view = this.match.hand.getView(),
      legal = this.match.hand.legalActions(0);
    const cards = view.remainingCards[0]
      .map((card) => {
        const a = legal.find((x) => x.type === 'playCard' && sameCard(x.card, card));
        return cmd(
          cardLabel(card),
          () => {
            if (a) this.applyAction(a);
          },
          'card',
          !a || this.done || this.inspected,
          face(card, this.who),
        );
      })
      .join('');
    const specs = this.buttonSpecs();
    const main = ['Quiero', 'Truco', 'Siguiente mano', 'Ver desenlace'];
    const calls = (envido: boolean) =>
      specs
        .filter((b) => !!b.envido === envido)
        .map((b) => {
          const reply = !!view.pendingCall && !envido && b.label !== 'Al mazo';
          const cls = main.includes(b.label) ? 'primary' : reply ? 'reply' : '';
          return cmd(b.label, b.onTap, cls, this.inspected);
        })
        .join('');
    const skills = this.done
      ? ''
      : cmd(
          'Chamuyar',
          () => {
            this.chamuyo = true;
            this.ai = new BasicAi({ bluffChance: this.who === 'R' ? 0.36 : 0.03 });
            this.memo = '«Tengo el ancho.» ' + (this.who === 'R' ? 'Malena se ríe.' : 'Te mira en silencio.');
            this.act({ R: 'RA6', M: 'MC9', D: 'DA5' }[this.who], 880);
            this.render();
          },
          'half',
          this.chamuyo || view.actor !== 0 || (this.inspected && !!this.gesture),
        ) +
        cmd(
          'Acusar',
          () => {
            if (this.accused || this.done || this.rage) return;
            const proof = this.evidence;
            this.accused = true;
            this.inspected = false;
            n.accuse(proof);
            this.memo = proof ? '¡La carta se movió! +10 de alma.' : 'Sin pruebas. −10 de alma.';
            this.book.write(this.name + ' · ' + this.memo);
            this.act(
              proof ? anger[this.who] : { R: 'RC6', M: 'MA8', D: 'DC9' }[this.who],
              proof ? 2100 : 800,
              false,
              proof,
            );
            if (n.soul === 0) this.exhaust();
            this.render();
            this.scheduleAi();
          },
          'half',
          this.accused,
        ) +
        cmd(
          'Mirar fijo · −3',
          () => {
            if (this.evidence) return;
            n.changeSoul(-3);
            this.seen = true;
            this.act(this.tell.pose, 1850);
            this.memo = this.tell.remark;
            if (n.soul === 0) this.exhaust();
            this.render();
          },
          '',
          this.seen || view.actor !== 0 || (this.inspected && !!this.gesture),
          icons.eye + 'Mirar fijo <span class="cost">♥ −3</span>',
        );
    const headline = this.inspected
      ? 'Observá las manos'
      : this.done
        ? n.pause
          ? 'Descanso disponible'
          : 'Mano cerrada'
        : view.actor === 1
          ? this.name + ' piensa…'
          : view.pendingCall
            ? 'Respondé al canto'
            : 'Tu turno';
    const spoken =
      this.memo ||
      (this.peekText + ' ' + (this.match.handCount === 1 ? opening[this.who] : this.tell.remark)).trim();
    const marks = [0, 1, 2]
      .map((i) => {
        const result = view.trickResults[i];
        const title =
          result === 0 ? 'Vos' : result === 1 ? this.name : result === 'parda' ? 'Parda' : 'Pendiente';
        return `<i aria-label="Baza ${i + 1} · ${title}" data-result="${result ?? ''}">${result === 'parda' ? '=' : result === 0 ? '✓' : result === 1 ? '×' : i + 1}</i>`;
      })
      .join('');
    const value = view.trucoPendingLevel ?? view.trucoLevel;
    return `<div class="round"><div>${marks}</div><span>${view.trucoPendingLevel ? 'A ' : 'Vale '}${value}</span></div><div class="dorsos" aria-label="${view.remainingCards[1].length} cartas rivales">${'<i></i>'.repeat(view.remainingCards[1].length)}</div>
      <div class="evidence"></div><div class="speech">${escapeText(spoken)}</div>
      ${this.renderTricks()}
      <div class="log" aria-live="polite"><b>${headline}${n.bet ? ' · Alma en juego' : ''}</b> · ${escapeText(this.messages.join(' · '))}</div>
      <div class="hand" data-n="${view.remainingCards[0].length}"><div class="rig left"></div><div class="rig right"></div>${cards}<div class="rig thumb left"></div><div class="rig thumb right"></div></div>
      <div class="calls left">${calls(true)}</div>
      <div class="calls right">${skills}${calls(false)}</div>`;
  }
}
