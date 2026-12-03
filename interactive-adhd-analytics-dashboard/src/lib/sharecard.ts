import streakBg from '../assets/images/streak-bg.webp';

const W = 1080;
const H = 1350;
const INK = '#221B16';
const INK2 = 'rgba(34, 27, 22, 0.62)';
const ACCENT = '#E8601C';
const GREEN = '#2E9D6B';
const BLUE = '#2F6FE4';
const PANEL = 'rgba(255, 253, 250, 0.86)';

const loadImage = (src: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('share card background failed to load'));
    img.src = src;
  });

const rr = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
};

const chip = (ctx: CanvasRenderingContext2D, x: number, y: number, text: string, dot: string): number => {
  ctx.font = "600 33px 'DM Sans', system-ui, sans-serif";
  const tw = ctx.measureText(text).width;
  const w = tw + 96;
  const h = 74;
  rr(ctx, x, y, w, h, 37);
  ctx.fillStyle = 'rgba(34, 27, 22, 0.06)';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + 36, y + h / 2, 11, 0, Math.PI * 2);
  ctx.fillStyle = dot;
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + 62, y + h / 2 + 2);
  return w;
};

const footer = (ctx: CanvasRenderingContext2D, name: string, dateLabel: string) => {
  const who = name.trim() ? `${name.trim()} · ` : '';
  ctx.fillStyle = INK2;
  ctx.font = "500 30px 'DM Sans', system-ui, sans-serif";
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(`${who}${dateLabel}`, 70, 1190);
  ctx.font = "700 30px 'DM Sans', system-ui, sans-serif";
  ctx.fillStyle = 'rgba(34, 27, 22, 0.4)';
  ctx.fillText('flow. — local-first, made for ADHD brains', 70, 1246);
};

const wordmark = (ctx: CanvasRenderingContext2D, eyebrow: string) => {
  ctx.fillStyle = ACCENT;
  ctx.font = "600 34px 'Bricolage Grotesque', 'DM Sans', system-ui, sans-serif";
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(eyebrow.toUpperCase(), 70, 330);
  ctx.fillStyle = INK;
  ctx.font = "700 96px 'Bricolage Grotesque', 'DM Sans', system-ui, sans-serif";
  ctx.fillText('flow.', 70, 440);
};

const baseCard = async (eyebrow: string, name: string, dateLabel: string): Promise<CanvasRenderingContext2D> => {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try { await document.fonts.ready; } catch { /* fonts are optional */ }
  }
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas unavailable');
  try {
    const img = await loadImage(streakBg);
    ctx.drawImage(img, 0, 0, W, H);
  } catch {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#FDEBD9');
    g.addColorStop(1, '#FDF6EC');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }
  rr(ctx, 44, 250, W - 88, 1044, 56);
  ctx.fillStyle = PANEL;
  ctx.fill();
  wordmark(ctx, eyebrow);
  footer(ctx, name, dateLabel);
  return ctx;
};

export interface StreakCardData {
  name: string; streak: number; best: number; level: number; rank: string;
  focusHours: number; trees: number; dateLabel: string;
}

export async function renderStreakCard(d: StreakCardData): Promise<Blob> {
  const ctx = await baseCard('streak celebration', d.name, d.dateLabel);
  ctx.fillStyle = INK2;
  ctx.font = "700 36px 'DM Sans', system-ui, sans-serif";
  ctx.fillText(d.streak > 0 ? 'CURRENT STREAK' : 'STREAK STARTS HERE', 70, 560);
  ctx.fillStyle = ACCENT;
  ctx.font = "700 300px 'Bricolage Grotesque', 'DM Sans', system-ui, sans-serif";
  ctx.fillText(String(d.streak), 66, 830);
  ctx.fillStyle = INK;
  ctx.font = "700 54px 'DM Sans', system-ui, sans-serif";
  ctx.fillText(d.streak > 0 ? `DAY${d.streak === 1 ? '' : 'S'} IN A ROW` : 'ONE WIN AWAY', 70, 920);
  ctx.fillStyle = INK2;
  ctx.font = "500 32px 'DM Sans', system-ui, sans-serif";
  ctx.fillText(
    d.streak >= 30 ? 'A whole month of showing up. Legendary.'
    : d.streak > 0 ? `Best so far: ${d.best} day${d.best === 1 ? '' : 's'}. Finish a goal tomorrow to grow it.`
    : 'Finish one goal today and this becomes a 1.',
    70, 984,
  );
  const chips: Array<[string, string]> = [[`Lv ${d.level} · ${d.rank}`, ACCENT]];
  if (d.focusHours > 0) chips.push([`${d.focusHours}h focused`, BLUE]);
  if (d.trees > 0) chips.push([`${d.trees} tree${d.trees === 1 ? '' : 's'} planted`, GREEN]);
  if (chips.length === 1) chips.push(['just getting started', GREEN]);
  let x = 70;
  for (const [text, dot] of chips) {
    const w = chip(ctx, x, 1030, text, dot);
    if (x + w > W - 70) break;
    x += w + 16;
  }
  return await toBlob(ctx.canvas);
}

export interface MonthCardData {
  name: string; monthLabel: string; wins: number; focusHours: number;
  best: number; trees: number; level: number; rank: string; dateLabel: string;
}

export async function renderMonthCard(d: MonthCardData): Promise<Blob> {
  const ctx = await baseCard('monthly recap', d.name, d.dateLabel);
  ctx.fillStyle = INK2;
  ctx.font = "700 36px 'DM Sans', system-ui, sans-serif";
  ctx.fillText('THIS MONTH IN NUMBERS', 70, 560);
  ctx.fillStyle = INK;
  ctx.font = "700 130px 'Bricolage Grotesque', 'DM Sans', system-ui, sans-serif";
  ctx.fillText(d.monthLabel, 66, 700);
  const stat = (x: number, y: number, value: string, label: string, color: string) => {
    ctx.fillStyle = color;
    ctx.font = "700 96px 'Bricolage Grotesque', 'DM Sans', system-ui, sans-serif";
    ctx.fillText(value, x, y);
    ctx.fillStyle = INK2;
    ctx.font = "600 30px 'DM Sans', system-ui, sans-serif";
    ctx.fillText(label, x, y + 46);
  };
  stat(70, 870, String(d.wins), 'goals finished', ACCENT);
  stat(560, 870, `${d.focusHours}h`, 'focused', BLUE);
  stat(70, 1040, String(d.best), 'best streak (days)', GREEN);
  stat(560, 1040, String(d.trees), 'trees planted', GREEN);
  const quiet = d.wins === 0 && d.focusHours === 0 && d.trees === 0;
  let x = 70;
  x += chip(ctx, x, 1090, `Lv ${d.level} · ${d.rank}`, ACCENT) + 16;
  chip(ctx, x, 1090, quiet ? 'the story starts here' : 'keep growing', GREEN);
  return await toBlob(ctx.canvas);
}

const toBlob = (canvas: HTMLCanvasElement): Promise<Blob> =>
  new Promise((resolve, reject) => canvas.toBlob(b => (b ? resolve(b) : reject(new Error('card export failed'))), 'image/png'));

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
