// Arena background, particles, and HUD — all drawn in code, no images.
import { GROUND_Y } from './fighter.js';

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Precomputed skyline + crowd so every frame is stable.
const rng = mulberry32(20261129);
export const BUILDINGS = [];
for (let i = 0; i < 26; i++) {
  BUILDINGS.push({
    x: i * 52 - 20, w: 34 + rng() * 30, h: 70 + rng() * 150,
    windows: Array.from({ length: 12 }, () => rng() > 0.55),
  });
}
export const CROWD = [];
for (let i = 0; i < 90; i++) {
  CROWD.push({ x: 20 + rng() * 1240, y: 508 + rng() * 22, s: 0.8 + rng() * 0.7, ph: rng() * 6.28, hue: rng() });
}
export const DUST = [];
for (let i = 0; i < 40; i++) {
  DUST.push({ x: rng() * 1280, y: 120 + rng() * 460, r: 1 + rng() * 2.4, v: 0.2 + rng() * 0.6, ph: rng() * 6.28 });
}

export function drawArena(ctx, t, shakeX, shakeY) {
  ctx.save();
  ctx.translate(shakeX, shakeY);

  // Sunset sky
  const sky = ctx.createLinearGradient(0, 0, 0, 620);
  sky.addColorStop(0, '#2b1055');
  sky.addColorStop(0.35, '#7597de');
  sky.addColorStop(0.55, '#ff7e5f');
  sky.addColorStop(0.72, '#feb47b');
  sky.addColorStop(1, '#3b1d4e');
  ctx.fillStyle = sky;
  ctx.fillRect(-20, -20, 1320, 660);

  // Big sun with glow
  const sg = ctx.createRadialGradient(640, 330, 20, 640, 330, 260);
  sg.addColorStop(0, 'rgba(255, 214, 120, 0.95)');
  sg.addColorStop(0.35, 'rgba(255, 150, 80, 0.55)');
  sg.addColorStop(1, 'rgba(255, 120, 60, 0)');
  ctx.fillStyle = sg;
  ctx.fillRect(340, 30, 600, 600);
  ctx.fillStyle = '#ffd678';
  ctx.beginPath(); ctx.arc(640, 330, 92, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ff9e57';
  ctx.beginPath(); ctx.arc(640, 330, 78, 0, Math.PI * 2); ctx.fill();

  // Clouds
  ctx.fillStyle = 'rgba(255, 190, 160, 0.35)';
  for (const [cx, cy, cw] of [[180, 120, 220], [900, 90, 260], [1080, 190, 180], [320, 210, 160]]) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, cw / 2, 16, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 40, cy + 8, cw / 3, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Mountains
  ctx.fillStyle = '#4a2b63';
  ctx.beginPath();
  ctx.moveTo(-20, 520);
  for (let x = -20; x <= 1300; x += 90) ctx.lineTo(x, 430 + ((x * 37) % 90));
  ctx.lineTo(1300, 520); ctx.closePath(); ctx.fill();

  // City skyline silhouettes with lit windows
  for (const b of BUILDINGS) {
    ctx.fillStyle = '#2c1846';
    ctx.fillRect(b.x, 520 - b.h, b.w, b.h);
    ctx.fillStyle = 'rgba(255, 205, 110, 0.85)';
    b.windows.forEach((on, i) => {
      if (!on) return;
      const wx = b.x + 6 + (i % 3) * (b.w / 3);
      const wy = 520 - b.h + 10 + Math.floor(i / 3) * 18;
      ctx.fillRect(wx, wy, 5, 7);
    });
  }
  // Arena roofline / banners
  ctx.fillStyle = '#1c0f33';
  ctx.fillRect(-20, 500, 1320, 26);
  ctx.fillStyle = '#facc15';
  ctx.font = 'bold 15px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('★ S T O R M B R E A K   A R E N A ★', 640, 518);

  // Crowd silhouettes, bobbing
  for (const c of CROWD) {
    const bob = Math.sin(t * 0.09 + c.ph) * 2.5;
    ctx.fillStyle = c.hue > 0.5 ? '#241239' : '#31184a';
    ctx.beginPath(); ctx.arc(c.x, c.y + bob, 7 * c.s, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(c.x - 8 * c.s, c.y + bob + 5, 16 * c.s, 16 * c.s);
    if (c.hue > 0.8) { // raised arms
      ctx.strokeStyle = '#241239'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(c.x - 8 * c.s, c.y + bob + 8); ctx.lineTo(c.x - 14 * c.s, c.y + bob - 8); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(c.x + 8 * c.s, c.y + bob + 8); ctx.lineTo(c.x + 14 * c.s, c.y + bob - 8); ctx.stroke();
    }
  }

  // Arena floor: warm wood/stone with perspective lines + reflections
  const floor = ctx.createLinearGradient(0, 526, 0, 720);
  floor.addColorStop(0, '#8a5a33');
  floor.addColorStop(0.25, '#6b4423');
  floor.addColorStop(1, '#3a2412');
  ctx.fillStyle = floor;
  ctx.fillRect(-20, 526, 1320, 194);
  ctx.strokeStyle = 'rgba(255, 220, 160, 0.25)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 8; i++) {
    ctx.beginPath(); ctx.moveTo(640 + (i - 4) * 90, 526); ctx.lineTo(640 + (i - 4) * 260, 720); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  for (const fy of [560, 600, 650]) { ctx.beginPath(); ctx.moveTo(-20, fy); ctx.lineTo(1300, fy); ctx.stroke(); }
  // Center emblem on the floor
  ctx.strokeStyle = 'rgba(250, 204, 21, 0.55)';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(640, 640, 150, 34, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(640, 640, 110, 24, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = 'rgba(250, 204, 21, 0.5)';
  ctx.font = 'bold 20px "Trebuchet MS", sans-serif';
  ctx.fillText('⚡', 640, 648);

  // Drifting dust motes
  ctx.fillStyle = 'rgba(255, 230, 180, 0.5)';
  for (const d of DUST) {
    const dx = (d.x + t * d.v * 8) % 1300 - 10;
    const dy = d.y + Math.sin(t * 0.05 + d.ph) * 6;
    ctx.beginPath(); ctx.arc(dx, dy, d.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// ---- Particles (sparks, dust puffs, lightning) ----
export class Particles {
  constructor() { this.list = []; }
  sparks(x, y, color, n) {
    for (let i = 0; i < (n || 14); i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 2 + Math.random() * 7;
      this.list.push({ kind: 'spark', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1, life: 14 + Math.random() * 10, max: 24, color: color || '#ffd23f', r: 2 + Math.random() * 3 });
    }
  }
  dust(x, y, n) {
    for (let i = 0; i < (n || 8); i++) {
      this.list.push({ kind: 'dust', x: x + (Math.random() - 0.5) * 40, y: y - Math.random() * 6, vx: (Math.random() - 0.5) * 2, vy: -0.4 - Math.random(), life: 18 + Math.random() * 12, max: 30, color: 'rgba(220,200,170,0.7)', r: 4 + Math.random() * 6 });
    }
  }
  bolt(x1, y1, x2, y2) {
    this.list.push({ kind: 'bolt', x1, y1, x2, y2, life: 10, max: 10, color: '#a5f3fc', r: 3 });
  }
  update() {
    for (const p of this.list) {
      p.life--;
      if (p.kind === 'spark') { p.vy += 0.25; p.x += p.vx; p.y += p.vy; }
      if (p.kind === 'dust') { p.x += p.vx; p.y += p.vy; p.r += 0.3; }
    }
    this.list = this.list.filter((p) => p.life > 0);
  }
  draw(ctx) {
    for (const p of this.list) {
      const a = Math.max(0, p.life / p.max);
      if (p.kind === 'bolt') {
        ctx.strokeStyle = p.color; ctx.globalAlpha = a; ctx.lineWidth = p.r;
        ctx.beginPath(); ctx.moveTo(p.x1, p.y1);
        const mx = (p.x1 + p.x2) / 2 + (Math.random() - 0.5) * 40;
        const my = (p.y1 + p.y2) / 2 + (Math.random() - 0.5) * 30;
        ctx.lineTo(mx, my); ctx.lineTo(p.x2, p.y2); ctx.stroke();
        ctx.globalAlpha = 1;
        continue;
      }
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    }
  }
}

// ---- HUD ----
export function drawHUD(ctx, p1, p2, timer, round, banner) {
  ctx.save();
  // Health bar frames
  const barW = 480, barH = 26;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(28, 22, barW + 8, barH + 8);
  ctx.fillRect(1280 - 28 - barW - 8, 22, barW + 8, barH + 8);

  // P1 bar (drains right-to-left visually from center outward: fill from left)
  ctx.fillStyle = '#3f1d1d';
  ctx.fillRect(32, 26, barW, barH);
  const hp1 = p1.hp / p1.maxHp;
  const grad1 = ctx.createLinearGradient(32, 0, 32 + barW, 0);
  grad1.addColorStop(0, '#22c55e'); grad1.addColorStop(1, '#a3e635');
  ctx.fillStyle = grad1;
  ctx.fillRect(32, 26, barW * hp1, barH);
  if (hp1 < 0.3) { ctx.fillStyle = '#ef4444'; ctx.fillRect(32, 26, barW * hp1, barH); }
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(32, 26, barW * hp1, 8);

  // P2 bar (mirrored)
  ctx.fillStyle = '#3f1d1d';
  ctx.fillRect(1280 - 32 - barW, 26, barW, barH);
  const hp2 = p2.hp / p2.maxHp;
  const grad2 = ctx.createLinearGradient(1280 - 32, 0, 1280 - 32 - barW, 0);
  grad2.addColorStop(0, '#22c55e'); grad2.addColorStop(1, '#a3e635');
  ctx.fillStyle = grad2;
  ctx.fillRect(1280 - 32 - barW * hp2, 26, barW * hp2, barH);
  if (hp2 < 0.3) { ctx.fillStyle = '#ef4444'; ctx.fillRect(1280 - 32 - barW * hp2, 26, barW * hp2, barH); }
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(1280 - 32 - barW * hp2, 26, barW * hp2, 8);

  // Names + round pips
  ctx.textAlign = 'left';
  ctx.font = 'bold 22px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#fff';
  ctx.shadowColor = 'rgba(0,0,0,0.8)'; ctx.shadowBlur = 4;
  ctx.fillText('P1  •  VOLT', 34, 76);
  ctx.fillText('The Storm Striker', 34, 98);
  ctx.textAlign = 'right';
  ctx.fillText('BRUTE  •  P2', 1246, 76);
  ctx.fillText('The Mountain Fist', 1246, 98);
  ctx.shadowBlur = 0;

  for (let i = 0; i < 2; i++) {
    ctx.fillStyle = i < p1.wins ? '#facc15' : 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.arc(48 + i * 26, 116, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = i < p2.wins ? '#facc15' : 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.arc(1232 - i * 26, 116, 9, 0, Math.PI * 2); ctx.fill();
  }

  // Timer in the middle
  ctx.fillStyle = '#1c0f33';
  ctx.beginPath(); ctx.arc(640, 48, 36, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#facc15'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(640, 48, 36, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = timer <= 10 ? '#ef4444' : '#fff';
  ctx.font = 'bold 30px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.max(0, Math.ceil(timer))), 640, 58);
  ctx.font = 'bold 13px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#facc15';
  ctx.fillText('ROUND ' + round, 640, 100);

  // Meter bars
  drawMeter(ctx, 32, 132, barW, p1.meter, '#38bdf8', 'P1 SPECIAL [H]', 'right');
  drawMeter(ctx, 1280 - 32 - barW, 132, barW, p2.meter, '#fb923c', 'P2 SPECIAL [/]', 'left');
  ctx.restore();
  void GROUND_Y;
}

function drawMeter(ctx, x, y, w, pct, color, label, readySide) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x - 2, y - 2, w + 4, 14);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(x, y, w, 10);
  ctx.fillStyle = pct >= 50 ? color : '#64748b';
  ctx.fillRect(x, y, w * (pct / 100), 10);
  if (pct >= 50) {
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 11px "Trebuchet MS", sans-serif';
    if (readySide === 'left') {
      // P2's bar ends near the screen edge: put READY! to its left.
      ctx.textAlign = 'right';
      ctx.fillText('READY!', x - 8, y + 10);
    } else {
      ctx.textAlign = 'left';
      ctx.fillText('READY!', x + w + 8, y + 10);
    }
  }
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '11px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x, y + 26);
}
