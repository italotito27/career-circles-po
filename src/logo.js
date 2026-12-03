// Logo: os 5 caminhos formam um círculo (Career Circles) e a seta é o próximo passo.
const SEG = ['#2A9D8F', '#3B82F6', '#E9B10A', '#F97316', '#EF4444'];
export function logoSvg(size = 36) {
  const c = 2 * Math.PI * 10.5, part = c / 5, dash = part - 3.2;
  const arcs = SEG.map((col, i) => `<circle cx="20" cy="20" r="10.5" fill="none" stroke="${col}" stroke-width="4.2" stroke-linecap="round" stroke-dasharray="${dash.toFixed(2)} ${(c - dash).toFixed(2)}" stroke-dashoffset="${(-i * part).toFixed(2)}" transform="rotate(-90 20 20)"/>`).join('');
  return `<svg width="${size}" height="${size}" viewBox="0 0 40 40" aria-hidden="true"><rect width="40" height="40" rx="11" fill="#16213A"/>${arcs}<path d="M15.6 24.4 24.2 15.8M18 15.6h6.4V22" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}
