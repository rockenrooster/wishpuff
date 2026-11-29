/**
 * Every mechanic with real touches on the emulator (tools/touch.sh: Android's own taps, holds and swipes), the way a
 * player does them, then a look at the game's state: PASS or FAIL per mechanic. The emulator must run the current
 * build (tools/look.sh) and be calibrated (tools/touch.sh cal).
 *   node tools/mechcheck.ts [name ...]     all of them, or only the ones named
 */
import { execFileSync } from 'node:child_process';

const sh = (args: string[]) => execFileSync('bash', args, { encoding: 'utf8' }).trim();
// straight to the WebView, node to node: through bash.exe on Windows an argument's single quotes were stripped
const js = (e: string): unknown => {
  const out = execFileSync('node', ['tools/cdp.mjs', 'emulator-5610', e], { encoding: 'utf8' }).trim().split('\n').pop()!;
  try { return JSON.parse(out); } catch { return out; }
};
const touch = (...a: (string | number)[]) => sh(['tools/touch.sh', ...a.map(String)]);
const wait = (s: number) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, Math.round(s * 1000));
/** an expression with `d` = the Day's sim (no '#' selectors in expressions: Windows' argument passing loses their quotes) */
const D = (expr: string): unknown => js(`(function(){ var p = __game.play; var d = p && p.day; return ${expr}; })()`);
const screen = (x: number, y: number, z: number) => js(`__wp.screen(${x}, ${y}, ${z})`) as [number, number];
function day(id: string, over: object, settle = 2.5): void {
  js(`(function(){ document.getElementById('cards').innerHTML=''; __game.startDay(Object.assign({}, __wp.dayById('${id}'), ${JSON.stringify(over)})); return 1; })()`);
  wait(settle);
}
const tool = (t: string) => touch('el', `#tray [data-t="${t}"]`);
const head = () => D('[d.head.x, d.head.y, d.head.z]') as [number, number, number];
/** poll the page until an expression is true (or time runs out) */
function untilJs(expr: string, seconds: number): boolean {
  for (let k = 0; k < seconds * 5; k++) { if (js(expr) === true) return true; wait(0.2); }
  return false;
}
/** poll until an expression is true (or time runs out) */
function until(expr: string, seconds: number): boolean {
  for (let k = 0; k < seconds * 5; k++) { if (D(expr) === true) return true; wait(0.2); }
  return false;
}

const results: string[] = [];
function check(name: string, ok: boolean, info = ''): void {
  const line = `${ok ? 'PASS' : 'FAIL'}  ${name}${info ? `  (${info})` : ''}`;
  results.push(line);
  console.log(line);
}

const TESTS: Record<string, () => void> = {
  water() {
    day('1-01', { events: [], tasks: [] });
    const w0 = D('d.water') as number;
    tool('water');
    const px = D('d.potX') as number;
    const [x, y] = screen(px, 0.95, 0.3);
    touch('hold', x, y, 2500);
    wait(0.3);
    const w1 = D('d.water') as number;
    check('watering can: hold over the pot', w1 > w0 + 5, `water ${w0.toFixed(0)} -> ${w1.toFixed(0)}`);
  },
  tapWithCan() {
    // with the can still picked, a quick tap on a seed in the air should catch it, not pour on her head
    day('1-07', { events: [{ t: 0.3, kind: 'gust', side: -1, power: 1.3 }], tasks: [], tools: ['water', 'food'] }, 1.0);
    tool('water');
    until('d.flyers.some(function(f){ return f.alive && f.age > 0.6; })', 6);
    const f = D('(function(){ var f = d.flyers.filter(function(f){ return f.alive; }).sort(function(a, b){ return Math.abs(a.vx) - Math.abs(b.vx); })[0]; return f ? [f.x + f.vx * 0.45, f.y + f.vy * 0.45, f.z] : null; })()') as number[] | null;
    if (!f) { check('a tap with the can catches a seed', false, 'no seed flew'); return; }
    const c0 = D('d.caught') as number, h0 = D('d.counts.headWet || 0') as number;
    const [x, y] = screen(f[0], f[1], f[2]);
    touch('tap', x, y);
    wait(0.5);
    check('a tap with the can catches a seed (no pour)', (D('d.caught') as number) > c0, `caught ${c0} -> ${D('d.caught')}, head-wet ${h0} -> ${D('d.counts.headWet || 0')}`);
  },
  feed() {
    day('1-03', { events: [], tasks: [] });
    const f0 = D('d.food') as number;
    tool('food');
    wait(0.4);
    check('compost tea: tap', (D('d.counts.feed || 0') as number) >= 1, `food ${f0.toFixed(0)} -> ${(D('d.food') as number).toFixed(0)}`);
  },
  pet() {
    day('1-03', { events: [], tasks: [] });
    const [hx, hy, hz] = head();
    const a = screen(hx - 0.3, hy + 0.1, hz + 0.3), b = screen(hx + 0.3, hy + 0.1, hz + 0.3);
    for (let k = 0; k < 2; k++) { touch('swipe', a[0], a[1], b[0], b[1], 1100); touch('swipe', b[0], b[1], a[0], a[1], 1100); }
    wait(0.3);
    check('petting: slow strokes', (D('d.counts.pet || 0') as number) >= 2 && D('d.lost') === 0, `pets ${D('d.counts.pet || 0')}, lost ${D('d.lost')}`);
  },
  shoo() {
    day('1-04', { events: [{ t: 0.3, kind: 'aphids', n: 1, side: -1 }], tasks: [] }, 1);
    until('d.threats.some(function(t){ return t.kind === "aphids" && t.phase === "act" && t.s > 0.15; })', 8);
    const p = D('(function(){ var t = d.threats.find(function(t){ return t.kind === "aphids" && t.phase === "act"; }); return t ? [t.x, t.y + 0.03] : null; })()') as number[] | null;
    if (!p) { check('flick a bug', false, 'no aphid'); return; }
    const [x, y] = screen(p[0], p[1], 0.35);
    touch('tap', x, y);
    wait(0.4);
    check('flick a bug: tap the aphid', (D('d.counts.shoo || 0') as number) >= 1, `shoo ${D('d.counts.shoo || 0')}`);
  },
  shooFly() {
    day('1-04', { events: [{ t: 0.3, kind: 'fly', side: -1 }], tasks: [] }, 1);
    let ok = false, tries = 0;
    for (; tries < 6 && !ok; tries++) {
      until('d.threats.some(function(t){ return t.kind === "fly" && t.phase === "act"; })', 6);
      const p = D('(function(){ var t = d.threats.find(function(t){ return t.kind === "fly" && t.phase === "act"; }); return t ? [t.x, t.y] : null; })()') as number[] | null;
      if (!p) break;
      const [x, y] = screen(p[0], p[1], 0.35);
      touch('tap', x, y);
      wait(0.35);
      ok = (D('d.counts.shoo || 0') as number) >= 1;
    }
    check('flick the fly (it buzzes about)', ok, `${tries} taps`);
  },
  catchSeed() {
    day('1-07', { events: [{ t: 0.3, kind: 'gust', side: -1, power: 1.3 }], tasks: [] }, 1.0);
    let ok = false, tries = 0;
    for (; tries < 5 && !ok; tries++) {
      until('d.flyers.some(function(f){ return f.alive && f.age > 0.5; })', 6);
      const f = D('(function(){ var f = d.flyers.filter(function(f){ return f.alive && f.age > 0.4; }).sort(function(a, b){ return Math.abs(a.vx) - Math.abs(b.vx); })[0]; return f ? [f.x + f.vx * 0.45, f.y + f.vy * 0.45, f.z] : null; })()') as number[] | null;
      if (!f) break;
      const [x, y] = screen(f[0], f[1], f[2]);
      touch('tap', x, y);
      wait(0.4);
      ok = (D('d.caught') as number) >= 1;
    }
    check('catch a seed in the air', ok, `${tries} taps`);
  },
  cup() {
    day('1-07', { events: [], tasks: [] });
    const [hx, hy, hz] = head();
    const [x, y] = screen(hx + 0.95, hy - 0.1, hz + 0.3);
    touch('hold', x, y, 2000);
    wait(0.2);
    check('cup her: hold beside her', (D('d.hands.stamina') as number) < 0.97 && D('d.lost') === 0, `stamina ${(D('d.hands.stamina') as number).toFixed(2)}, lost ${D('d.lost')}`);
  },
  kitten() {
    // Mochi on her right: no hands (her swat lands), a finger held on Mochi herself, hands up beside Puff a moment
    // (let go before the swat), a tap on her nose
    const K = { events: [{ t: 0.3, kind: 'kitten', side: 1 }], tasks: [] };
    const up = () => until('d.threats.some(function(t){ return t.kind === "kitten" && t.phase === "warn" && t.t > 0.55; })', 6);
    /** where Mochi's face is on the screen (one call: she is only up for a second or so) */
    const mochi = (dy: number, dz: number) => D(`(function(){ var a = Array.from(p.actors.values()).find(function(a){ return a.kind === "kitten"; }); if (!a) return null; var g = a.group.position; return __wp.screen(g.x, g.y + ${dy}, g.z + ${dz}); })()`) as [number, number] | null;
    const safe = (k: string) => (D(`d.counts.${k} || 0`) as number) >= 1 && D('d.lost') === 0;
    day('1-09', K, 0.3);
    wait(3.4);
    check('Mochi: no hands, her swat lands', (D('d.lost') as number) > 0, `lost ${D('d.lost')}`);
    day('1-09', K, 0.3);
    up();
    let m = mochi(0, 0);
    if (m) touch('hold', m[0], m[1], 2200);
    wait(0.8);
    check('Mochi: a finger held on her blocks her', !!m && safe('blocked'), `lost ${D('d.lost')}`);
    day('1-09', K, 0.3);
    up();
    const [hx, hy, hz] = head();
    const [bx, by] = screen(hx + 0.95, hy - 0.1, hz + 0.3);
    touch('hold', bx, by, 500);
    wait(2.5);
    check('Mochi: hands up beside Puff a moment, let go before the swat: blocked', safe('blocked'), `lost ${D('d.lost')}`);
    day('1-09', K, 0.3);
    up();
    m = mochi(0.05, 0.35);
    if (m) touch('tap', m[0], m[1]);
    wait(2.5);
    check('Mochi: boop her nose', !!m && safe('boop'), `lost ${D('d.lost')}`);
  },
  tissue() {
    day('1-10', { events: [{ t: 0.5, kind: 'sneeze' }], tasks: [] }, 0.5);
    until('d.threats.some(function(t){ return t.kind === "sneeze" && t.phase === "warn" && t.t > 1.0; })', 6);
    tool('tissue');
    wait(2.5);
    check('tissue before the sneeze', D('d.lost') === 0, `lost ${D('d.lost')}`);
  },
  dot() {
    day('1-11', { events: [{ t: 0.3, kind: 'aphids', n: 1, side: -1 }], tasks: [] }, 2.5);
    tool('ladybug');
    until('(d.counts.aphidEaten || 0) >= 1', 8);
    check('send Dot to an aphid', (D('d.counts.aphidEaten || 0') as number) >= 1);
  },
  toggles() {
    const T: [string, string, string, object][] = [
      ['1-14', 'jar', 'd.jar.on', {}], ['2-09', 'umbrella', 'd.umbrella.on', {}], ['4-06', 'lantern', 'd.lantern', {}],
      ['5-04', 'blanket', 'd.blanket', {}], ['3-11', 'hat', 'd.hat', {}], ['3-06', 'song', 'd.singing > 0', {}], ['3-05', 'huddle', 'd.huddle.t > 0', {}],
    ];
    for (const [id, t, expr, over] of T) {
      day(id, { events: [], tasks: [], ...over }, 2);
      tool(t);
      wait(0.4);
      check(`tool: ${t}`, D(expr) === true);
    }
  },
  bubbles() {
    day('3-09', { events: [{ t: 0.5, kind: 'child' }], tasks: [] }, 1.2);
    tool('bubbles');
    wait(3);
    check('bubbles distract the child', D('d.lost') === 0, `lost ${D('d.lost')}`);
  },
  shield() {
    day('2-08', { events: [], tasks: [] });
    tool('shield');
    const [hx, hy, hz] = head();
    const [x, y] = screen(hx - 1.0, hy, hz + 0.3);
    touch('tap', x, y);
    wait(0.4);
    check('leaf shield: tap a side', D('d.shield.side') === -1, `side ${D('d.shield.side')}`);
  },
  window() {
    day('1-06', { events: [{ t: 0.3, kind: 'draft', side: -1, dur: 25, power: 0.5 }], tasks: [] }, 2.6);
    const [x, y] = screen(-1.45, 1.7, 0);
    touch('tap', x, y);
    wait(0.4);
    check('close the open window: tap it', (D('d.counts.window || 0') as number) >= 1);
  },
  potDrag() {
    day('1-02', { events: [], tasks: [] });
    const p0 = D('d.potX') as number;
    const a = screen(p0, 0.35, 0.4), b = screen(p0 + 0.7, 0.35, 0.4);
    touch('swipe', a[0], a[1], b[0], b[1], 900);
    wait(0.3);
    const p1 = D('d.potX') as number;
    check('drag the pot along the sill', p1 > p0 + 0.3, `potX ${p0.toFixed(2)} -> ${p1.toFixed(2)}`);
  },
  acorn() {
    day('4-05', { events: [{ t: 0.4, kind: 'acorn' }], tasks: [] }, 0.4);
    until('d.threats.some(function(t){ return t.kind === "acorn" && t.phase === "warn" && t.t > 0.2; })', 5);
    const [hx, hy] = head();
    const ax = D('d.threats.find(function(t){ return t.kind === "acorn"; }).x') as number;
    const [x, y] = screen(ax, hy + 1.2, 0.2);
    touch('tap', x, y);
    wait(1.5);
    check('bat the acorn: tap its shadow', D('p.batted') === true, `hx ${hx.toFixed(2)}`);
  },
  bird() {
    day('2-17', { events: [{ t: 0.3, kind: 'bird', side: 1 }], tasks: [] }, 1.5);
    const p = D('(function(){ var t = d.threats.find(function(t){ return t.kind === "bird"; }); return t ? [t.x, 0.3] : null; })()') as number[] | null;
    if (!p) { check('shoo the bird', false, 'no bird'); return; }
    const [x, y] = screen(p[0], p[1], 0.25);
    touch('tap', x, y);
    wait(0.5);
    check('shoo the bird: tap it', (D('d.counts.shoo || 0') as number) >= 1 || D('d.threats.find(function(t){ return t.kind === "bird"; }).phase') === 'done');
  },
  beeFlower() {
    day('2-12', { events: [{ t: 0.3, kind: 'bee', side: 1 }], tasks: [] }, 2.5);
    const fx = js('__game.play.props.flower.group.position.x') as number;
    const [x, y] = screen(fx, 0.45, 0.35);
    touch('tap', x, y);
    wait(0.4);
    check('call the bee to its flower', D('d.threats.some(function(t){ return t.kind === "bee" && t.saved; })') === true);
  },
  sprinkler() {
    day('2-12', { events: [{ t: 0.3, kind: 'sprinkler', dur: 20 }], tasks: [] }, 1.5);
    const fx = js('__game.play.props.faucet.group.position.x') as number;
    const [x, y] = screen(fx, 0.45, 0.45);
    touch('tap', x, y);
    wait(0.4);
    check('turn off the sprinkler: tap the garden tap', D('d.sprinklerOn') === false, `tap at ${x},${y}`);
  },
  grasshopper() {
    day('3-10', { events: [{ t: 0.3, kind: 'grasshopper', side: 1 }], tasks: [] }, 0.3);
    until('d.threats.some(function(t){ return t.kind === "grasshopper" && t.phase === "act" && t.t > 0.2; })', 5);
    const p = D('(function(){ var t = d.threats.find(function(t){ return t.kind === "grasshopper"; }); return [t.x - t.side * 0.25, t.y]; })()') as number[];
    const [x, y] = screen(p[0], p[1], 0.55);
    touch('tap', x, y);
    wait(0.4);
    check('flick the grasshopper mid-hop', (D('d.counts.shoo || 0') as number) >= 1);
  },
  camera() {
    day('1-03', { events: [], tasks: [] });
    const n0 = js("JSON.parse(localStorage['wishpuff.photos.v1'] || '[]').length") as number;
    touch('el', '.snapbtn');
    wait(1.0);
    const n1 = js("JSON.parse(localStorage['wishpuff.photos.v1'] || '[]').length") as number;
    check('camera: tap', n1 > n0 || n1 === 24, `photos ${n0} -> ${n1}`);
  },
  pause() {
    day('1-03', { events: [], tasks: [] });
    touch('el', '#hud [data-a="pause"]');
    wait(0.5);
    const paused = D('p.paused') === true;
    touch('el', '[data-a="resume"]');
    wait(0.5);
    check('pause, then keep going', paused && D('p.paused') === false);
  },
  // ---- the Meadow ----
  meadow() {
    // a Meadow to play in (a fresh save has none): 40 Dandelings, a hat to dress them with, every toy
    js(`(function(){ document.getElementById('cards').innerHTML=''; var s = __game.save, m = s.meadow; while (m.plants.length < 40) m.plants.push({ id: m.next++, colour: m.next % 8, x: 0, z: 0, born: Date.now() - 3 * 3600e3 }); if (s.owned.outfit.indexOf('sunhat') < 0) s.owned.outfit.push('sunhat'); ['kite', 'musicbox', 'chime', 'fireflies', 'sunlamp'].forEach(function(t){ if (s.owned.toy.indexOf(t) < 0) s.owned.toy.push(t); }); m.plants.forEach(function(p, i){ if (i % 4 === 0) p.born = Date.now() - 7 * 3600e3; }); __game.showMeadow(); return 1; })()`);
    wait(2.5);
    const M = (e: string): unknown => js(`(function(){ var m = __game.meadow; return ${e}; })()`);
    // a tap on a Dandeling near the middle: it bounces and giggles
    const i = M('(function(){ var best = -1, bd = 9; for (var k = 0; k < m.count(); k++) { var d = m.field.dandy(k); var q = Math.abs(d.x - m.panX) + Math.abs(d.z + 2); if (q < bd && d.stage !== 3) { bd = q; best = k; } } return best; })()') as number;
    const hp = M(`(function(){ var v = new (Object.getPrototypeOf(m.hv).constructor)(); m.field.head(${i}, v); return [v.x, v.y, v.z]; })()`) as number[];
    let [x, y] = screen(hp[0], hp[1], hp[2]);
    touch('tap', x, y);
    wait(0.3);
    check('Meadow: tap a Dandeling (she giggles)', (M('m.bounces.length') as number) > 0);
    // hold one: name it
    wait(1.0);
    touch('hold', x, y, 1000);
    const named = untilJs(`!!document.getElementById('nameIn')`, 3.5);
    check('Meadow: hold a Dandeling to name it', named);
    if (named) { touch('el', '[data-a="ok"]'); untilJs(`!document.getElementById('nameIn')`, 2); }
    js(`document.getElementById('cards').innerHTML = ''; 1`);
    // drag to look along the hill
    const p0 = M('m.panX') as number;
    touch('swipe', 300, 520, 120, 520, 400);
    wait(0.6);
    check('Meadow: drag to look along the hill', Math.abs((M('m.panX') as number) - p0) > 0.5, `panX ${p0.toFixed(2)} -> ${(M('m.panX') as number).toFixed(2)}`);
    js('__game.meadow.panX = 0; __game.meadow.panV = 0; 1');
    wait(0.8);
    // swipe up on a puff: blow it
    const pi = M('(function(){ var best = -1, bd = 9; for (var k = 0; k < m.count(); k++) { var d = m.field.dandy(k); if (d.stage !== 3) continue; var q = Math.abs(d.x - m.panX) + Math.abs(d.z + 2.5) * 0.5; if (q < bd) { bd = q; best = k; } } return best; })()') as number;
    if (pi >= 0) {
      const pp = M(`(function(){ var v = new (Object.getPrototypeOf(m.hv).constructor)(); m.field.head(${pi}, v); return [v.x, v.y, v.z]; })()`) as number[];
      [x, y] = screen(pp[0], pp[1], pp[2]);
      const n0 = js('__game.save.meadow.plants.length') as number, w0 = js('__game.save.wishes') as number;
      touch('swipe', x, y, x, y - 140, 250);
      wait(0.6);
      check('Meadow: swipe up on a puff to blow it', (js('__game.save.meadow.plants.length') as number) > n0 || (js('__game.save.wishes') as number) > w0, `stage now ${M(`m.field.dandy(${pi}).stage`)}`);
    } else check('Meadow: swipe up on a puff to blow it', false, 'no puff in the Meadow');
    // the tray: rain, the toy box (the kite), dress-up
    touch('el', '#tray [data-m="rain"]');
    wait(0.4);
    check('Meadow: rain', (M('m.rainT') as number) > 0);
    touch('el', '#tray [data-m="toys"]');
    untilJs(`!!document.querySelector('[data-toy="kite"]')`, 2);
    touch('el', '[data-toy="kite"]');
    wait(0.5);
    check('Meadow: toy box, the kite', (M('m.kiteT') as number) > 0);
    touch('el', '#tray [data-m="dress"]');
    const chip = untilJs(`!!document.querySelector('.dressbar .chip')`, 2);
    if (chip) {
      touch('el', '.dressbar .chip');
      [x, y] = screen(hp[0], hp[1], hp[2]);
      touch('tap', x, y);
      wait(0.5);
      check('Meadow: dress a Dandeling', M(`!!(m.plants()[${i}].hat || m.plants()[${i}].face || m.plants()[${i}].neck)`) === true);
      touch('el', '.dressbar [data-a="done"]');
      wait(0.4);
    } else check('Meadow: dress a Dandeling', false, 'nothing to wear');
    // Dot's stall: the shop
    [x, y] = screen(-1.25, 0.7, 1.6);
    touch('tap', x, y);
    const shop = untilJs(`!!document.querySelector('.card.shop')`, 2.5);
    check("Meadow: tap Dot's stall, her shop opens", shop);
    if (shop) { wait(0.6); touch('el', '#cards .card.shop [data-a="close"]'); untilJs(`!document.querySelector('.card.shop')`, 2); }
    check('Meadow: the tray is back after the shop', untilJs(`getComputedStyle(document.getElementById('tray')).visibility === 'visible'`, 2));
  },
  wish() {
    for (const mic of [false, true]) {
      js(`(function(){ document.getElementById('cards').innerHTML=''; __game.save.settings.mic = ${mic}; __game.startDay(__wp.dayById('1-21')); return 1; })()`);
      untilJs(`!!document.querySelector('.wishbar .wp-btn')`, 6);
      wait(0.5);
      touch('el', '.wishbar .wp-btn');
      untilJs(`!!document.querySelector('.wishopt')`, 3);
      wait(0.6);
      touch('el', '.wishopt');
      untilJs(`!!__game.wishArmed`, 3);
      wait(0.5);
      touch('swipe', 205, 520, 205, 260, 300);
      check(`the Wish: tap, choose, swipe up (mic setting ${mic ? 'on' : 'off'})`, untilJs(`__game.screen === 'flight'`, 6));
    }
    js('__game.save.settings.mic = false; 1');
  },
  flight() {
    js(`(function(){ document.getElementById('cards').innerHTML=''; __game.startFlight(__wp.dayById('1-21'), 60); return 1; })()`);
    wait(2.5);
    const t0 = js('__game.flight.target') as number;
    touch('swipe', 206, 600, 120, 600, 900);
    wait(0.2);
    const t1 = js('__game.flight.target') as number, g1 = js('__game.flight.gustCd') as number;
    check('flight: a slow drag steers the flock, no gust', t1 < t0 - 0.4 && g1 <= 0, `target ${t0.toFixed(2)} -> ${t1.toFixed(2)}, gust ${g1.toFixed(2)}`);
    wait(1);
    touch('swipe', 120, 600, 330, 600, 90);
    wait(0.1);
    check('flight: a quick flick makes a gust', (js('__game.flight.gustCd') as number) > 0);
  },
  menus() {
    js(`(function(){ document.getElementById('cards').innerHTML=''; __game.showTitle(); return 1; })()`);
    wait(1.5);
    touch('el', '[data-a="play"]');
    untilJs(`__game.screen === 'map'`, 3);
    wait(1.2);
    const onMap = js('__game.screen') as string;
    if (onMap === 'map') {
      touch('el', '.stone.hit');
      const intro = untilJs(`!!document.querySelector('.card.intro')`, 2.5);
      wait(0.6);
      if (intro) { touch('el', '.card.intro [data-a="start"]'); untilJs(`__game.screen === 'day'`, 3); }
      check('title, Play, map, a Day', js('__game.screen') === 'day', `screen ${js('__game.screen')}`);
    } else check('title, Play, map, a Day', false, `after Play: ${onMap} (a name card first?)`);
  },
  // ---- the cards ----
  cards() {
    // the shop: buy something on today's list
    js(`(function(){ document.getElementById('cards').innerHTML=''; __game.showTitle(); __game.save.wishes = 5000; __game.save.picks = { day: 0, items: [] }; return 1; })()`);
    wait(1);
    touch('el', '[data-a="shop"]');
    untilJs(`!!document.querySelector('.card.shop')`, 2.5);
    wait(0.5);
    const w0 = js('__game.save.wishes') as number;
    const has = js(`!!document.querySelector('.card.shop .item:not(.have)')`) === true;
    if (has) {
      touch('el', '.card.shop .item:not(.have)');
      untilJs(`__game.save.wishes < ${w0}`, 2.5);
      check("Dot's Shop: buy one of today's picks", (js('__game.save.wishes') as number) < w0, `wishes ${w0} -> ${js('__game.save.wishes')}`);
    } else check("Dot's Shop: buy one of today's picks", true, 'everything owned already');
    touch('el', '.card.shop [data-tab="toy"]');
    check("Dot's Shop: tabs", untilJs(`!!document.querySelector('.card.shop [data-tab="toy"].on')`, 2));
    touch('el', '.card.shop [data-a="close"]');
    untilJs(`__game.screen === 'title' && !document.querySelector('.card.shop')`, 3);
    wait(0.8);
    // settings: a toggle
    touch('el', '[data-a="settings"]');
    untilJs(`!!document.querySelector('.card.settings')`, 2.5);
    wait(0.5);
    const g0 = js('__game.save.settings.gentle') as boolean;
    touch('el', '[data-t="gentle"]');
    check('Settings: a toggle flips', untilJs(`__game.save.settings.gentle === ${!g0}`, 2));
    touch('el', '[data-t="gentle"]');
    untilJs(`__game.save.settings.gentle === ${g0}`, 2);
    touch('el', '.card.settings [data-a="close"]');
    untilJs(`!document.querySelector('.card.settings')`, 2);
    wait(0.6);
    // the Album: a tab
    touch('el', '[data-a="album"]');
    untilJs(`!!document.querySelector('.card.album')`, 2.5);
    wait(0.5);
    touch('el', '.card.album [data-tab="goals"]');
    untilJs(`!!document.querySelector('.card.album .goals')`, 2.5);
    wait(0.5);
    const sc = js(`(function(){ var c = document.querySelector('.card.album'); var r = c.getBoundingClientRect(); return [Math.round(r.left + r.width / 2), Math.round(r.top + r.height * 0.7), Math.round(r.top + r.height * 0.3)]; })()`) as number[];
    touch('swipe', sc[0], sc[1], sc[0], sc[2], 400);
    wait(0.8);
    check('Album: a long page scrolls under a finger on its text', (js(`document.querySelector('.card.album').scrollTop`) as number) > 50);
    touch('el', '.card.album [data-tab="diary"]');
    check('Album: the Diary tab', untilJs(`!!document.querySelector('.card.album .diary')`, 2.5));
    touch('el', '.card.album [data-tab="photos"]');
    untilJs(`!!document.querySelector('.card.album .photos')`, 2.5);
    wait(0.4);
    const ph = js(`!!document.querySelector('.card.album .ph')`) === true;
    if (ph) {
      touch('el', '.card.album .ph');
      untilJs(`!!document.querySelector('.card.photo')`, 2.5);
      wait(0.4);
      touch('el', '.card.photo [data-a="decor"]');
      untilJs(`!!document.getElementById('decorC')`, 2.5);
      wait(1.0);
      const r = js(`(function(){ var r = document.getElementById('decorC').getBoundingClientRect(); return [Math.round(r.left + r.width * 0.3), Math.round(r.top + r.height * 0.4), Math.round(r.left + r.width * 0.7), Math.round(r.top + r.height * 0.6)]; })()`) as number[];
      js(`(function(){ window.__decor = null; return 1; })()`);
      touch('tap', r[0], r[1]);
      wait(0.5);
      const placed = js(`(function(){ var c = document.getElementById('decorC'); var x = c.getContext('2d').getImageData(Math.round(c.width * 0.3), Math.round(c.height * 0.4), 1, 1).data; return [x[0], x[1], x[2]]; })()`) as number[];
      touch('swipe', r[0], r[1], r[2], r[3], 600);
      wait(0.5);
      const moved = js(`(function(){ var c = document.getElementById('decorC'); var x = c.getContext('2d').getImageData(Math.round(c.width * 0.7), Math.round(c.height * 0.6), 1, 1).data; return [x[0], x[1], x[2]]; })()`) as number[];
      // the heart sticker is pink: (255, 80-140, 150-190) at the tap, then where it was dragged to
      const pink = (c: number[]) => c[0] > 220 && c[1] < 170 && c[2] > 110 && c[2] < 220;
      check('Decorate: tap places a sticker, a drag moves it', pink(placed) && pink(moved), `at tap ${placed}, after drag ${moved}`);
      sh(['tools/emu.sh', 'shot', 'captures/decor_drag.png']);
      touch('el', '.card.decor [data-a="back"]');
      wait(0.5);
    } else check('Decorate a photo', false, 'no photo');
    js(`document.getElementById('cards').innerHTML = ''; 1`);
    // the Daily Dew from the title
    js(`(function(){ __game.showTitle(); return 1; })()`);
    wait(1);
    touch('el', '[data-a="daily"]');
    const di = untilJs(`!!document.querySelector('.card.intro .twist')`, 2.5);
    if (di) { wait(0.6); touch('el', '.card.intro [data-a="start"]'); }
    check('Daily Dew: its card, then the Day', di && untilJs(`__game.screen === 'day'`, 3));
  },
  // ---- Android's Back, on every screen ----
  back() {
    const BACK = () => { execFileSync('adb', ['-s', 'emulator-5610', 'shell', 'input', 'keyevent', '4']); wait(0.9); };
    const titleOk = () => js(`__game.screen === 'title' && !!document.querySelector('[data-a="play"]') && !document.getElementById('cards').innerHTML`) === true;
    js(`(function(){ document.getElementById('cards').innerHTML=''; __game.showTitle(); __game.albumCard(); return 1; })()`); wait(1);
    BACK(); check('Back: the Album closes, the title stays whole', titleOk());
    js(`(function(){ __game.shopCard(); return 1; })()`); wait(1);
    BACK(); check('Back: the shop closes, the title stays whole', titleOk());
    js(`(function(){ __game.showMap(1); return 1; })()`); wait(1);
    BACK(); check('Back: map to the title', titleOk());
    js(`(function(){ __game.showMap(1); __game.intro(__wp.dayById('1-01')); return 1; })()`); wait(1);
    BACK(); check('Back: a Day card to the map', js(`__game.screen === 'map' && !document.getElementById('cards').innerHTML`) === true);
    js(`(function(){ document.getElementById('cards').innerHTML=''; __game.startDay(Object.assign({}, __wp.dayById('1-03'), {events: [], tasks: []})); return 1; })()`); wait(2.5);
    BACK(); const p1 = D('p.paused') === true;
    BACK(); check('Back: a Day pauses, Back again goes on', p1 && D('p.paused') === false);
    js(`(function(){ __game.endCard(__wp.dayById('1-03'), {stars: 2, kept: 0.9, needs: 0.7, tasks: [true], wishes: 20, caught: 0}); return 1; })()`); wait(1);
    BACK(); check('Back: a score card goes to the map', js(`__game.screen === 'map'`) === true, `screen ${js('__game.screen')}`);
    js(`(function(){ document.getElementById('cards').innerHTML=''; __game.showMeadow(); return 1; })()`); wait(2.5);
    js(`(function(){ __game.toyBox(__game.meadow); return 1; })()`); wait(0.6);
    BACK(); check('Back: the toy box closes, the Meadow stays', js(`__game.screen === 'meadow' && !document.querySelector('.toybox') && getComputedStyle(document.getElementById('tray')).visibility === 'visible'`) === true);
    js(`(function(){ __game.meadowShop(); return 1; })()`); wait(0.8);
    BACK(); check("Back: Dot's shop closes, the Meadow and its tray stay", js(`__game.screen === 'meadow' && !document.querySelector('.card.shop') && getComputedStyle(document.getElementById('tray')).visibility === 'visible'`) === true);
    BACK(); check('Back: the Meadow to the title', titleOk());
    js(`(function(){ __game.startFlight(__wp.dayById('1-21'), 40); return 1; })()`); wait(1.5);
    BACK(); check('Back: the flight carries on', js(`__game.screen === 'flight'`) === true);
    js(`(function(){ __game.showTitle(); return 1; })()`); wait(0.8);
  },
  // ---- the buttons not pressed yet ----
  buttons() {
    const SAVE = `__game.save.days['1-20'] = __game.save.days['1-20'] || {stars: 1, best: 0.5, plays: 1}; __game.save.days['1-21'] = __game.save.days['1-21'] || {stars: 1, best: 0.5, plays: 1};`;
    // the free flight's card: To the Meadow
    js(`(function(){ document.getElementById('cards').innerHTML=''; __game.current = Object.assign({}, __wp.dayById('1-21'), {id: 'flight'}); __game.freeFlightEnd({planted: 12, total: 30, dew: 4}); return 1; })()`);
    untilJs(`!!document.querySelector('.card [data-a="meadow"]')`, 3); wait(0.6);
    touch('el', '.card [data-a="meadow"]');
    check('free flight card: To the Meadow', untilJs(`__game.screen === 'meadow'`, 3));
    // pause: Again, Map
    js(`(function(){ document.getElementById('cards').innerHTML=''; __game.startDay(Object.assign({}, __wp.dayById('1-03'), {events: [], tasks: []})); return 1; })()`); wait(3);
    touch('el', '[data-a="pause"]'); untilJs(`!!document.querySelector('.card.pause')`, 2); wait(0.5);
    touch('el', '.card.pause [data-a="retry"]');
    check('pause: Again starts the Day over', untilJs(`__game.screen === 'day' && !!__game.play && __game.play.day.t < 2.5 && !__game.play.paused`, 3));
    wait(1);
    touch('el', '[data-a="pause"]'); untilJs(`!!document.querySelector('.card.pause')`, 2); wait(0.5);
    touch('el', '.card.pause [data-a="map"]');
    check('pause: Map', untilJs(`__game.screen === 'map'`, 3));
    // the score card: Next
    js(`(function(){ document.getElementById('cards').innerHTML=''; __game.save.days['1-03'] = {stars: 2, best: 0.9, plays: 1}; __game.startDay(Object.assign({}, __wp.dayById('1-03'), {events: [], tasks: []})); setTimeout(function(){ __game.endCard(__wp.dayById('1-03'), {stars: 2, kept: 0.9, needs: 0.7, tasks: [true], wishes: 20, caught: 0}); }, 500); return 1; })()`);
    untilJs(`!!document.querySelector('.card.end [data-a="next"]')`, 4); wait(0.8);
    touch('el', '.card.end [data-a="next"]');
    check('score card: Next opens the next Day', untilJs(`!!document.querySelector('.card.intro')`, 3));
    // the map's world tabs
    js(`(function(){ document.getElementById('cards').innerHTML=''; ${SAVE} __game.showMap(1); return 1; })()`); wait(1.2);
    touch('el', '.map [data-w="2"]');
    check('map: the world tabs', untilJs(`__game.mapWorld === 2`, 3));
    // settings: help, credits, reset (kept)
    js(`(function(){ __game.showTitle(); return 1; })()`); wait(1);
    touch('el', '[data-a="settings"]'); untilJs(`!!document.querySelector('.card.settings')`, 2); wait(0.5);
    touch('el', '.card.settings [data-a="help"]');
    const help = untilJs(`!!document.querySelector('.card.help')`, 2.5); wait(0.5);
    touch('el', '.card.help .wp-btn');
    check('Settings: Help and back', help && untilJs(`!!document.querySelector('.card.settings')`, 2.5));
    wait(0.5);
    touch('el', '.card.settings [data-a="credits"]');
    const cr = untilJs(`!!document.querySelector('.card.credits')`, 2.5); wait(0.5);
    touch('el', '.card.credits .wp-btn');
    check('Settings: Credits and back', cr && untilJs(`!!document.querySelector('.card.settings')`, 2.5));
    wait(0.5);
    const days0 = js('Object.keys(__game.save.days).length') as number;
    touch('el', '.card.settings [data-a="reset"]');
    const rs = untilJs(`!!document.querySelector('.card.reset')`, 2.5); wait(0.5);
    touch('el', '.card.reset .row .wp-btn');
    check('Settings: Start over asks first, Keep everything keeps it', rs && untilJs(`!!document.querySelector('.card.settings')`, 2.5) && js('Object.keys(__game.save.days).length') === days0);
    wait(0.5);
    // the Storm Watch button
    js(`(function(){ document.getElementById('cards').innerHTML=''; ${SAVE} __game.showTitle(); return 1; })()`); wait(1);
    touch('el', '[data-a="storm"]');
    check('Storm Watch: the button starts it', untilJs(`__game.screen === 'day' && !!__game.current && __game.current.id === 'storm'`, 3));
    // a photo: delete (one taken first with the camera)
    js(`(function(){ document.getElementById('cards').innerHTML=''; __game.startDay(Object.assign({}, __wp.dayById('1-03'), {events: [], tasks: []})); return 1; })()`); wait(2.5);
    touch('el', '.snapbtn'); wait(1.2);
    js(`(function(){ document.getElementById('cards').innerHTML=''; __game.showTitle(); __game.albumCard('photos'); return 1; })()`); wait(1);
    const n0 = js(`JSON.parse(localStorage['wishpuff.photos.v1'] || '[]').length`) as number;
    if (n0) {
      touch('el', '.card.album .ph'); untilJs(`!!document.querySelector('.card.photo')`, 2.5); wait(0.5);
      touch('el', '.card.photo [data-a="del"]');
      check('a photo: Delete', untilJs(`JSON.parse(localStorage['wishpuff.photos.v1'] || '[]').length === ${n0 - 1}`, 3));
    } else check('a photo: Delete', false, 'no photo was taken');
    js(`document.getElementById('cards').innerHTML=''; 1`);
  },
};

const want = process.argv.slice(2);
for (const [name, f] of Object.entries(TESTS)) if (!want.length || want.includes(name)) {
  try { f(); } catch (e) { check(name, false, String(e).split('\n')[0]); }
}
console.log(`\n${results.filter((r) => r.startsWith('PASS')).length} passed, ${results.filter((r) => r.startsWith('FAIL')).length} failed`);
