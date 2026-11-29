/**
 * The bot (TECH.md 4.7): plays a Day through the player's own actions, reacting to what it can see (telegraphs,
 * critters, needs) after a reaction time, with mistakes. "careful" is a good player; "novice" a slow, sloppy one.
 * tools/daycheck.ts runs both over every Day; the tests hold the results to the star bounds.
 */
import { Day, FLOWER_X, TAP_X, type DayDef, type Threat } from './day.ts';
import { rng } from './rng.ts';

export type Policy = 'careful' | 'novice';

export interface BotResult { id: string; stars: number; kept: number; needs: number; tasks: boolean[]; caught: number; lost: number }

export function playDay(def: DayDef, policy: Policy, seed = 1): BotResult {
  const day = new Day(def);
  const r = rng(seed * 7919 + def.seed);
  const careful = policy === 'careful';
  const react = careful ? 0.55 : 1.1;
  const slip = careful ? 0.04 : 0.28;
  /** when, before the hit, this player answers a telegraph (seconds; negative = too late), per threat */
  const lead = new Map<number, number>();
  const leadOf = (id: number) => {
    if (!lead.has(id)) lead.set(id, careful ? 0.35 + r() * 0.7 : -0.35 + r() * 1.25);
    return lead.get(id)!;
  };
  const ignores = new Set<number>();
  const seen = new Map<number, number>();     // threat id -> time first seen
  const handled = new Set<number>();
  let pour = 0;
  let petting = 0;
  let cupUntil = 0;
  let umbrellaUntil = 0;
  let catchCd = 0;
  let jarAt = -1;
  let blanketOn = false;
  const dt = 1 / 60;
  const has = (t: Parameters<Day['has']>[0]) => (t === 'jar' && noJar ? false : day.has(t));
  // the Day's tasks: a careful player works on them, a novice only by chance
  const task = (k: string) => def.tasks.find((t) => t.kind === k);
  const noJar = !!task('noJar');
  const wantWater = careful ? task('water')?.n ?? 0 : 0;
  const wantPet = careful ? task('pet')?.n ?? 0 : 0;
  const wantCatch = careful ? task('catch')?.n ?? 0 : 0;
  const wantFeed = careful && !!task('feed');
  while (!day.done) {
    const now = day.t;
    // look at the threats
    for (const th of day.threats) {
      if (th.phase === 'done' || th.t < 0) continue;
      if (!seen.has(th.id)) seen.set(th.id, now);
      if (now - seen.get(th.id)! < react * (0.8 + 0.6 * ((th.id * 0.618) % 1))) continue;
      if (!seen.has(-th.id)) { seen.set(-th.id, 1); if (r() < (careful ? 0.03 : 0.2)) ignores.add(th.id); }
      // a missed telegraph is noticed once it has been blowing seeds off a while (a person sees them fly)
      if (ignores.has(th.id)) { if (th.phase === 'act' && th.t > 3) ignores.delete(th.id); else continue; }
      if (handled.has(th.id) && th.kind !== 'aphids' && th.kind !== 'ants' && th.kind !== 'bird' && th.kind !== 'fly' && th.kind !== 'moths' && th.kind !== 'bee' && th.kind !== 'grasshopper') continue;
      act(th);
    }
    // needs
    if (pour > 0) { pour -= dt; day.pour({ x: day.potX, y: 0.7 }); if (pour <= 0) day.pour(null); }
    else if ((day.water < (careful ? 50 : 30) || ((day.counts.water ?? 0) < wantWater && day.water < 72 && day.t > 6)) && r() < dt * 3) pour = careful ? 2.2 : 3.5;
    if ((day.food < (careful ? 45 : 25) || (wantFeed && !day.counts.feed && day.t > 8)) && day.feedsLeft > 0 && r() < dt * 2) day.feed();
    if (careful && task('sing') && day.clock > 0.82 && !day.counts.sing && has('song')) day.sing();
    if (def.beam) {
      const beamX = 1.25 - 2.5 * day.clock;
      if (Math.abs(day.potX - beamX) > (careful ? 0.25 : 0.6)) day.dragPot(day.potX + Math.sign(beamX - day.potX) * dt * 1.5);
    }
    // calm moments: pet her gently (careful), the novice sometimes strokes too fast
    const busy = day.threats.some((t) => t.phase !== 'done' && t.t >= 0 && t.kind !== 'butterfly' && t.kind !== 'bee' && t.kind !== 'breeze' && t.kind !== 'fog' && t.kind !== 'ladyfriend' && t.kind !== 'worm' && t.kind !== 'hedgehog');
    const statik = day.threats.some((t) => t.kind === 'static' && t.phase === 'act');
    if (petting > 0) {
      petting -= dt;
      if (!statik) day.stroke(day.head.x + Math.sin(now * 2) * 0.3, day.head.y + 0.2, r() < slip * 0.05 ? 7 : 1.5, dt);
    } else if (!busy && (day.joy < 70 || (day.counts.pet ?? 0) < wantPet) && r() < dt * 0.6) petting = 1.5;
    // catch seeds in the air
    catchCd -= dt;
    if (catchCd <= 0) {
      const f = day.flyers.find((g) => g.alive && g.age > react && Math.abs(g.x) < 3);
      if (f && r() < (careful ? (wantCatch ? 0.85 : 0.55) : 0.2)) day.tap(f.x + (r() - 0.5) * 0.1, f.y + (r() - 0.5) * 0.1);
      catchCd = careful ? (wantCatch ? 0.3 : 0.5) : 1.4;
    }
    // let go of things that are no longer needed
    if (day.hands.side && now > cupUntil) day.cup(0);
    if (day.umbrella.on && now > umbrellaUntil) day.toggleUmbrella();
    if (day.jar.on && jarAt >= 0 && now - jarAt > 2.5 && !day.threats.some((t) => t.phase !== 'done' && blocksNeedJar(t))) { day.toggleJar(); jarAt = -1; }
    if (blanketOn && !day.threats.some((t) => (t.kind === 'frost' || t.kind === 'colddraft') && t.phase !== 'done')) { day.toggle('blanket'); blanketOn = false; }
    day.step(dt);
    day.out.length = 0;
  }
  const res = day.result();
  return { id: def.id, stars: res.stars, kept: res.kept, needs: res.needs, tasks: res.tasks, caught: day.caught, lost: day.lost };

  function blocksNeedJar(t: Threat): boolean {
    return t.kind === 'swirl' || t.kind === 'vacuum' || t.kind === 'snowslide' || (t.kind === 'gust' && t.phase === 'warn');
  }

  function act(th: Threat): void {
    if (r() < slip * 0.02) return; // a moment's distraction
    const sideways = (dur: number) => {
      const side = r() < (careful ? 0.03 : 0.15) ? -th.side : th.side;
      if (day.hands.stamina > 0.3 && (careful || r() < 0.7)) { day.cup(side); cupUntil = Math.max(cupUntil, day.t + dur); }
      else if (has('shield')) day.placeShield(th.side);
      else if (has('jar') && !day.jar.on) { day.toggleJar(); jarAt = day.t; }
    };
    switch (th.kind) {
      case 'gust':
        if (th.phase === 'warn' ? th.t > th.warn - leadOf(th.id) : th.t > -leadOf(th.id)) { handled.add(th.id); sideways(th.dur + 1.6); }
        break;
      case 'wind': case 'draft': case 'vacuum': case 'mower':
        if (th.kind === 'draft' && th.phase === 'act' && th.t > 0.4) { handled.add(th.id); day.tap(th.side < 0 ? -1.45 : 1.45, 2); break; }
        if (th.phase === 'warn' ? th.t > th.warn - leadOf(th.id) : th.t > -leadOf(th.id)) {
          if ((th.kind === 'vacuum' || th.kind === 'mower') && has('jar') && careful) { if (!day.jar.on) { day.toggleJar(); jarAt = day.t; } }
          else if (has('shield')) day.placeShield(th.kind === 'vacuum' ? th.side : th.side);
          else sideways(th.dur + 1);
          if (th.kind !== 'draft') handled.add(th.id);
        }
        break;
      case 'colddraft':
        if (th.phase === 'act' && th.t > 0.4) { handled.add(th.id); day.tap(1.8, 1.5); }
        break;
      case 'swirl': case 'snowslide':
        if (th.phase === 'warn' ? th.t > th.warn - leadOf(th.id) : th.t > -leadOf(th.id)) {
          handled.add(th.id);
          if (has('jar') && !day.jar.on) { day.toggleJar(); jarAt = day.t; }
          else day.doHuddle();
        }
        break;
      case 'kitten': case 'ball': case 'child':
        if (th.phase === 'warn' ? th.t > th.warn - leadOf(th.id) : th.t > -leadOf(th.id)) {
          handled.add(th.id);
          if (has('bubbles') && careful) day.bubbles();
          else sideways(2);
        }
        break;
      case 'sneeze':
        if (th.phase === 'warn' && th.t > th.warn - (careful ? 0.4 + leadOf(th.id) * 0.8 : leadOf(th.id) + 0.5)) { handled.add(th.id); if (has('tissue')) day.tissue(); }
        break;
      case 'rain': case 'downpour': case 'hail': case 'drips': case 'sprinkler': case 'acorn':
        if (th.kind === 'acorn' && th.phase === 'warn' && th.t > 0.3) { handled.add(th.id); day.tap(th.x, day.head.y + 1.2); break; }
        if (th.kind === 'sprinkler' && th.phase === 'act' && careful) { handled.add(th.id); day.tap(TAP_X, 0.3); break; }
        if (th.phase === 'act' || th.t > th.warn - 0.6) {
          handled.add(th.id);
          if (has('umbrella')) { if (!day.umbrella.on) day.toggleUmbrella(); umbrellaUntil = Math.max(umbrellaUntil, day.t + th.dur + 1); }
          else if (th.kind === 'hail' && has('jar') && !day.jar.on) { day.toggleJar(); jarAt = day.t; }
        }
        break;
      case 'thunder': case 'owl': case 'fireworks':
        if (th.phase === 'warn') {
          handled.add(th.id);
          if (has('song') && careful) day.sing();
          else petting = Math.max(petting, th.warn);
          if (th.kind === 'owl' && has('lantern') && !day.lantern) day.toggle('lantern');
        }
        break;
      case 'aphids': case 'ants':
        if (th.phase === 'act') {
          if (has('ladybug') && careful && !handled.has(th.id)) { handled.add(th.id); day.ladybug(); }
          else if (!th.saved && th.s > 0.1 && th.s < (careful ? 0.5 : 1.1) && r() < 0.05) day.tap(th.x, th.y);
        }
        break;
      case 'fly': case 'moths':
        if (th.kind === 'moths' && has('lantern') && !day.lantern) { day.toggle('lantern'); handled.add(th.id); break; }
        if (th.phase === 'act' && !th.landed && r() < 0.04) day.tap(th.x, th.y);
        break;
      case 'bird':
        if (th.phase === 'act' && Math.abs(th.x - day.potX) > 0.8 && r() < 0.05) day.tap(th.x, th.y);
        break;
      case 'bee':
        if (th.phase === 'act' && !th.saved && def.stage !== 'bloom' && r() < 0.03) day.tap(FLOWER_X, 0.6);
        break;
      case 'butterfly':
        // the photo task: a careful player takes it while the butterfly sits on her head
        if (careful && th.phase === 'act' && th.t > 4 && th.t < 8 && !day.counts.photo && def.tasks.some((t) => t.kind === 'photo')) day.photo();
        break;
      case 'grasshopper':
        if (th.phase === 'act' && th.t > 0.3 && th.t < 2.6 && r() < (careful ? 0.1 : 0.035)) day.tap(th.x, th.y);
        break;
      case 'frost':
        if (has('blanket') && !day.blanket) { day.toggle('blanket'); blanketOn = true; }
        else if (has('lantern') && !day.lantern) day.toggle('lantern');
        handled.add(th.id);
        break;
      case 'hiccups':
        if (th.phase === 'act' && pour <= 0) { pour = 1.2; handled.add(th.id); }
        break;
      case 'squirrel': case 'mouse': case 'snail': case 'caterpillar': case 'frog':
        if (th.phase === 'act' && r() < 0.03) day.tap(th.x, th.y);
        break;
      case 'pollen':
        if (th.phase === 'act' && has('umbrella') && careful && !day.umbrella.on) { day.toggleUmbrella(); umbrellaUntil = day.t + th.dur; }
        break;
      default:
        break;
    }
  }
}
