import { Conversation, chatText, phrase, type Profile, type Topic } from '../night/chat';
import '../night/chat.css';
import { Humor, humorText, type Special } from '../night/humor';
import { remember } from '../night/encounterMemory';
import { language, t, displayCard as cardLabel } from '../night/i18n';
import * as Phaser from 'phaser';
import { BasicAi, initialCards, type TrucoAi } from '../../ai/basicAi';
import {
  normalRules,
  calculateEnvido,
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
  handTell,
  claimReply,
  relics,
  type Sister,
  type Tell,
} from '../night/story';
import { farewell, type StoryBeat, type Route } from '../night/farewell';
import { panorama } from '../night/panorama';
import { Book } from '../night/book';
import { Replay } from '../night/replay';
import { Stage, overlay, cue, sound, anger, lowMotion, voiceContext } from '../night/stage';
import { idlePose, playPose } from '../night/rivalHand';
import { callLabel, fadeIn, shake, stamp } from '../night/effects';
import { escapeText, face } from '../night/cards';
import { captureCards, captureHud, dealCards } from '../night/cardMotion';
import { flight, landing } from '../night/choreography';
import { VoicePlayer } from '../night/voicePlayer';
import {
  accusation,
  banter,
  greeting,
  reaction as voiceReaction,
  recordings,
  voicesFor,
  type Beat,
  type Clip,
  type Recording,
} from '../night/voices';
import '../night/voices.css';
import { icons, scoreSheet, tableProps, topBar } from '../night/hud';

const human = 0,
  rival = 1;
type Panel =
  | 'play'
  | 'chat'
  | 'book'
  | 'help'
  | 'room'
  | 'end'
  | 'choice'
  | 'confession'
  | 'offer'
  | 'result'
  | 'soul'
  | 'quit'
  | 'voices'
  | 'menu'
  | 'wager';
const pausePanels: readonly Panel[] = ['menu', 'book', 'help', 'quit', 'voices'];
type Button = { label: string; onTap: () => void; disabled?: boolean; envido?: boolean };

export class TableScene extends Phaser.Scene {
  private match!: TrucoMatch;
  private ai!: TrucoAi;
  private layer!: HTMLElement;
  private stage!: Stage;
  private voices?: VoicePlayer;
  private beat?: Beat;
  private sample?: Recording;
  private speech = '';
  private voiceDelay?: Phaser.Time.TimerEvent;
  private night!: Night;
  private replay!: Replay;
  private book = new Book();
  private messages: string[] = [];
  private panel: Panel = 'play';
  private fadedPanel?: Panel;
  private previous: Panel = 'play';
  private aiThinking = false;
  private buttons: Button[] = [];
  private tell!: Tell;
  private seen = false;
  private evidence = false;
  private inspected = false;
  private accused = false;
  private talk!: Conversation;
  private humor!: Humor;
  private claim?: ReturnType<typeof claimReply>;
  private tellShown = false;
  private offerOpening = false;
  private newContract = false;
  private door = false;
  private reply = '';
  private aside = '';
  private waited = false;
  private retruco = false;
  private chamuyo = false;
  private peekText = '';
  private memo = '';
  private lastPose = '';
  private gesture?: Phaser.Time.TimerEvent;
  private goodbye: StoryBeat[] = [];
  private page = 0;
  private answered = false;
  private checkpoint = { seal: 1, step: 0, caught: 0, used: false };
  private clock = '00:00';
  private lastPlayed = '';
  private pan = 0;
  private detachRoom?: () => void;
  private roomText = '';
  private selectedRelic = -1;
  private rage = false;
  private heard = false;
  private atClock = false;
  private knocks: 0 | 1 | 2 | null = null;
  constructor() {
    super('table');
  }

  init(data: { rules?: MatchRules; rival?: Sister; heard?: boolean; profile?: Profile }): void {
    this.heard = data.heard === true;
    this.answered = false;
    this.goodbye = [];
    this.page = 0;
    this.atClock = false;
    this.knocks = null;
    const rules = data.rules?.targetScore === 15 ? data.rules : normalRules;
    this.night = new Night(data.rival === 'M' ? 'M' : 'R', rules.targetScore);
    this.talk = new Conversation(this.night.sister, data.profile);
    delete data.profile;
    this.panel = 'play';
    this.pan = 0;
    this.clock = '00:00';
    this.newMatch(rules);
  }

  private newMatch(rules: MatchRules) {
    this.humor = new Humor(this.who, this.who === 'D' && this.humor.summoned);
    this.claim = undefined;
    this.replay = new Replay(rules);
    this.match = this.replay.create();
    this.night.checkpoint = 0;
    this.pan = 0;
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
    this.talk.resetHand();
    this.tellShown = this.door = this.newContract = false;
    this.waited = this.retruco = false;
    this.reply = this.aside = '';
    this.clearPose();
    this.aiThinking = this.seen = this.accused = this.chamuyo = this.inspected = false;
    this.peekText = this.memo = this.lastPlayed = '';
    const [us, them] = this.match.score;
    this.ai = new BasicAi({
      bluffChance: { R: 0.2, M: 0.105, D: 0.235 }[this.who] + (us - them >= 5 ? 0.09 : 0),
    });
    this.tell = handTell(
      this.who,
      initialCards(this.match.hand.getView(), rival),
      this.night.seals,
      us - them,
      Math.random(),
      this.match.handCount,
    );
    this.messages = [this.match.hand.mano === human ? t('first') : t('theyLead', this.name)];
    if (this.night.peek) {
      this.peekText = t('peek', cardLabel(this.match.hand.getView().remainingCards[1][0]));
      this.night.peek = false;
    }
  }

  create(): void {
    this.fadedPanel = undefined;
    this.layer = overlay(this);
    this.stage = new Stage(this, this.layer);
    this.setupVoices();
    this.layer.onclick = (e) => {
      const b = (e.target as Element).closest<HTMLButtonElement>('button[data-i]');
      if (!b || b.disabled || !this.layer.contains(b)) return;
      if (this.layer.querySelector('.curtain')) return;
      const cmd = this.buttons[Number(b.dataset.i)];
      if (cmd && !cmd.disabled) {
        if (this.panel === 'play') this.stopVoice();
        if (cmd.label !== t('mute') && !(this.panel === 'room' && this.knocks !== null)) cue();
        cmd.onTap();
      }
    };
    this.beginHand();
    this.layer.inert = true;
    this.time.delayedCall(lowMotion() ? 1 : 660, () => {
      this.layer.inert = false;
      remember();
    });
    let away: number | undefined;
    const visibility = () => {
      if (document.hidden) {
        this.stopVoice();
        away = this.panel === 'play' && this.who !== 'D' ? Date.now() : undefined;
        return;
      }
      if (away !== undefined && Date.now() - away >= 3500 && !this.done) {
        this.talk.returned();
        if (this.panel === 'play' && !this.gesture && this.match.hand.actor === human) this.render();
      }
      away = undefined;
    };
    const dismiss = (event: KeyboardEvent) => {
      if (event.repeat && this.panel === 'result' && (event.key === 'Enter' || event.key === ' ')) {
        event.preventDefault();
        return;
      }
      if (event.key !== 'Escape' || event.repeat) return;
      if (this.panel === 'voices') this.open('menu');
      else if (this.panel === 'chat') this.open('play');
      else if (this.panel === 'room') this.leaveRoom();
      else if (pausePanels.includes(this.panel)) this.open(this.previous);
    };
    document.addEventListener('visibilitychange', visibility);
    document.addEventListener('keydown', dismiss);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      document.removeEventListener('visibilitychange', visibility);
      document.removeEventListener('keydown', dismiss);
      this.detachRoom?.();
      this.detachRoom = undefined;
      this.roomText = '';
      this.voiceDelay?.remove(false);
      this.voiceDelay = undefined;
      this.voices?.dispose();
      this.voices = this.sample = this.beat = undefined;
      this.goodbye = [];
      this.clearPose();
      this.humor = new Humor(this.night.sister);
      this.claim = undefined;
      this.talk = new Conversation(this.night.sister);
      this.reply = this.aside = '';
      this.buttons = [];
      this.layer.replaceChildren();
    });
  }

  private setupVoices() {
    const takes = voicesFor(this.who, language());
    const context = voiceContext();
    if (!takes.length || !context || this.voices) return;
    this.voices = new VoicePlayer(context, (beat) => {
      this.beat = beat;
      if (!beat) this.sample = undefined;
      this.drawStage();
      if (this.panel === 'voices') {
        this.previewStatus(beat ? beat[1] : 'Elegí una escena para escucharla.');
      } else if (this.panel === 'play') {
        const bubble = this.layer.querySelector('.speech');
        if (bubble) bubble.textContent = beat?.[1] || this.speech;
      }
    });
    this.voices.preload(takes);
  }

  private stopVoice() {
    this.voiceDelay?.remove(false);
    this.voiceDelay = undefined;
    this.voices?.stop();
    this.sample = undefined;
    if (this.panel === 'voices') this.previewStatus('Elegí una escena para escucharla.');
  }

  private speak(clip?: Clip, delay = 0) {
    if (!clip || !this.voices || !sound() || this.who === 'D') return;
    const play = () => {
      this.voiceDelay = undefined;
      if (this.panel !== 'play' || document.hidden || this.inspected || this.evidence || !sound()) return;
      void this.voices?.play(clip);
    };
    if (delay) this.voiceDelay = this.time.delayedCall(delay, play);
    else play();
  }

  private previewStatus(message: string) {
    const status = this.layer.querySelector('.voiceSamples output');
    if (status) status.textContent = message;
    const who = this.who;
    if (who === 'D') return;
    this.layer.querySelectorAll('.voiceSamples .take').forEach((button, i) => {
      const active = this.sample === recordings[who][i];
      button.setAttribute('aria-pressed', String(active));
    });
  }

  private async preview(take: Recording) {
    const same = this.sample === take;
    this.stopVoice();
    if (same) return;
    this.sample = take;
    this.previewStatus('Preparando la voz de ' + this.name + '…');
    const played = await this.voices?.play({ take }, true);
    if (played === false && this.panel === 'voices' && this.sample === take) {
      this.sample = undefined;
      this.previewStatus('No se pudo reproducir. Tocá la escena para reintentar.');
    }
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
      panel === 'help' || panel === 'confession'
        ? 'AC1'
        : panel === 'offer'
          ? 'DD4'
          : panel === 'result'
            ? this.goodbye[this.page].pose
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
    // La coreografía del reparto, las pruebas y la furia conservan prioridad.
    const performing =
      panel === 'voices' || (panel === 'play' && !this.lastPose && !this.inspected && !this.rage);
    this.stage.setTailPace(this.beat?.[3] ?? 1);
    this.stage.show(
      this.beat && performing && !lowMotion() ? this.beat[2] : id,
      panel === 'room' || (panel === 'result' && !!this.goodbye[this.page].backdrop),
      this.seen && id === this.tell.pose,
    );
    this.layer.dataset.rival = this.who;
    this.layer.dataset.fury = this.rage && panel === 'play' ? this.who : '';
    this.layer.classList.toggle('proof', this.evidence && panel === 'play');
    this.layer.classList.toggle('reading', this.seen && id === this.tell.pose);
  }

  private beginHand() {
    this.stopVoice();
    this.panel = 'play';
    // Las pistas físicas siempre preceden al turno, nunca corren detrás de un diálogo.
    const trial =
      this.night.seals >= 2 &&
      (this.match.handCount % 3 === 0 || (!this.night.caught && this.night.checkpoint > 0));
    const real = trial && (this.match.handCount % 3 !== 1 || this.who === 'D');
    this.offerOpening = true;
    if (trial) {
      this.inspected = true;
      this.act(
        real ? { R: 'RC5', M: 'MB9', D: 'DB9' }[this.who] : { R: 'RC3', M: 'MB7', D: 'DB7' }[this.who],
        2200,
        real,
      );
    } else this.act(this.match.handCount === 1 ? this.who + 'B3' : this.tell.pose, 900);
    this.render();
    if (this.voices && this.match.handCount === 1 && this.who !== 'D') this.speak(greeting(this.who), 960);
    if (!lowMotion()) dealCards(this.layer, this.match.hand.mano);
    this.scheduleAi();
  }

  private applyAction(action: HandAction): void {
    if (this.panel !== 'play' || this.done || this.inspected || !this.match.hand.isLegal(action)) return;
    this.stopVoice();
    this.reply = this.aside = '';
    this.door = false;
    if (action.player === rival) this.waited = true;
    const animate = action.type === 'playCard' && !lowMotion() ? captureCards(this.layer) : undefined;
    const wasFalta = this.match.hand.getView().envidoChain.includes('faltaEnvido');
    const events = this.match.apply(action);
    if (
      events.some(
        (e) =>
          ((e.type === 'trucoAccepted' && e.level === 3) || (e.type === 'trucoCalled' && e.level === 4)) &&
          e.player === human,
      )
    )
      this.retruco = true;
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
        call === 'Falta envido' && n.seals === 7 ? t('lastBid') : call,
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
    const viewAfter = this.match.hand.getView();
    if (!this.done && !viewAfter.pendingCall && !this.peekText && !this.memo) {
      const tie = events.some((e) => e.type === 'trickResolved' && e.result === 'parda');
      const byOne =
        this.who === 'D' &&
        envido?.winner === human &&
        envido.envidoPoints &&
        envido.envidoPoints[0] - envido.envidoPoints[1] === 1;
      if (tie || byOne) this.joke(this.humor.auto(tie ? 'A2' : 'D3', this.match.handCount));
    }
    if (envido?.accepted && wasFalta && n.seals === 7 && envido.winner === 1)
      n.changeSoul(-(n.goal - this.match.score[0]));
    const p = progress(this.match.score, n.goal, this.who === 'D');
    if (this.clock < p.time) this.clock = p.time;
    if (this.done) {
      const wonBy = this.match.winner ?? final!.winner;
      n.closeHand(this.match.score, this.match.winner, wonBy);
      if (this.who !== 'D') {
        const view = this.match.hand.getView();
        const exposed = view.tricks.flatMap((pair) => (pair[human] ? [pair[human].value] : []));
        this.talk.close(wonBy === human, view.trucoLevel, exposed, this.retruco);
      }
      const revealed = initialCards(viewAfter, rival);
      const cards = revealed.map(cardLabel).join(', ');
      this.claim = this.tellShown ? claimReply(this.who, this.tell, revealed) : undefined;
      if (this.match.winner === null)
        this.humor.close({
          fold: action.type === 'mazo' && action.player === human,
          lostOne: final?.points === 1 && wonBy === rival,
          lost: wonBy === rival,
          lastFour:
            wonBy === human &&
            viewAfter.trickResults.length === 3 &&
            viewAfter.tricks[2]?.[human]?.value === 4,
        });
      this.memo = this.tell.evidence + ' · ' + cards;
      const claim = !this.tellShown
        ? ''
        : this.tell.remark + ' · ' + (this.tell.honest ? t('true') : t('lie')) + ' · ';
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
    if (
      this.voices &&
      this.panel === 'play' &&
      !this.aside &&
      (this.done || (!this.peekText && !this.seen))
    ) {
      const trick = events.find((e) => e.type === 'trickResolved');
      const played = trick ? viewAfter.tricks[trick.trickIndex][human] : null;
      const clip = voiceReaction(this.who, events, played, this.match.handCount);
      const delay =
        action.type === 'playCard' && !lowMotion() ? (action.player === rival ? landing : flight) : 0;
      this.speak(clip, delay);
    }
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

  private explore() {
    if (this.match.winner !== null || this.inspected) return;
    this.clearPose();
    this.roomText = t('clues');
    this.selectedRelic = -1;
    this.atClock = false;
    this.knocks = null;
    this.open('room');
  }

  private leaveRoom() {
    if (this.knocks !== null) {
      this.knocks = null;
      this.render();
      return;
    }
    this.humor.returned(this.newContract, this.talk.cup === 'near');
    this.newContract = false;
    this.atClock = false;
    this.open('play');
  }

  private nextHand(): void {
    this.atClock = false;
    this.knocks = null;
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
            ? t('win')
            : t('lose', this.name)
          : event.type === 'trickResolved'
            ? event.result === 'parda'
              ? t('tie')
              : event.result === 0
                ? t('wonTrick')
                : t('lostTrick', this.name)
            : event.type === 'cardPlayed'
              ? event.player === 0
                ? t('played', cardLabel(event.card))
                : t('theyPlayed', this.name, cardLabel(event.card))
              : eventText(event);
      if (text)
        this.messages.push(
          text
            .replaceAll('Malena', this.name)
            .replace('Falta envido', this.night.seals === 7 ? t('lastBid') : 'Falta envido'),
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
    if (panel === 'book' && this.claim) {
      this.humor.readClaim(this.claim);
      this.claim = undefined;
    }
    if (panel === 'book' && this.panel === 'play' && !this.done && this.who !== 'D') this.talk.notebook();
    // La libreta y los submenús comparten el origen de la pausa.
    if (!pausePanels.includes(this.panel)) this.previous = this.panel;
    this.open(this.panel === panel ? this.previous : panel);
  }
  private exhaust() {
    this.clearPose();
    this.night.attempts--;
    if (this.night.attempts <= 0) this.finish([t('doom'), t('doomed')], 'AE1');
    else this.panel = 'soul';
  }
  private revive() {
    const n = this.night;
    n.soul = 100;
    n.pause = n.bet = n.peek = false;
    this.humor.discard();
    this.claim = undefined;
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
    const route = this.night.attempts <= 0 ? 'doom' : this.match.winner === 0 ? 'dawn' : 'shadow';
    this.closeStory(route, ending, id);
  }
  private choose(stay: boolean) {
    const id = this.who === 'R' ? (stay ? 'RF6' : 'RF5') : stay ? 'MD5' : 'MD6';
    this.closeStory(this.night.outcome(stay), this.night.ending(stay), id);
  }
  private closeStory(route: Route, ending: [string, string], id: string) {
    if (this.panel === 'result') return;
    if (route !== 'debt') {
      if (this.night.attempts > 0) this.clock = '06:00';
      this.book.write(ending.join(' · '));
    }
    this.page = 0;
    this.goodbye = farewell(route, this.night.sister, this.answered, ending, id);
    this.open('result');
  }
  private turnPage(next: () => void) {
    const root = this.layer;
    if (lowMotion()) return next();
    const curtain = document.createElement('div');
    curtain.className = 'curtain';
    root.append(curtain);
    const close = curtain.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 230, easing: 'ease-in' });
    close.onfinish = () => {
      if (!curtain.isConnected) return;
      next();
      const open = curtain.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, easing: 'ease-out' });
      open.onfinish = open.oncancel = () => curtain.remove();
    };
    close.oncancel = () => curtain.remove();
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
          label: t('ending'),
          onTap: () => {
            this.clearPose();
            this.open('end');
          },
        },
      ];
    if (this.done)
      return [
        { label: t('explore'), onTap: () => this.explore() },
        { label: t('next'), onTap: () => this.nextHand() },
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
          label: this.night.seals === 7 && label === 'Falta envido' ? t('lastBid') : label,
          onTap: () => this.applyAction(a),
          envido: a.type === 'envido',
        };
      });
  }

  private render(): void {
    this.detachRoom?.();
    this.detachRoom = undefined;
    const entering = this.panel !== this.fadedPanel;
    const animateHud = !entering && !lowMotion() ? captureHud(this.layer) : undefined;
    if (entering) this.stopVoice();
    if (entering) this.layer.querySelector('.stamp')?.remove();
    this.fadedPanel = this.panel;
    this.buttons = [];
    this.drawStage();
    const n = this.night;
    const cmd = this.cmd.bind(this);
    const back = () => {
      if (
        this.panel === 'help' &&
        this.previous === 'play' &&
        !this.done &&
        !this.inspected &&
        !this.rage &&
        !this.memo &&
        !this.peekText &&
        !this.reply &&
        !this.aside &&
        !this.match.hand.getView().pendingCall
      ) {
        this.joke(this.humor.help(this.match.handCount));
      }
      this.open(this.previous);
    };
    const exit = () => this.scene.start('menu');
    const box = (title: string, content: string, buttons: string, cls = '') =>
      `<section class="panel ${cls}"><h2>${escapeText(title)}</h2><div class="copy">${content}</div><div class="row">${buttons}</div></section>`;
    const corner =
      this.panel === 'chat' || this.panel === 'voices'
        ? ''
        : cmd(t('book'), () => this.popup('book'), '', this.inspected || this.rage, icons.book) +
          cmd(t('menu'), () => this.popup('menu'), '', this.inspected || this.rage, icons.gear);
    let header = topBar({
      soul: n.soul,
      attempts: n.attempts,
      clock: this.clock,
      seals: n.seals,
      buttons: corner,
    });
    if (this.panel !== 'room' && this.panel !== 'result')
      header +=
        tableProps() + scoreSheet(this.match.score, this.name, n.goal, this.match.handCount, this.talk.alias);
    let area = '';
    switch (this.panel) {
      case 'chat': {
        const view = this.match.hand.getView();
        const options: readonly Topic[] =
          this.who === 'D'
            ? ['ace']
            : this.talk.choices({
                cards: view.remainingCards[human].length,
                envido: this.match.hand.legalActions(human).some((a) => a.type === 'envido'),
                tie: view.trickResults.includes('parda'),
                seal: n.seals,
                smile: this.rivalCards === 3 || view.trickResults.includes(rival),
                glance: this.seen,
                waited: this.waited,
              });
        // Respetar las continuaciones ya prometidas aunque coincidan dos escenas.
        const keep = options.filter((id) =>
          ['insist', 'home', 'space', 'stay', 'own', 'sorry', 'boast', 'alfredo'].includes(id),
        ).length;
        area = box(
          chatText().say,
          '',
          this.humor.choices.map((id) => cmd(humorText()[id], () => this.special(id), 'topic')).join('') +
            options
              .slice(0, Math.max(keep, 3 - this.humor.choices.length))
              .map((id) => cmd(phrase(id), () => this.say(this.who === 'D' ? undefined : id), 'topic'))
              .join('') +
            cmd(chatText().cancel, () => this.open('play'), 'cancel'),
          'chatOptions',
        );
        break;
      }
      case 'help':
        area = box(
          'Don Alfredo',
          [
            t('h1'),
            t('h2', calculateEnvido(initialCards(this.match.hand.getView(), 0))) + ' ' + t('envidoRule'),
            t('h3') + ' ' + humorText().rule,
            t('h4'),
            t('h5'),
            t('h6'),
          ]
            .map((line) => '<p>' + escapeText(line) + '</p>')
            .join(''),
          cmd(t('back'), back, 'gold'),
          'long',
        );
        break;
      case 'book':
        area = box(
          t('notes'),
          (this.book.temporary ? t('temporary') : t('local')) +
            (this.book.notes.length
              ? this.book.notes.map((s) => '<p>' + escapeText(n.visibleNote(s)) + '</p>').join('')
              : '<p>' + t('empty') + '</p>'),
          cmd(
            t('erase'),
            () => {
              if (window.confirm(t('confirm'))) {
                this.book.clear();
                this.render();
              }
            },
            '',
            !this.book.notes.length,
          ) + cmd(t('back'), back, 'gold'),
          'long',
        );
        break;
      case 'quit':
        area = box(t('askQuit'), t('warning'), cmd(t('exit'), exit) + cmd(t('resume'), back, 'gold'));
        break;
      case 'voices': {
        if (this.who === 'D') break;
        const clips = recordings[this.who];
        area = box(
          'Voz de ' + this.name,
          '<output aria-live="polite">Elegí una escena para escucharla.</output>',
          clips
            .map((take) =>
              cmd(
                take.title,
                () => void this.preview(take),
                'take',
                false,
                '<span aria-hidden="true"></span>' + escapeText(take.title),
              ),
            )
            .join('') + cmd(t('back'), () => this.open('menu'), 'gold'),
          'voiceSamples',
        );
        break;
      }
      case 'menu':
        area = box(
          t('table'),
          t('paused'),
          (this.previous === 'play' && this.match.winner === null
            ? cmd(t('tour'), () => this.explore())
            : '') +
            cmd(t('how'), () => this.open('help')) +
            cmd(sound() ? t('mute') : t('sound'), () => {
              sound(!sound());
              this.setupVoices();
              this.render();
            }) +
            (this.voices && sound() && this.who !== 'D'
              ? cmd('Voz de ' + this.name, () => this.open('voices'))
              : '') +
            cmd(t('exit'), () => this.open('quit')) +
            cmd(t('back'), back, 'gold'),
        );
        break;
      case 'wager':
        area = box(
          t('bet'),
          t('risk'),
          cmd(t('pass'), () => this.open('play')) +
            cmd(
              t('wager'),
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
          t('dark'),
          t('lives', n.attempts) + ' · ' + t('restore'),
          cmd(t('revive'), () => this.revive(), 'gold'),
        );
        break;
      case 'room':
        if (this.knocks !== null) {
          const count = this.knocks;
          const text = t(count === 0 ? 'memory' : count === 1 ? 'firstTap' : 'answer');
          const leaveMemory = () => this.leaveRoom();
          area =
            `<div class="recollection" data-knocks="${count}" aria-hidden="true"><i></i></div>` +
            box(
              t('you'),
              `<p aria-live="polite">«${escapeText(text)}»</p>`,
              (count < 2
                ? cmd(
                    t(count === 0 ? 'knock' : 'againTap'),
                    () => {
                      this.knocks = count === 0 ? 1 : 2;
                      if (this.knocks === 2) {
                        this.heard = false;
                        this.answered = true;
                      }
                      this.render();
                    },
                    'gold',
                  )
                : '') + cmd(t('back'), leaveMemory, count === 2 ? 'gold' : ''),
              'explore recall',
            );
          break;
        }
        area =
          `<div class="roomFrame"><div class="pan" role="region" aria-label="${escapeText(t('move'))}" tabindex="0"><div class="room">` +
          relics
            .map((r, i) =>
              cmd(
                (n.clues.has(i) ? '✓ ' : '✦ ') + r.title,
                () => {
                  if (i === 3 && !n.clues.has(i)) this.newContract = true;
                  if (!n.clues.has(i)) this.book.write(r.text);
                  n.clues.add(i);
                  if (i === 3 && this.who !== 'D') this.talk.readContract();
                  if (i === 1 || i === 2) n.discover(i === 1 ? 'R' : 'M');
                  this.atClock = i === 0;
                  this.selectedRelic = i;
                  this.roomText = r.text;
                  this.render();
                },
                'spot' + (this.selectedRelic === i ? ' selected' : ''),
                false,
                `<span>${n.clues.has(i) ? '✓' : '✦'} ${escapeText(r.title)}</span>`,
                'left:' + r.x + '%;top:' + r.y + '%',
              ),
            )
            .join('') +
          `</div></div>
          <button class="panButton panPrev" aria-label="${escapeText(t('panLeft'))}">‹</button>
          <button class="panButton panNext" aria-label="${escapeText(t('panRight'))}">›</button></div>` +
          box(
            this.selectedRelic >= 0 ? relics[this.selectedRelic].title : t('room'),
            `<span role="status">${escapeText(this.roomText)}</span>`,
            (this.heard && this.atClock
              ? cmd(
                  t('restHand'),
                  () => {
                    this.knocks = 0;
                    this.render();
                  },
                  'gold',
                )
              : '') +
              (n.pause ? cmd(
                n.peek ? t('pact') : t('see'),
                () => {
                  if (!n.pause || n.peek || n.soul <= 10) return;
                  n.changeSoul(-10);
                  n.peek = true;
                  this.selectedRelic = -1;
                  this.atClock = false;
                  this.roomText = t('nextPeek');
                  this.render();
                },
                '',
                n.peek || n.soul <= 10,
              ) : '') +
              cmd(t('return'), () => this.leaveRoom(), 'gold'),
            'explore',
          );
        break;
      case 'end':
        if (this.who === 'D') {
          const freed = this.match.winner === 0;
          area = box(
            freed ? t('broken') : t('house'),
            freed ? t('free') : t('kept'),
            cmd(
              t('continue'),
              () =>
                this.turnPage(() =>
                  this.finish(
                    freed ? [t('dawn'), t('round')] : [t('shadow'), t('alone')],
                    freed ? 'AE6' : 'AD6',
                  ),
                ),
              'gold',
            ),
          );
        } else if (this.match.winner === 0) {
          const unlocked = canRescue(n, this.match.winner);
          area = box(
            t('seventh'),
            unlocked ? t('witness') : t('waits', this.name),
            cmd(t('decide'), () => this.open('choice'), 'gold') +
              (unlocked ? cmd(t('ask'), () => this.open('confession')) : ''),
          );
        } else {
          area = box(
            t('debt'),
            t('again', n.soul),
            cmd(t('leave'), () =>
              this.turnPage(() => this.closeStory('debt', [t('debt'), t('leaveEnd')], 'AC4')),
            ) +
              cmd(
                t('rematch'),
                () => {
                  this.talk.rematch();
                  this.newMatch(this.match.rules);
                  this.humor.rematch(!!this.talk.alias);
                  this.beginHand();
                },
                'gold',
              ),
          );
        }
        break;
      case 'confession':
        area = box(
          names.A,
          t('confess'),
          cmd(
            t('rescueAsk'),
            () => {
              n.discover('D');
              this.open('offer');
            },
            'gold',
          ),
        );
        break;
      case 'offer':
        area = box(
          t('clause'),
          t('offer'),
          cmd(t('decline'), () => this.open('choice')) + cmd(t('challenge'), () => this.rescue(), 'gold'),
        );
        break;
      case 'choice':
        area = box(
          t('before'),
          this.who === 'M' ? t('choiceM') : t('choiceR'),
          cmd(t('go'), () => this.turnPage(() => this.choose(false)), 'gold') +
            cmd(t('stay'), () => this.turnPage(() => this.choose(true))),
        );
        break;
      case 'result': {
        header = '';
        const beat = this.goodbye[this.page];
        const last = this.page === this.goodbye.length - 1;
        const advance = () => {
          if (last) return exit();
          this.turnPage(() => {
            this.page++;
            this.render();
          });
        };
        area = `<section class="farewell ${last ? 'last' : ''}" data-view="${beat.backdrop ?? 'table'}">
          <div class="verse" aria-live="polite">
          ${beat.title ? `<h2>${escapeText(beat.title)}</h2>` : ''}
          <p>${escapeText(beat.text)}</p>
          ${cmd(t(last ? 'home' : 'continueLine'), advance, 'gold')}</div></section>`;
        break;
      }
      case 'play':
        area = this.playArea();
    }
    this.layer.dataset.panel = this.panel;
    this.layer.dataset.door =
      this.door && this.panel === 'play' && !this.inspected && !this.rage ? 'yes' : '';
    const focus =
      this.layer.contains(document.activeElement) && document.activeElement?.matches(':focus-visible')
        ? document.activeElement.getAttribute('aria-label')
        : null;
    // La chimenea y el cartel sobreviven a una actualización del anotador.
    this.layer.dataset.bond = this.who === 'D' ? '' : this.talk.light;
    const cup = this.who === 'D' ? '' : this.talk.cup;
    const move = this.panel === 'play' && cup && this.layer.dataset.mate !== cup;
    this.layer.dataset.mate = cup;
    this.layer.style.setProperty('--depth', String((n.seals - 1) / 6));
    if (!this.layer.firstElementChild) {
      const sparks = Array.from(
        { length: 16 },
        (_, i) =>
          `<i style="--x:${((i * 17) % 31) + 2}%;--y:${(i * 11) % 29}%;--delay:-${i * 1.7}s;--speed:${5 + (i % 5)}s"></i>`,
      ).join('');
      this.layer.innerHTML =
        '<div class="atmosphere"><i></i><i></i><i></i></div><div class="magic" aria-hidden="true">' +
        sparks +
        '</div><div class="hud"></div>';
    }
    this.layer.querySelector('.hud')!.innerHTML = header + area;
    if (move && !lowMotion()) {
      this.layer
        .querySelector('.mate')
        ?.animate(
          [{ transform: cup === 'far' ? 'translateY(28%)' : 'translateY(-23%)' }, { transform: 'none' }],
          { duration: 260, easing: 'ease-out' },
        );
    }
    if (this.panel === 'result') {
      const advance = this.layer.querySelector<HTMLButtonElement>('.farewell button')!;
      advance.disabled = true;
      this.time.delayedCall(lowMotion() ? 150 : 300, () => {
        if (!advance.isConnected) return;
        advance.disabled = false;
        advance.focus({ preventScroll: true });
      });
    }
    if (entering) fadeIn(this.layer);
    if (entering && this.panel === 'voices') {
      this.previewStatus('Elegí una escena para escucharla.');
      this.layer.querySelector<HTMLElement>('.take')?.focus({ preventScroll: true });
    }
    if (entering && this.panel === 'chat')
      this.layer.querySelector<HTMLElement>('.topic')?.focus({ preventScroll: true });
    animateHud?.();
    if (this.panel === 'room' && this.knocks === null) {
      this.detachRoom = panorama(this.layer, this.pan, (pos) => (this.pan = pos), () => {
        if (this.roomText !== t('clues')) return;
        const line = this.humor.explore(this.match.handCount);
        if (!line) return;
        this.roomText = names.A + ' · ' + line;
        this.layer.querySelector('.explore [role="status"]')!.textContent = this.roomText;
      });
      if (entering) this.layer.querySelector<HTMLElement>('.pan')!.focus({ preventScroll: true });
    }
    // La marca de la primera lectura cambia la etiqueta accesible, pero mantiene el foco.
    if (focus && this.panel === 'room' && this.knocks === null && this.selectedRelic >= 0 && /^[✦✓] /.test(focus))
      this.layer.querySelector<HTMLButtonElement>('.spot.selected')?.focus({ preventScroll: true });
    else if (focus)
      Array.from(this.layer.querySelectorAll('button'))
        .find((b) => b.ariaLabel === focus)
        ?.focus({ preventScroll: true });
  }

  private joke(text: string) {
    if (!text) return;
    const hand = this.match.hand,
      copy = humorText();
    const alfredo = [copy.A2, copy.A3, copy.A5, copy.A6, copy.bus] as readonly string[];
    const line = alfredo.includes(text) ? names.A + ' · ' + text : text;
    this.aside = line;
    if (text === copy.D6)
      this.time.delayedCall(2400, () => {
        if (this.match.hand !== hand || this.aside !== line || this.panel !== 'play') return;
        this.joke(names.A + ' · ' + copy.coat);
        this.render();
      });
    this.time.delayedCall(4800, () => {
      if (this.match.hand !== hand || this.aside !== line) return;
      this.aside = '';
      if (this.panel === 'play') this.render();
    });
  }

  private special(id: Special) {
    if (
      this.panel !== 'chat' ||
      this.chamuyo ||
      this.inspected ||
      this.rage ||
      this.done ||
      this.match.hand.actor !== human ||
      this.match.hand.getView().pendingCall
    )
      return;
    const reply = this.humor.special(id);
    if (!reply) return;
    this.reply = reply;
    this.aside = '';
    this.chamuyo = true;
    this.door = id === 'call';
    this.act({ R: 'RA6', M: 'MA6', D: 'DA5' }[this.who], 880);
    this.open('play');
  }

  private say(id?: Topic) {
    if (this.chamuyo || this.inspected || this.rage || this.done || this.match.hand.actor !== human) return;
    const base = id ? this.talk.say(id) : t('bluffD');
    const reply = base && this.humor.reply(id ?? 'ace', base);
    if (!reply) return;
    if (id === 'alfredo') {
      // El crupier escucha al jugador. La respuesta pertenece a la rival.
      const prompt = phrase(id);
      this.reply = prompt;
      this.time.delayedCall(920, () => {
        if (this.reply !== prompt) return;
        this.reply = reply;
        if (this.panel === 'play') this.render();
      });
    } else this.reply = reply;
    this.aside = '';
    this.chamuyo = true;
    this.ai = new BasicAi({ bluffChance: this.who === 'R' ? 0.36 : 0.03 });
    const soft = id === 'mate' || id === 'space' || id === 'sorry' || id === 'stay';
    this.act(
      id === 'alfredo' ? 'AB3' : { R: soft ? 'RA9' : 'RA6', M: soft ? 'MA7' : 'MC9', D: 'DA5' }[this.who],
      880,
    );
    this.open('play');
    if (id && this.voices) this.speak(banter(this.who, id));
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
    const main = [t('accept'), 'Truco', t('next'), t('ending')];
    const calls = (envido: boolean) =>
      specs
        .filter((b) => !!b.envido === envido)
        .map((b) => {
          const reply = !!view.pendingCall && !envido && b.label !== t('fold');
          const cls = main.includes(b.label) ? 'primary' : reply ? 'reply' : '';
          return cmd(b.label, b.onTap, cls, this.inspected);
        })
        .join('');
    const skills = this.done
      ? ''
      : cmd(
          t('bluff'),
          () => {
            if (this.who === 'D' && !this.humor.choices.length) this.say();
            else this.open('chat');
          },
          'half',
          this.chamuyo || view.actor !== human || this.inspected || this.rage || !!view.pendingCall,
        ) +
        cmd(
          t('accuse'),
          () => {
            if (this.accused || this.done || this.rage) return;
            const proof = this.evidence;
            this.accused = true;
            this.inspected = false;
            this.reply = this.aside = '';
            n.accuse(proof);
            if (!proof && this.who !== 'D') this.talk.accuseWrongly();
            this.door = false;
            this.memo = proof ? t('caught') : t('miss');
            this.book.write(this.name + ' · ' + this.memo);
            if (proof && !this.match.hand.getView().pendingCall) {
              const hand = this.match.hand;
              this.time.delayedCall(2150, () => {
                if (
                  hand !== this.match.hand ||
                  this.done ||
                  this.panel !== 'play' ||
                  this.memo !== t('caught') ||
                  this.inspected ||
                  this.rage ||
                  this.reply ||
                  this.match.hand.getView().pendingCall
                )
                  return;
                const line = this.humor.auto(
                  ({ R: 'R5', M: 'M5', D: 'D4' } as const)[this.who],
                  this.match.handCount,
                );
                if (line) {
                  this.joke(line);
                  this.render();
                }
              });
            }
            this.act(
              proof ? anger[this.who] : { R: 'RC6', M: 'MA8', D: 'DC9' }[this.who],
              proof ? 2100 : 800,
              false,
              proof,
            );
            if (n.soul === 0) this.exhaust();
            this.render();
            this.speak(accusation(this.who, proof));
            this.scheduleAi();
          },
          'half',
          this.accused,
        ) +
        cmd(
          t('focus') + ' · −3',
          () => {
            if (this.evidence) return;
            n.changeSoul(-3);
            this.reply = this.aside = '';
            this.door = false;
            this.seen = true;
            this.act(this.tell.pose, 1850);
            this.memo = this.tell.remark;
            if (n.soul === 0) this.exhaust();
            this.render();
          },
          '',
          this.seen || view.actor !== 0 || (this.inspected && !!this.gesture),
          icons.eye + t('focus') + ' <span class="cost">♥ −3</span>',
        );
    const headline = this.inspected
      ? t('watch')
      : this.done
        ? n.pause
          ? t('rest')
          : t('over')
        : view.actor === 1
          ? t('thinking', this.name)
          : view.pendingCall
            ? t('respond')
            : t('turn');
    if (
      !this.done &&
      !this.inspected &&
      !this.rage &&
      !this.peekText &&
      !this.memo &&
      !this.aside &&
      !this.chamuyo &&
      this.who !== 'D' &&
      view.actor === human &&
      !view.pendingCall
    ) {
      const line = this.talk.takeAside();
      if (line) {
        this.aside = line;
        const hand = this.match.hand;
        this.time.delayedCall(4800, () => {
          if (this.match.hand !== hand || this.aside !== line) return;
          this.aside = '';
          if (this.panel === 'play') this.render();
        });
      }
    }
    if (this.offerOpening && (view.actor === human || this.inspected || !!view.pendingCall || this.done)) {
      this.offerOpening = false;
      const line = this.humor.opening(
        this.match.handCount,
        this.match.score[0] === n.goal - 1,
        this.inspected ||
          this.rage ||
          !!view.pendingCall ||
          !!this.peekText ||
          !!this.memo ||
          !!this.aside ||
          this.done,
      );
      this.joke(line);
    }
    const greeting = this.who === 'D' && this.humor.summoned ? humorText().called : opening[this.who];
    const primary = this.reply || this.aside || this.memo;
    const spoken =
      primary || (this.peekText + ' ' + (this.match.handCount === 1 ? greeting : this.tell.remark)).trim();
    this.speech = spoken;
    if (!this.done && (this.seen || (!primary && this.match.handCount !== 1))) this.tellShown = true;
    const marks = [0, 1, 2]
      .map((i) => {
        const result = view.trickResults[i];
        const title =
          result === 0 ? t('you') : result === 1 ? this.name : result === 'parda' ? t('tie') : t('pending');
        return `<i aria-label="${t('trick')} ${i + 1} · ${title}" data-result="${result ?? ''}">${result === 'parda' ? '=' : result === 0 ? '✓' : result === 1 ? '×' : i + 1}</i>`;
      })
      .join('');
    const value = view.trucoPendingLevel ?? view.trucoLevel;
    return `<div class="round"><div>${marks}</div><span>${t(view.trucoPendingLevel ? 'goal' : 'worth', value)}</span></div><div class="dorsos" aria-label="${t('backs', view.remainingCards[1].length)}">${'<i></i>'.repeat(view.remainingCards[1].length)}</div>
      <div class="evidence"></div><div class="speech" aria-live="polite">${escapeText(this.beat?.[1] || spoken)}</div>
      ${this.renderTricks()}
      <div class="log" aria-live="polite"><b>${headline}${n.bet ? ' · ' + t('atStake') : ''}</b> · ${escapeText(this.messages.join(' · '))}</div>
      <div class="hand" data-n="${view.remainingCards[0].length}"><div class="rig left"></div><div class="rig right"></div>${cards}<div class="rig thumb left"></div><div class="rig thumb right"></div></div>
      <div class="calls left">${calls(true)}</div>
      <div class="calls right">${skills}${calls(false)}</div>`;
  }
}
