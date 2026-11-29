// Deterministic screenshot setups: each shot configures the game state so the
// render is a real mid-game frame produced by the game code itself.
export function applyShot(game, shot, seed) {
  const { p1, p2, particles } = game;
  game.state = 'fight';
  game.round = 1;
  game.roundState = 'fight';
  game.timer = 60;
  game.banner = null;
  game.shake = 0;
  game.slowmo = 0;
  p1.reset(430);
  p2.reset(850);
  p1.facing = 1; p2.facing = -1;

  if (shot === 'start') {
    game.state = 'menu';
    return;
  }
  if (shot === 'fight') {
    // Mid-fight: both hurt, P2's jab is landing on P1 with sparks.
    p1.hp = 62; p2.hp = 71;
    p1.meter = 34; p2.meter = 58;
    game.timer = 41;
    p1.x = 560; p2.x = 640;
    p2.startAttack('jab');
    p2.attack.t = 4; // active window
    p1.hitTimer = 8; p1.state = 'hit'; p1.flash = 4;
    particles.sparks(560, 470, '#ffd23f', 22);
    particles.sparks(560, 470, '#ff6b35', 10);
    return;
  }
  if (shot === 'special') {
    // P1 unleashes the Stormbreaker special: big aura, lightning, sparks.
    p1.hp = 78; p2.hp = 44;
    p1.meter = 50; p2.meter = 20;
    game.timer = 27;
    p1.x = 520; p2.x = 660;
    p1.startAttack('special');
    p1.attack.t = 15; // active window
    p2.hitTimer = 20; p2.state = 'hit'; p2.flash = 5;
    particles.sparks(660, 460, '#a5f3fc', 26);
    particles.sparks(660, 460, '#facc15', 14);
    particles.bolt(520, 380, 660, 460);
    particles.bolt(560, 300, 640, 470);
    game.shake = 6;
    return;
  }
  if (shot === 'end') {
    // K.O.! P2 is down, P1 stands victorious, banner up.
    p1.hp = 36; p2.hp = 0;
    p1.meter = 80; p2.meter = 12;
    game.timer = 12;
    p1.x = 560; p2.x = 700;
    p2.ko = true; p2.state = 'ko';
    p1.wins = 1; p1.winPose = true;
    game.roundState = 'ko';
    game.banner = { text: 'K.O.!', sub: 'VOLT WINS THE ROUND', t: 0, dur: 9999 };
    particles.sparks(700, 560, '#ffd23f', 30);
    particles.dust(700, 600, 10);
    return;
  }
  game.state = 'menu';
}
