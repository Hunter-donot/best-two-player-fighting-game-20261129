// STORMBREAK DUEL — main loop, game states, rounds, KO, menus, pause.
// Two players, one keyboard. Best of 3 rounds, 60-second timer.
import { Fighter, FIGHTER_DEFS, GROUND_Y } from './fighter.js';
import { drawArena, Particles, drawHUD } from './arena.js';
import { setupInput, keys, pressed, consumePressed, consumeClick, clearPressed, readFighterInput, mouse } from './input.js';
import { sfx, ensureAudio } from './audio.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const W = 1280, H = 720;

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const seed = parseInt(params.get('seed') || '1', 10) || 1;

const game = {
  state: 'menu',           // menu | howto | fight | paused | over
  roundState: 'intro',     // intro | fight | ko | roundEnd
  round: 1,
  timer: 60,
  timerAcc: 0,
  banner: null,            // {text, sub, t, dur}
  shake: 0,
  slowmo: 0,
  slowmoT: 0,
  winner: null,
  p1: new Fighter(1, FIGHTER_DEFS.volt),
  p2: new Fighter(2, FIGHTER_DEFS.brute),
  particles: new Particles(),
  t: 0,
  frame: 0,
};

setupInput(canvas);

function button(x, y, w, h, label, sub) {
  const hover = mouse.x >= x && mouse.x <= x + w && mouse.y >= y && mouse.y <= y + h;
  ctx.fillStyle = hover ? '#facc15' : '#1e293b';
  ctx.strokeStyle = '#facc15'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.fill(); ctx.stroke();
  ctx.fillStyle = hover ? '#1a1a1a' : '#fff';
  ctx.font = 'bold 26px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, x + w / 2, y + h / 2 + 9);
  if (sub) {
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.font = '14px "Trebuchet MS", sans-serif';
    ctx.fillText(sub, x + w / 2, y + h + 22);
  }
  return hover;
}

function startFight() {
  game.p1.reset(380); game.p2.reset(900);
  game.p1.wins = 0; game.p2.wins = 0;
  game.round = 1; game.timer = 60; game.timerAcc = 0;
  game.state = 'fight'; game.roundState = 'intro';
  game.banner = { text: 'ROUND 1', sub: 'VOLT  vs  BRUTE', t: 0, dur: 110 };
  game.winner = null;
  sfx.round();
}

function startRound(n) {
  game.p1.reset(380); game.p2.reset(900);
  game.timer = 60; game.timerAcc = 0;
  game.round = n;
  game.roundState = 'intro';
  game.banner = { text: 'ROUND ' + n, sub: 'FIGHT!', t: 0, dur: 110 };
  sfx.round();
}

function endRound(winner) {
  const loser = winner === game.p1 ? game.p2 : game.p1;
  winner.wins++;
  winner.winPose = true;
  loser.ko = true; loser.state = 'ko';
  game.roundState = 'ko';
  game.slowmo = 1; game.slowmoT = 42;
  game.shake = 14;
  game.banner = { text: 'K.O.!', sub: winner.name + ' WINS THE ROUND', t: 0, dur: 170 };
  game.particles.sparks(loser.x, loser.y - 90, '#ffd23f', 30);
  game.particles.dust(loser.x, GROUND_Y, 12);
  sfx.ko();
}

function resolveHit(att, def, box) {
  const body = def.bodyCircle();
  const dx = box.x - body.x;
  const dy = box.y - body.y;
  const dist = Math.sqrt(dx * dx + dy * dy);
  if (dist > box.r + body.r) return;
  // Block only works when the defender is blocking on the ground and facing the attacker.
  const isBlocked = def.blocking && def.onGround && ((att.x < def.x && def.facing === -1) || (att.x > def.x && def.facing === 1));
  const dmg = def.takeHit(box.def, att.x, isBlocked);
  att.meter = Math.min(100, att.meter + box.def.meter);
  game.particles.sparks(box.x, box.y, isBlocked ? '#7dd3fc' : '#ffd23f', isBlocked ? 8 : 16);
  if (box.kind === 'special') {
    game.particles.bolt(att.x, att.y - 160, def.x, def.y - 100);
    game.shake = Math.max(game.shake, 10);
  } else {
    game.shake = Math.max(game.shake, isBlocked ? 2 : 5);
  }
  if (isBlocked) sfx.block();
  else if (box.kind === 'heavy' || box.kind === 'kick') sfx.heavy();
  else if (box.kind === 'special') sfx.special();
  else sfx.jab();
  void dmg;
  if (def.hp <= 0 && game.roundState === 'fight') endRound(att);
}

function updateFight(dt) {
  const now = performance.now();
  const p1in = readFighterInput(1);
  const p2in = readFighterInput(2);

  if (game.roundState === 'intro') {
    if (game.banner) game.banner.t++;
    if (game.banner && game.banner.t >= game.banner.dur) { game.banner = null; game.roundState = 'fight'; }
    game.p1.update(dt, { left: false, right: false, block: false }, now);
    game.p2.update(dt, { left: false, right: false, block: false }, now);
    return;
  }
  if (game.roundState === 'ko') {
    if (game.banner) game.banner.t++;
    game.particles.update();
    if (game.banner && game.banner.t >= game.banner.dur) {
      game.banner = null;
      if (game.p1.wins >= 2 || game.p2.wins >= 2) {
        game.winner = game.p1.wins >= 2 ? game.p1 : game.p2;
        game.state = 'over';
      } else {
        startRound(game.round + 1);
      }
    }
    return;
  }

  // Timer
  game.timerAcc += dt / 60;
  if (game.timerAcc >= 1) { game.timerAcc -= 1; game.timer--; }
  if (game.timer <= 0) {
    const winner = game.p1.hp === game.p2.hp ? (game.p1.meter >= game.p2.meter ? game.p1 : game.p2)
      : (game.p1.hp > game.p2.hp ? game.p1 : game.p2);
    endRound(winner);
    return;
  }

  // Face each other
  game.p1.facing = game.p1.x < game.p2.x ? 1 : -1;
  game.p2.facing = game.p2.x < game.p1.x ? 1 : -1;

  const prevState1 = game.p1.state, prevState2 = game.p2.state;
  game.p1.update(dt, p1in, now);
  game.p2.update(dt, p2in, now);
  if (game.p1.state === 'jump' && prevState1 !== 'jump') sfx.jump();
  if (game.p2.state === 'jump' && prevState2 !== 'jump') sfx.jump();
  if (game.p1.dashTimer === 12) sfx.dash();
  if (game.p2.dashTimer === 12) sfx.dash();

  // Body push-apart so fighters can't overlap
  const overlap = 56 - Math.abs(game.p1.x - game.p2.x);
  if (overlap > 0 && game.p1.onGround && game.p2.onGround) {
    const push = overlap / 2;
    if (game.p1.x < game.p2.x) { game.p1.x -= push; game.p2.x += push; }
    else { game.p1.x += push; game.p2.x -= push; }
  }

  // Hit detection (once per swing)
  for (const [att, def] of [[game.p1, game.p2], [game.p2, game.p1]]) {
    const box = att.activeHitBox();
    if (box && att.attack && !att.attackHasHit) {
      const body = def.bodyCircle();
      const dx = box.x - body.x, dy = box.y - body.y;
      if (Math.sqrt(dx * dx + dy * dy) <= box.r + body.r) {
        att.attackHasHit = true;
        resolveHit(att, def, box);
      }
    }
  }
  game.particles.update();
  if (game.shake > 0) game.shake *= 0.88;
}

function drawMenu() {
  drawArena(ctx, game.t, 0, 0);
  ctx.fillStyle = 'rgba(10, 4, 24, 0.45)';
  ctx.fillRect(0, 0, W, H);
  // Title
  ctx.textAlign = 'center';
  ctx.save();
  ctx.shadowColor = '#f97316'; ctx.shadowBlur = 34;
  ctx.fillStyle = '#facc15';
  ctx.font = 'bold 96px "Trebuchet MS", sans-serif';
  ctx.fillText('STORMBREAK', 640, 190);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 96px "Trebuchet MS", sans-serif';
  ctx.fillText('DUEL', 640, 292);
  ctx.restore();
  ctx.fillStyle = '#fda4af';
  ctx.font = 'bold 24px "Trebuchet MS", sans-serif';
  ctx.fillText('— TWO-PLAYER FIGHTING —', 640, 336);
  ctx.fillStyle = '#fff';
  ctx.font = '20px "Trebuchet MS", sans-serif';
  ctx.fillText('VOLT, the Storm Striker  •  BRUTE, the Mountain Fist', 640, 380);
  ctx.fillText('Best of 3 rounds  •  60 seconds  •  First to 2 round wins', 640, 410);

  const startHover = button(490, 450, 300, 62, '▶  START FIGHT');
  const howHover = button(490, 530, 300, 62, 'HOW TO PLAY');
  const click = consumeClick();
  if (click) {
    ensureAudio(); sfx.select();
    if (startHover || (click.x >= 490 && click.x <= 790 && click.y >= 450 && click.y <= 512)) startFight();
    else if (howHover || (click.x >= 490 && click.x <= 790 && click.y >= 530 && click.y <= 592)) game.state = 'howto';
  }
  if (consumePressed('enter')) { ensureAudio(); startFight(); }
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '16px "Trebuchet MS", sans-serif';
  ctx.fillText('Press ENTER or click START  •  P1: A/D/W/S + F/G/H  •  P2: Arrows + , . /', 640, 640);
}

function drawHowTo() {
  drawArena(ctx, game.t, 0, 0);
  ctx.fillStyle = 'rgba(10, 4, 24, 0.72)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#facc15';
  ctx.font = 'bold 52px "Trebuchet MS", sans-serif';
  ctx.fillText('HOW TO PLAY', 640, 100);
  const rows = [
    ['PLAYER 1 — VOLT (blue, fast)', 'A / D move  •  W jump  •  S block / crouch'],
    ['', 'F jab  •  G heavy punch  •  S+G low kick  •  H special (needs 50 meter)'],
    ['', 'Double-tap A or D to dash  •  Q / E dash too'],
    ['PLAYER 2 — BRUTE (red, heavy)', '← / → move  •  ↑ jump  •  ↓ block / crouch'],
    ['', ', jab  •  . heavy punch  •  ↓+. low kick  •  / special (needs 50 meter)'],
    ['', 'Double-tap ← or → to dash'],
    ['RULES', 'Best of 3 rounds, 60 seconds each. Block to cut damage.'],
    ['', 'Meter fills when you hit or get hit. P pause. Esc back to menu.'],
  ];
  ctx.font = '20px "Trebuchet MS", sans-serif';
  let y = 160;
  for (const [head, body] of rows) {
    if (head) { ctx.fillStyle = '#7dd3fc'; ctx.font = 'bold 22px "Trebuchet MS", sans-serif'; ctx.fillText(head, 640, y); y += 30; }
    ctx.fillStyle = '#fff'; ctx.font = '20px "Trebuchet MS", sans-serif';
    ctx.fillText(body, 640, y); y += 34;
  }
  const backHover = button(490, 560, 300, 56, '← BACK');
  const click = consumeClick();
  if (click && backHover) { sfx.select(); game.state = 'menu'; }
  if (consumePressed('escape') || consumePressed('enter')) game.state = 'menu';
}

function drawFight() {
  const shakeX = game.shake > 0.3 ? (Math.random() - 0.5) * game.shake : 0;
  const shakeY = game.shake > 0.3 ? (Math.random() - 0.5) * game.shake : 0;
  drawArena(ctx, game.t, shakeX, shakeY);
  ctx.save();
  ctx.translate(shakeX, shakeY);
  game.p2.draw(ctx, game.t);
  game.p1.draw(ctx, game.t);
  game.particles.draw(ctx);
  ctx.restore();
  drawHUD(ctx, game.p1, game.p2, game.timer, game.round, game.banner);
  if (game.banner) {
    const b = game.banner;
    const scale = b.t < 12 ? 0.6 + (b.t / 12) * 0.4 : 1;
    ctx.save();
    ctx.translate(640, 330);
    ctx.scale(scale, scale);
    ctx.textAlign = 'center';
    ctx.shadowColor = '#f97316'; ctx.shadowBlur = 30;
    ctx.fillStyle = '#facc15';
    ctx.font = 'bold 110px "Trebuchet MS", sans-serif';
    ctx.fillText(b.text, 0, 0);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 30px "Trebuchet MS", sans-serif';
    ctx.fillText(b.sub || '', 0, 52);
    ctx.restore();
  }
  if (game.state === 'paused') {
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 64px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED', 640, 340);
    ctx.font = '22px "Trebuchet MS", sans-serif';
    ctx.fillText('Press P to resume  •  Esc for menu', 640, 390);
  }
}

function drawOver() {
  drawArena(ctx, game.t, 0, 0);
  game.p2.draw(ctx, game.t);
  game.p1.draw(ctx, game.t);
  ctx.fillStyle = 'rgba(10, 4, 24, 0.55)';
  ctx.fillRect(0, 0, W, H);
  const w = game.winner;
  ctx.textAlign = 'center';
  ctx.save();
  ctx.shadowColor = '#facc15'; ctx.shadowBlur = 30;
  ctx.fillStyle = '#facc15';
  ctx.font = 'bold 84px "Trebuchet MS", sans-serif';
  ctx.fillText(w.name + ' WINS!', 640, 240);
  ctx.restore();
  ctx.fillStyle = '#fff';
  ctx.font = '26px "Trebuchet MS", sans-serif';
  ctx.fillText(w.title + ' takes the duel ' + Math.max(w.wins, 1) + ' — ' + (w === game.p1 ? game.p2.wins : game.p1.wins), 640, 292);
  ctx.fillText('Final score: VOLT ' + game.p1.wins + '  •  BRUTE ' + game.p2.wins, 640, 330);
  const remHover = button(490, 420, 300, 62, '↻  REMATCH');
  const menuHover = button(490, 500, 300, 62, 'MAIN MENU');
  const click = consumeClick();
  if (click) {
    if (remHover) { sfx.select(); startFight(); }
    else if (menuHover) { sfx.select(); game.state = 'menu'; }
  }
  if (consumePressed('enter')) startFight();
}

function frame() {
  game.t++;
  game.frame++;
  const dt = 1; // fixed step per frame (60fps)

  if (shotName) {
    // Deterministic screenshot mode: render the staged frame once.
    if (game.frame === 1) applyShot(game, shotName, seed);
    if (game.state === 'menu') drawMenu();
    else drawFight();
    clearPressed();
    return;
  }

  if (consumePressed('p') && (game.state === 'fight' || game.state === 'paused')) {
    game.state = game.state === 'fight' ? 'paused' : 'fight';
    sfx.select();
  }
  if (consumePressed('escape') && game.state !== 'menu') {
    game.state = 'menu'; game.banner = null; clearPressed();
  }

  if (game.state === 'menu') drawMenu();
  else if (game.state === 'howto') drawHowTo();
  else if (game.state === 'fight') {
    if (game.slowmoT > 0) {
      game.slowmoT--;
      if (game.frame % 3 === 0) updateFight(dt);
    } else {
      updateFight(dt);
    }
    drawFight();
  } else if (game.state === 'paused') drawFight();
  else if (game.state === 'over') drawOver();
  clearPressed();
}

// Boot
if (shotName) {
  // Render the shot frame immediately so headless --screenshot catches it.
  frame();
  // Keep re-rendering the same staged frame in case the screenshot lands later.
  setInterval(frame, 100);
} else {
  setInterval(frame, 1000 / 60);
}
