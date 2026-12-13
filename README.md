# ReeTruco

Truco argentino 1v1 contra una demonio linda y mentirosa. Phaser 4 + TypeScript + Vite, responsive PC y móvil.

## Scripts

```bash
npm install
npm run dev        # servidor de desarrollo (accesible desde el celu en la red local)
npm test           # tests del motor
npm run build      # typecheck + build a dist/
```

## Estructura

- `src/engine/` motor de truco puro, sin Phaser (testeable aislado)
  - `card.ts` jerarquía y valor de envido · `deck.ts` mazo, mezcla, reparto
  - `envido.ts` tantos y cadena de cantos · `tricks.ts` bazas y pardas
  - `rules.ts` puntaje a 30 (malas/buenas) o 15, falta envido
  - `hand.ts` una mano como máquina de estados · `match.ts` el partido
- `src/game/` capa Phaser (escenas, layout)
- `tests/` Vitest

Sin flor, por diseño.
