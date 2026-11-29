// Fighter: physics, attacks, and hand-drawn vector character rendering.
// Two original fighters: VOLT (fast, blue) and BRUTE (heavy, red).

export const ATTACKS = {
  jab:     { startup: 4, active: 3, recovery: 8,  range: 78,  dmg: 4,  kb: 2.5, stun: 14, meter: 7,  reach: 46 },
  heavy:   { startup: 10, active: 4, recovery: 16, range: 96,  dmg: 9,  kb: 6,   stun: 22, meter: 12, reach: 58 },
  kick:    { startup: 8, active: 4, recovery: 14, range: 104, dmg: 8,  kb: 5,   stun: 20, meter: 10, reach: 62 },
  special: { startup: 14, active: 6, recovery: 26, range: 130, dmg: 22, kb: 13, stun: 38, meter: 0,  reach: 84 },
};

const GROUND_Y = 600;
const ARENA_LEFT = 70;
const ARENA_RIGHT = 1210;

function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

export class Fighter {
  constructor(side, def) {
    this.side = side;               // 1 = left, 2 = right
    this.name = def.name;
    this.title = def.title;
    this.color = def.color;         // outfit main
    this.dark = def.dark;           // outfit dark
    this.accent = def.accent;
    this.skin = def.skin;
    this.hair = def.hair;
    this.scale = def.scale;
    this.speed = def.speed;
    this.jumpV = def.jumpV;
    this.x = side === 1 ? 380 : 900;
    this.y = GROUND_Y;
    this.vx = 0; this.vy = 0;
    this.facing = side === 1 ? 1 : -1;
    this.hp = 100; this.maxHp = 100;
    this.meter = 0;
    this.wins = 0;
    this.state = 'idle';            // idle | walk | jump | crouch | attack | hit | block | ko | win
    this.attack = null;             // {kind, def, t}
    this.attackHasHit = false;
    this.hitTimer = 0;
    this.blocking = false;
    this.crouching = false;
    this.onGround = true;
    this.walkPhase = 0;
    this.idlePhase = Math.random() * 6;
    this.dashTimer = 0;
    this.dashDir = 0;
    this.flash = 0;                 // white flash frames after being hit
    this.ko = false;
    this.winPose = false;
    this.lastTap = { dir: 0, t: -999 };
  }

  reset(x) {
    this.x = x; this.y = GROUND_Y; this.vx = 0; this.vy = 0;
    this.hp = 100; this.meter = 0;
    this.state = 'idle'; this.attack = null; this.hitTimer = 0;
    this.blocking = false; this.crouching = false; this.onGround = true;
    this.flash = 0; this.ko = false; this.winPose = false; this.dashTimer = 0;
  }

  get width() { return 64 * this.scale; }
  get height() { return 168 * this.scale; }

  startAttack(kind) {
    if (this.state === 'attack' || this.state === 'hit' || this.ko) return false;
    if (kind === 'special' && this.meter < 50) return false;
    if (kind === 'special') this.meter -= 50;
    this.attack = { kind, def: ATTACKS[kind], t: 0 };
    this.attackHasHit = false;
    this.state = 'attack';
    return true;
  }

  takeHit(atk, fromX, blocked) {
    if (this.ko) return 0;
    let dmg = atk.dmg;
    let kb = atk.kb;
    if (blocked) { dmg = Math.max(1, Math.floor(dmg * 0.25)); kb *= 0.15; }
    this.hp = Math.max(0, this.hp - dmg);
    this.meter = clamp(this.meter + 9, 0, 100);
    this.hitTimer = blocked ? 6 : atk.stun;
    this.state = blocked ? 'block' : 'hit';
    this.attack = null;
    this.flash = blocked ? 0 : 5;
    const dir = this.x >= fromX ? 1 : -1;
    this.vx = dir * kb;
    if (this.hp <= 0) { this.ko = true; this.state = 'ko'; }
    return dmg;
  }

  update(dt, input, now) {
    if (this.ko) { this.vx *= 0.9; this.x += this.vx; this.x = clamp(this.x, ARENA_LEFT, ARENA_RIGHT); return; }
    this.idlePhase += dt * 0.06;
    if (this.flash > 0) this.flash--;
    if (this.hitTimer > 0) {
      this.hitTimer--;
      if (this.hitTimer === 0 && this.state !== 'ko') this.state = 'idle';
    }
    if (this.state === 'hit' || this.state === 'block') {
      this.x += this.vx; this.vx *= 0.86;
      this.x = clamp(this.x, ARENA_LEFT, ARENA_RIGHT);
      return;
    }

    // Attack timeline
    if (this.attack) {
      const a = this.attack;
      a.t++;
      const total = a.def.startup + a.def.active + a.def.recovery;
      if (a.t >= total) { this.attack = null; this.state = this.crouching ? 'crouch' : 'idle'; }
      this.x = clamp(this.x, ARENA_LEFT, ARENA_RIGHT);
      return;
    }

    // Movement
    let move = 0;
    if (input.left) move -= 1;
    if (input.right) move += 1;
    this.crouching = !!input.block && this.onGround;
    this.blocking = !!input.block && this.onGround;

    // Dash on double-tap (P1 Q/E also dash)
    if (input.dashLeft) { this.dashTimer = 12; this.dashDir = -1; }
    if (input.dashRight) { this.dashTimer = 12; this.dashDir = 1; }
    if (move !== 0 && this.onGround) {
      if (this.lastTap.dir === move && now - this.lastTap.t < 280) {
        this.dashTimer = 12; this.dashDir = move; this.lastTap.t = -999;
      } else if (this.lastTap.dir !== move) {
        this.lastTap = { dir: move, t: now };
      }
    }

    const spd = this.blocking ? 0 : this.speed;
    if (this.dashTimer > 0) {
      this.dashTimer--;
      this.vx = this.dashDir * this.speed * 2.6;
      this.state = 'walk';
    } else {
      this.vx = move * spd;
      this.state = this.crouching ? 'crouch' : (move !== 0 ? 'walk' : 'idle');
    }
    if (this.state === 'walk') this.walkPhase += dt * 0.22;

    if (input.jump && this.onGround && !this.crouching) {
      this.vy = -this.jumpV; this.onGround = false; this.state = 'jump';
    }

    // Gravity
    if (!this.onGround) {
      this.vy += 0.55;
      this.y += this.vy;
      if (this.y >= GROUND_Y) { this.y = GROUND_Y; this.vy = 0; this.onGround = true; this.state = 'idle'; }
    }
    this.x = clamp(this.x + this.vx, ARENA_LEFT, ARENA_RIGHT);

    // Attacks
    if (this.onGround) {
      if (input.kick) this.startAttack('kick');
      else if (input.jab) this.startAttack('jab');
      else if (input.heavy) this.startAttack('heavy');
      else if (input.special) this.startAttack('special');
    }
  }

  // Is the attack currently in its active window, and where is the hit box?
  activeHitBox() {
    if (!this.attack) return null;
    const a = this.attack;
    if (a.t < a.def.startup || a.t >= a.def.startup + a.def.active) return null;
    const reachY = this.y - (a.kind === 'kick' ? 52 : 108) * this.scale;
    return {
      x: this.x + this.facing * a.def.reach * this.scale,
      y: reachY,
      r: a.kind === 'special' ? 62 : 34,
      kind: a.kind, def: a.def,
    };
  }

  bodyCircle() {
    return { x: this.x, y: this.y - 95 * this.scale, r: 52 * this.scale };
  }

  // ---- Vector character drawing ----
  draw(ctx, t) {
    const s = this.scale;
    const f = this.facing;
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.scale(f * s, s);
    if (this.flash > 0) ctx.filter = 'brightness(2.2) saturate(0.4)';

    const crouch = this.state === 'crouch' || this.state === 'block';
    const airborne = !this.onGround;
    const ko = this.state === 'ko';
    const bob = Math.sin(this.idlePhase * 2.2) * 2;
    const walkSwing = this.state === 'walk' ? Math.sin(this.walkPhase) : 0;
    const bodyY = ko ? -26 : (crouch ? -118 : -148 + bob * 0.4);
    const bodyH = ko ? 34 : (crouch ? 62 : 78);
    const headY = ko ? -38 : (crouch ? -148 : -178 + bob * 0.5);

    // Shadow
    ctx.restore();
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(this.x, GROUND_Y + 8, 46 * s, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.scale(f * s, s);
    if (this.flash > 0) ctx.filter = 'brightness(2.2) saturate(0.4)';

    if (ko) {
      // Lying flat on the ground
      ctx.rotate(0);
      this.drawLimb(ctx, -58, -8, -30, -14, 9, this.dark);   // legs sprawled
      this.drawLimb(ctx, -58, -8, -20, -4, 9, this.dark);
      this.drawLimb(ctx, 30, -10, 62, -22, 8, this.dark);    // arm flung out
      this.roundRect(ctx, -62, -34, 124, 34, 14, this.color);
      ctx.fillStyle = this.accent;
      ctx.fillRect(-14, -34, 10, 34);
      this.drawHead(ctx, 72, -22, 0);
      ctx.restore();
      return;
    }

    const legSpread = this.state === 'walk' ? walkSwing * 16 : (airborne ? 14 : 8);
    const legLift = this.state === 'walk' ? Math.max(0, Math.cos(this.walkPhase)) * 10 : (airborne ? 16 : 0);
    const legY = crouch ? -58 : 0;

    // Back leg + front leg
    this.drawLimb(ctx, -6, legY - 58, -16 - legSpread, -legLift, 11, this.dark);
    this.drawLimb(ctx, 6, legY - 58, 18 + legSpread, -legLift * 0.6, 11, this.color);
    // Boots
    ctx.fillStyle = '#241a12';
    ctx.beginPath(); ctx.ellipse(-16 - legSpread, -legLift + 2, 15, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(18 + legSpread, -legLift * 0.6 + 2, 15, 7, 0, 0, Math.PI * 2); ctx.fill();

    // Back arm (guard)
    const guardY = crouch ? -108 : -128;
    this.drawLimb(ctx, -4, bodyY + 8, -26, guardY + 16, 9, this.dark);
    ctx.fillStyle = this.skin;
    ctx.beginPath(); ctx.arc(-26, guardY + 16, 9, 0, Math.PI * 2); ctx.fill();

    // Torso
    this.roundRect(ctx, -24, bodyY, 48, bodyH, 12, this.color);
    ctx.fillStyle = this.accent;
    ctx.fillRect(-24, bodyY + bodyH - 12, 48, 8); // belt
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(-24, bodyY + 6, 10, bodyH - 18); // chest highlight
    // Chest emblem
    ctx.fillStyle = this.accent;
    ctx.beginPath();
    ctx.moveTo(0, bodyY + 16); ctx.lineTo(10, bodyY + 28); ctx.lineTo(0, bodyY + 40); ctx.lineTo(-10, bodyY + 28);
    ctx.closePath(); ctx.fill();

    // Head + hair + headband
    this.drawHead(ctx, 2, headY, crouch ? 2 : 0);

    // Front arm — extended during attacks, guard otherwise
    if (this.attack) this.drawAttackArm(ctx, bodyY, guardY);
    else {
      this.drawLimb(ctx, 4, bodyY + 10, 26, guardY + 20, 9, this.color);
      ctx.fillStyle = this.skin;
      ctx.beginPath(); ctx.arc(26, guardY + 20, 9, 0, Math.PI * 2); ctx.fill();
    }

    // Block shield shimmer
    if (this.state === 'block') {
      ctx.strokeStyle = 'rgba(140,220,255,0.85)';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(34, -120, 52, -1.2, 1.2); ctx.stroke();
      ctx.fillStyle = 'rgba(140,220,255,0.12)';
      ctx.beginPath(); ctx.arc(34, -120, 52, -1.2, 1.2); ctx.fill();
    }

    // Special aura
    if (this.attack && this.attack.kind === 'special') {
      ctx.strokeStyle = this.accent;
      ctx.globalAlpha = 0.7;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, -110, 78 + Math.sin(t * 0.3) * 6, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  drawHead(ctx, hx, hy, tilt) {
    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(tilt * 0.05);
    // face
    ctx.fillStyle = this.skin;
    ctx.beginPath(); ctx.arc(0, 0, 17, 0, Math.PI * 2); ctx.fill();
    // hair (spiky)
    ctx.fillStyle = this.hair;
    ctx.beginPath();
    ctx.moveTo(-17, -4); ctx.lineTo(-20, -20); ctx.lineTo(-10, -14); ctx.lineTo(-6, -26);
    ctx.lineTo(2, -15); ctx.lineTo(10, -25); ctx.lineTo(14, -13); ctx.lineTo(19, -18);
    ctx.lineTo(16, -2); ctx.lineTo(8, -10); ctx.lineTo(0, -12); ctx.lineTo(-8, -10);
    ctx.closePath(); ctx.fill();
    // headband
    ctx.fillStyle = this.accent;
    ctx.fillRect(-17, -9, 34, 5);
    ctx.fillRect(14, -9, 14, 4); // tails
    ctx.fillRect(14, -4, 11, 3);
    // eye (determined)
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath(); ctx.ellipse(7, -1, 3.4, 4.4, -0.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(8.4, -2.4, 1.2, 0, Math.PI * 2); ctx.fill();
    // mouth
    ctx.strokeStyle = '#7a4a2b'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(2, 8); ctx.lineTo(10, 8); ctx.stroke();
    ctx.restore();
  }

  drawAttackArm(ctx, bodyY, guardY) {
    const a = this.attack;
    const p = a.t / (a.def.startup + a.def.active + a.def.recovery);
    const ext = a.t < a.def.startup
      ? (a.t / a.def.startup) * 0.35
      : a.t < a.def.startup + a.def.active ? 1 : 1 - ((a.t - a.def.startup - a.def.active) / a.def.recovery) * 0.7;
    const reach = a.def.reach * ext;
    if (a.kind === 'kick') {
      // leg kick instead of arm
      this.drawLimb(ctx, 6, -58, reach + 10, -46, 12, this.color);
      ctx.fillStyle = '#241a12';
      ctx.beginPath(); ctx.ellipse(reach + 12, -46, 16, 8, 0, 0, Math.PI * 2); ctx.fill();
      this.drawLimb(ctx, 4, bodyY + 10, 26, guardY + 20, 9, this.color);
      return;
    }
    const armY = a.kind === 'special' ? bodyY + 4 : bodyY + 14;
    const fistR = a.kind === 'special' ? 16 : (a.kind === 'heavy' ? 13 : 10);
    const glow = a.kind === 'special';
    this.drawLimb(ctx, 4, armY, reach, armY + (a.kind === 'heavy' ? 6 : 0), 10, this.color);
    if (glow) {
      ctx.fillStyle = this.accent;
      ctx.globalAlpha = 0.55;
      ctx.beginPath(); ctx.arc(reach + 4, armY, fistR + 12, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = this.skin;
    ctx.beginPath(); ctx.arc(reach + 2, armY + (a.kind === 'heavy' ? 6 : 0), fistR, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = this.accent; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(reach + 2, armY, fistR - 2, 0, Math.PI * 2); ctx.stroke();
    void p;
  }

  drawLimb(ctx, x1, y1, x2, y2, w, color) {
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  }

  roundRect(ctx, x, y, w, h, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath(); ctx.fill();
  }
}

export const FIGHTER_DEFS = {
  volt: {
    name: 'VOLT', title: 'The Storm Striker',
    color: '#2563eb', dark: '#1e3a8a', accent: '#facc15',
    skin: '#f2c89b', hair: '#1e293b', scale: 1.0, speed: 4.4, jumpV: 13.5,
  },
  brute: {
    name: 'BRUTE', title: 'The Mountain Fist',
    color: '#dc2626', dark: '#7f1d1d', accent: '#f97316',
    skin: '#d9a06b', hair: '#3f2d20', scale: 1.18, speed: 2.9, jumpV: 11.5,
  },
};

export { GROUND_Y, ARENA_LEFT, ARENA_RIGHT, clamp };
