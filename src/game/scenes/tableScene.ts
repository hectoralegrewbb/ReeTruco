import * as Phaser from 'phaser';
import { BasicAi, type TrucoAi } from '../../ai/basicAi';
import { normalRules, sameCard, TrucoMatch, type HandAction, type MatchEvent, type MatchRules } from '../../engine';
import { actionLabel, eventText } from '../labels';
import { cardRow, cardSize } from '../layout';
import { colors, fontFamily, textResolution } from '../theme';
import { buttonGridHeight, createButtonGrid, type ButtonSpec } from '../views/buttonView';
import { createCardView } from '../views/cardView';

const human = 0;
const rival = 1;
const aiDelayMs = 850;

/** Mesa en primera persona: vos abajo, Malena arriba, bazas en el centro. */
export class TableScene extends Phaser.Scene {
  private match!: TrucoMatch;
  private ai!: TrucoAi;
  private layer!: Phaser.GameObjects.Container;
  private messages: string[] = [];
  private aiThinking = false;

  constructor() {
    super('table');
  }

  init(data: { rules?: MatchRules }): void {
    this.match = new TrucoMatch({ rules: data.rules ?? normalRules });
    this.ai = new BasicAi();
    this.messages = ['Sos mano. Arrancá vos.'];
    this.aiThinking = false;
  }

  create(): void {
    this.layer = this.add.container();
    this.render();
    this.scale.on(Phaser.Scale.Events.RESIZE, this.render, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.scale.off(Phaser.Scale.Events.RESIZE, this.render, this));
  }

  private applyAction(action: HandAction): void {
    this.log(this.match.apply(action));
    this.render();
    this.scheduleAi();
  }

  private scheduleAi(): void {
    const hand = this.match.hand;
    if (this.match.winner !== null || hand.isFinished || hand.actor !== rival || this.aiThinking) return;
    this.aiThinking = true;
    this.time.delayedCall(aiDelayMs, () => {
      this.aiThinking = false;
      if (hand !== this.match.hand || hand.actor !== rival) return;
      this.applyAction(this.ai.decide(hand.getView(), hand.legalActions(rival), rival));
    });
  }

  private nextHand(): void {
    this.match.startNextHand();
    this.messages = [this.match.hand.mano === human ? 'Sos mano.' : 'Malena es mano.'];
    this.render();
    this.scheduleAi();
  }

  private log(events: MatchEvent[]): void {
    for (const event of events) {
      if (event.type === 'scoreChanged') continue;
      const text = event.type === 'matchFinished'
        ? (event.winner === human ? '¡Ganaste el partido! Tu alma sigue siendo tuya.' : 'Malena se quedó con tu alma...')
        : eventText(event);
      if (text) this.messages.push(text);
    }
    this.messages = this.messages.slice(-2);
  }

  private render(): void {
    this.layer.removeAll(true);
    const { width, height } = this.scale.gameSize;
    const unit = Math.min(width, height);
    const view = this.match.hand.getView();
    const [myScore, herScore] = this.match.score;

    this.layer.add(this.add.text(width / 2, height * 0.02,
      `Vos ${myScore}  ·  Malena ${herScore}   (a ${this.match.rules.targetScore})`, {
        fontFamily, resolution: textResolution, fontSize: `${Math.round(unit * 0.042)}px`, color: colors.text,
      }).setOrigin(0.5, 0));

    // Cartas de Malena, boca abajo.
    cardRow(view.remainingCards[rival].length, width, height, height * 0.14, 0.13)
      .forEach((slot) => this.layer.add(createCardView(this, slot, null)));

    this.renderTricks(width, height);

    // De abajo hacia arriba: tus cartas, botones, mensajes.
    const handSlots = cardRow(view.remainingCards[human].length, width, height, 0, 0.2);
    const cardHeight = handSlots[0]?.height ?? cardSize(3, width, height, 0.2).height;
    const handY = height - cardHeight / 2 - height * 0.02;
    const specs = this.buttonSpecs();
    const buttonHeight = Math.min(height * 0.05, 44);
    const gridWidth = Math.min(width * 0.96, 640);
    const gridTop = handY - cardHeight / 2 - height * 0.02 - buttonGridHeight(specs.length, gridWidth, buttonHeight);
    this.layer.add(createButtonGrid(this, specs, width / 2, gridTop, gridWidth, buttonHeight));

    this.layer.add(this.add.text(width / 2, gridTop - height * 0.01, this.messages.join('\n'), {
      fontFamily, resolution: textResolution, fontSize: `${Math.round(unit * 0.04)}px`, color: colors.text, align: 'center',
      wordWrap: { width: width * 0.92 },
    }).setOrigin(0.5, 1));

    // Tus cartas: se tocan para jugarlas.
    const playable = this.match.hand.legalActions(human).filter((a) => a.type === 'playCard');
    handSlots.forEach((slot, i) => {
      const card = view.remainingCards[human][i];
      const action = playable.find((a) => a.type === 'playCard' && sameCard(a.card, card));
      this.layer.add(createCardView(this, { ...slot, y: handY }, card, action ? () => this.applyAction(action) : undefined));
    });
  }

  private renderTricks(width: number, height: number): void {
    const { width: cardWidth } = cardSize(3, width, height, 0.13);
    const view = this.match.hand.getView();
    view.tricks.forEach((trick, i) => {
      const x = width / 2 + (i - 1) * cardWidth * 1.3;
      const result = view.trickResults[i];
      const slots = [
        { y: height * 0.42, card: trick[human], winner: result === human },
        { y: height * 0.29, card: trick[rival], winner: result === rival },
      ];
      for (const { y, card, winner } of slots) {
        if (!card) continue;
        const view = createCardView(this, { x, y, width: cardWidth, height: cardWidth * 1.5 }, card);
        if (result !== undefined && !winner) view.setAlpha(0.5);
        this.layer.add(view);
      }
    });
  }

  private buttonSpecs(): ButtonSpec[] {
    if (this.match.winner !== null) {
      return [{ label: 'Volver al menú', onTap: () => this.scene.start('menu') }];
    }
    const hand = this.match.hand;
    if (hand.isFinished) return [{ label: 'Siguiente mano', onTap: () => this.nextHand() }];

    const view = hand.getView();
    const nextTrucoLevel = (view.trucoPendingLevel ?? view.trucoLevel) + 1;
    return hand.legalActions(human)
      .filter((action) => action.type !== 'playCard')
      .map((action) => ({
        label: actionLabel(action, nextTrucoLevel, view.pendingCall?.kind === 'truco'),
        onTap: () => this.applyAction(action),
      }));
  }
}
