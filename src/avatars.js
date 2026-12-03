// 16 bonequinhos originais (um por participante), desenhados em SVG.
const SKIN = ['#F3CDB0', '#E2AE88', '#C68A62', '#9C6644', '#74462B', '#F7DCC6'];
const HAIR = ['#2B1D14', '#5A3A22', '#8C5A2B', '#D2A55B', '#161616', '#7A7A7A', '#A8432B'];
const BG = ['#7FCDC2', '#9DB4F0', '#F5A882', '#F3CF6A', '#BBA4EC', '#93D3A2'];
const SHIRT = ['#264653', '#1F7A70', '#8A6D0F', '#B4521C', '#B23A26', '#2A3C6B', '#5B4A8A', '#3F6B3A'];

// estilo de cabelo: 0 curto, 1 comprido, 2 crespo/black, 3 coque, 4 raspado, 5 franja lateral, 6 rabo de cavalo, 7 careca com barba
const TRAITS = [
  { s: 0, sk: 0, h: 1, bg: 0, sh: 0, g: 0 }, // CC001
  { s: 1, sk: 1, h: 0, bg: 1, sh: 3, g: 1 }, // CC002
  { s: 2, sk: 4, h: 4, bg: 2, sh: 1, g: 0 }, // CC003
  { s: 5, sk: 5, h: 3, bg: 3, sh: 5, g: 1 }, // CC004
  { s: 3, sk: 2, h: 0, bg: 4, sh: 2, g: 0 }, // CC005
  { s: 7, sk: 3, h: 4, bg: 5, sh: 6, g: 0 }, // CC006
  { s: 6, sk: 0, h: 6, bg: 0, sh: 4, g: 0 }, // CC007
  { s: 4, sk: 4, h: 4, bg: 1, sh: 7, g: 1 }, // CC008
  { s: 1, sk: 2, h: 1, bg: 2, sh: 0, g: 0 }, // CC009
  { s: 0, sk: 5, h: 5, bg: 3, sh: 1, g: 1 }, // CC010
  { s: 5, sk: 1, h: 4, bg: 4, sh: 3, g: 0 }, // CC011
  { s: 2, sk: 3, h: 0, bg: 5, sh: 5, g: 1 }, // CC012
  { s: 3, sk: 0, h: 3, bg: 0, sh: 6, g: 0 }, // CC013
  { s: 7, sk: 1, h: 2, bg: 1, sh: 2, g: 1 }, // CC014
  { s: 6, sk: 4, h: 0, bg: 2, sh: 7, g: 0 }, // CC015
  { s: 4, sk: 2, h: 1, bg: 3, sh: 4, g: 0 }, // CC016
];

export function personaSvg(k, size = 64, label = '') {
  const t = TRAITS[k % TRAITS.length];
  const skin = SKIN[t.sk], hair = HAIR[t.h], bg = BG[t.bg], shirt = SHIRT[t.sh];
  const back = [], front = [];
  if (t.s === 1) back.push(`<path d="M19 30c0-10 6-16 13-16s13 6 13 16v15H19z" fill="${hair}"/>`);
  if (t.s === 2) back.push(`<circle cx="32" cy="25" r="16.5" fill="${hair}"/>`);
  if (t.s === 6) back.push(`<ellipse cx="45.5" cy="34" rx="4" ry="9" fill="${hair}"/>`);
  if ([0, 1, 3, 6].includes(t.s)) front.push(`<path d="M19.6 28c0-8.6 5.4-13.6 12.4-13.6S44.4 19.4 44.4 28c-2.8-4.2-7-6.4-12.4-6.4S22.4 23.8 19.6 28z" fill="${hair}"/>`);
  if (t.s === 3) front.push(`<circle cx="32" cy="12.5" r="5" fill="${hair}"/>`);
  if (t.s === 4) front.push(`<path d="M20.4 26.5c.6-7.4 5.4-11.7 11.6-11.7s11 4.3 11.6 11.7c-3.2-3-7.2-4.2-11.6-4.2s-8.4 1.2-11.6 4.2z" fill="${hair}" opacity=".55"/>`);
  if (t.s === 5) front.push(`<path d="M19.8 27c.8-8.4 6-12.8 13-12.8 6.4 0 11.4 4 11.6 10.4-6.2-1.6-13.8-4.6-18.6-1.4-2.6 1.2-4.6 2.4-6 3.8z" fill="${hair}"/>`);
  if (t.s === 7) front.push(`<path d="M21 31c1 7.6 5 11.6 11 11.6s10-4 11-11.6c-2.2 3.6-6 5.6-11 5.6s-8.8-2-11-5.6z" fill="${hair}"/>`);
  const glasses = t.g ? `<g fill="none" stroke="#16213A" stroke-width="1.3"><circle cx="27.4" cy="29.4" r="3.5"/><circle cx="36.6" cy="29.4" r="3.5"/><path d="M30.9 29.4h2.2"/></g>` : '';
  const aria = label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"';
  return `<svg class="persona" width="${size}" height="${size}" viewBox="0 0 64 64" ${aria}>
<rect width="64" height="64" fill="${bg}"/>${back.join('')}
<path d="M11 64c0-12.5 9.4-19 21-19s21 6.5 21 19z" fill="${shirt}"/>
<rect x="28" y="38" width="8" height="9" rx="3" fill="${skin}"/>
<circle cx="32" cy="29" r="12" fill="${skin}"/>${front.join('')}
<circle cx="27.6" cy="29.6" r="1.3" fill="#16213A"/><circle cx="36.4" cy="29.6" r="1.3" fill="#16213A"/>
<path d="M28.8 34.4q3.2 2.6 6.4 0" fill="none" stroke="#16213A" stroke-width="1.3" stroke-linecap="round"/>${glasses}</svg>`;
}
