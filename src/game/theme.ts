import type { Suit } from '../engine';

export const colors = {
  background: 0x0d0508,
  felt: 0x1c0a10,
  cardFace: 0xf3ead8,
  cardBack: 0x5a0f1c,
  cardEdge: 0x2a0a10,
  highlight: 0xe8c9a0,
  button: 0x3a1018,
  buttonHover: 0x5a1a26,
  text: '#e8c9a0',
  textDark: '#2a0a10',
} as const;

export const suitColors: Record<Suit, string> = {
  espada: '#1f3a5a',
  basto: '#2f5a1f',
  oro: '#9a6a00',
  copa: '#8a1020',
};

export const fontFamily = 'Georgia, serif';

/** Texto nítido en pantallas de alta densidad (celulares). */
export const textResolution = Math.min(window.devicePixelRatio || 1, 3);
