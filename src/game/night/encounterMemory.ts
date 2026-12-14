// Una marca por navegador. Las notas de la partida se administran por separado.
const key = 'reetruco.encuentro.v1';
let session: boolean | undefined;

export function met(): boolean {
  try {
    return session ?? localStorage.getItem(key) === '1';
  } catch {
    return session ?? false;
  }
}

function setMet(value: boolean) {
  try {
    if (value) localStorage.setItem(key, '1');
    else localStorage.removeItem(key);
    session = undefined;
  } catch {
    session = value;
  }
}

export function remember() {
  setMet(true);
}
export function forget() {
  setMet(false);
}
