import { t, type Message } from './i18n';
import { names, type Night, type Sister } from './story';

export type Route = ReturnType<Night['outcome']> | 'dawn' | 'shadow' | 'doom' | 'debt';
export interface StoryBeat {
  pose: string;
  title: string;
  text: string;
  backdrop?: 'alba' | 'room' | 'dark';
}

/** La resolución viene de Night. Aquí solo se decide cómo mostrarla, sin tocar la libreta. */
export function farewell(
  route: Route,
  sister: Sister,
  answered: boolean,
  ending: [string, string],
  pose: string,
): StoryBeat[] {
  const m = sister === 'M';
  const line = (pose: string, key: Message, title = ''): StoryBeat => ({ pose, title, text: t(key) });
  const her = (pose: string, key: Message) => line(pose, key, names[sister]);
  const him = (pose: string, key: Message) => line(pose, key, names.A);
  const resolution: StoryBeat = { pose, title: '', text: ending[1] };
  const epilogue = (key: Message, backdrop: StoryBeat['backdrop']): StoryBeat => ({
    ...line(pose, key, ending[0]),
    backdrop,
  });
  const returnHome = () => epilogue(answered ? 'replyBeat' : 'streetBeat', 'alba');
  switch (route) {
    case 'bus':
      return [
        her(m ? 'MC2' : 'RF2', m ? 'fareM' : 'fareR'),
        line(m ? 'MD4' : 'RF4', m ? 'foldM' : 'foldR'),
        resolution,
        returnHome(),
      ];
    case 'part':
      return [
        her(m ? 'MB8' : 'RF1', m ? 'partM' : 'partR'),
        resolution,
        { ...returnHome(), title: '' },
        epilogue('partEcho', 'dark'),
      ];
    case 'notHere':
      return [
        line(m ? 'MD1' : 'RE2', 'stayBeat'),
        her(m ? 'MD2' : 'RF5', m ? 'releaseM' : 'releaseR'),
        resolution,
        returnHome(),
      ];
    case 'seat':
      return [
        line(m ? 'MB7' : 'RF3', 'stayBeat'),
        her(m ? 'MC3' : 'RF1', m ? 'freeM' : 'freeR'),
        resolution,
        epilogue('freeBeat', 'room'),
      ];
    case 'print':
      return [
        line(m ? 'MD1' : 'RE2', 'stayBeat'),
        line(m ? 'MC5' : 'RF3', 'boundBeat'),
        resolution,
        epilogue('againBeat', 'dark'),
      ];
    case 'dawn':
    case 'shadow':
      return [
        line('AD1', 'clockOut'),
        him('AD2', 'clockAsk'),
        ...(route === 'shadow' ? [him('AE6', 'clockStay')] : []),
        resolution,
        epilogue(route === 'dawn' ? 'clockHome' : 'emptyGlass', 'alba'),
      ];
    case 'doom':
      return [
        line('AD5', 'lastLife'),
        him('AE5', 'sorryKid'),
        resolution,
        epilogue('quietEnd', 'dark'),
      ];
    case 'debt':
      return [
        her(m ? 'MD2' : 'RF5', m ? 'leaveM' : 'leaveR'),
        line('AC4', 'leaveBeat'),
        epilogue('leaveEnd', 'room'),
      ];
  }
}
