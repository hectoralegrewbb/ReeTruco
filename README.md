# ReeTruco

Truco argentino 1v1 contra una demonio linda y mentirosa. Phaser 4 + TypeScript + Vite, responsive PC y móvil.

## Scripts

```bash
npm install
npm run dev        # servidor de desarrollo (accesible desde el celu en la red local)
npm test           # tests del motor
npm run build      # typecheck + build a dist/
```

## Probar en el celu

Cada push a `main` corre los tests y publica el juego en GitHub Pages:
https://hectoralegrewbb.github.io/ReeTruco/

## Estructura

- `src/engine/` motor de truco puro, sin Phaser (testeable aislado)
  - `card.ts` jerarquía y valor de envido · `deck.ts` mazo, mezcla, reparto
  - `envido.ts` tantos y cadena de cantos · `tricks.ts` bazas y pardas
  - `rules.ts` puntaje a 30 (malas/buenas) o 15, falta envido
  - `hand.ts` una mano como máquina de estados · `match.ts` el partido
- `src/ai/` rivales controlados por la máquina (`BasicAi`, heurística sin trampas)
- `src/game/` capa Phaser: `scenes/` (menú, mesa), `views/` (carta, botones), `labels.ts`, `theme.ts`, `layout.ts`
- `tests/` Vitest

Sin flor, por diseño.
