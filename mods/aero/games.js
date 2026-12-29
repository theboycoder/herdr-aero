// The pet's games, without any drawing: a game is a plain value and step() moves it on. x and y are px on the toy's screen, 284 x 260, under a bar of 34.
export const W = 284, H = 260, TOP = 34, FLOOR = 250, ME = 51; // ME: where the pet stands in Hop
/** What it's called, and what to do. */
export const GAMES = { hop: ["Hop", "Click to hop, twice to hop higher"], catch: ["Catch", "Move to catch. Dodge the weeds!"], pop: ["Pop", "Pop the bubbles, not the weeds!"], pairs: ["Pairs", "Find two of the same"] };
export const DECK = ["tulip", "rose", "sunflower", "lily", "mushroom", "candy", "crystal", "lavender", "hydrangea", "rainbow"], IN_WAY = ["cactus", "mushroom", "pot"];

export function start(kind, rand = Math.random) {
  const g = { kind, t: 0, score: 0, hearts: 3, hurt: 0, things: [], marks: [], next: 0.7, id: 0, over: false, x: W / 2, y: 0, v: 0, hops: 0, gone: 0 }, mix = (list) => list.map((k) => [rand(), k]).sort((a, b) => a[0] - b[0]).map(([, k]) => k);
  if (kind === "pairs") { const six = mix(DECK).slice(0, 6); g.cards = mix([...six, ...six]).map((k) => ({ k, up: false, done: false })); }
  return g;
}
const hurt = (g, x, y) => { if (g.hurt > 0) return; g.hearts--; g.hurt = 1.1; g.marks.push({ t: 0, x, y, text: "ouch", bad: true }); if (g.hearts < 1) g.over = true; }, gain = (g, n, x, y) => { g.score += n; g.marks.push({ t: 0, x, y, text: `+${n}` }); };
const add = (g, thing) => g.things.push({ id: ++g.id, ...thing }), every = (g, from, least) => Math.max(least, from - g.t * 0.012);

const MOVES = {
  hop(g, dt, _x, rand) {
    const speed = Math.min(330, 150 + g.t * 4); g.gone += speed * dt; g.v -= 1500 * dt; g.y += g.v * dt; if (g.y <= 0) { g.y = 0; g.v = 0; g.hops = 0; }
    if ((g.next -= dt) <= 0) { if (rand() < 0.7) add(g, { k: IN_WAY[Math.floor(rand() * IN_WAY.length)], x: W + 30, bad: true }); else add(g, { k: "treat", x: W + 30, up: 66 }); g.next = every(g, 1.35, 0.8) + rand() * 0.6; }
    for (const o of g.things) { o.x -= speed * dt; const by = Math.abs(o.x - ME); if (o.bad) { if (by < 23 && g.y < 27) { if (!g.hurt) o.hit = true; hurt(g, ME, 130); } if (!o.past && o.x < ME - 26) { o.past = true; if (!o.hit) gain(g, 1, ME, 130); } } else if (by < 30 && Math.abs(g.y + 36 - o.up) < 34) { o.out = true; gain(g, 3, ME, 120); } }
    g.things = g.things.filter((o) => !o.out && o.x > -40);
  },
  catch(g, dt, x, rand) {
    g.x += (Math.max(30, Math.min(W - 30, x)) - g.x) * Math.min(1, dt * 16); const speed = Math.min(250, 95 + g.t * 3);
    if ((g.next -= dt) <= 0) { const r = rand(); add(g, { k: r < 0.24 ? "weed" : r < 0.29 ? "heart" : "treat", x: 26 + rand() * (W - 52), y: TOP - 20, bad: r < 0.24 }); g.next = every(g, 1.05, 0.44); }
    for (const o of g.things) { o.y += speed * dt; if (o.y > FLOOR - 74 && o.y < FLOOR - 24 && Math.abs(o.x - g.x) < 34) { o.out = true; if (o.bad) hurt(g, g.x, 150); else if (o.k === "heart" && g.hearts < 3) { g.hearts++; g.marks.push({ t: 0, x: o.x, y: 150, text: "+1 life" }); } else gain(g, o.k === "heart" ? 3 : 1, o.x, 150); } else if (o.y > FLOOR - 8) { o.out = true; if (o.k === "treat") hurt(g, o.x, 200); } }
    g.things = g.things.filter((o) => !o.out);
  },
  pop(g, dt, _x, rand) {
    const speed = Math.min(185, 58 + g.t * 2.4); if ((g.next -= dt) <= 0) { const r = rand(); add(g, { k: r < 0.22 ? "weed" : r < 0.36 ? "treat" : "", x: 30 + rand() * (W - 60), y: H + 26, r: 21 + rand() * 8, by: 0.8 + rand() * 0.45, bad: r < 0.22 }); g.next = every(g, 0.95, 0.3); }
    for (const o of g.things) { o.y -= speed * o.by * dt; if (o.y < TOP + 8) { o.out = true; if (!o.bad) hurt(g, o.x, 70); } } g.things = g.things.filter((o) => !o.out);
  },
  pairs(g, dt) { if (g.wait > 0 && (g.wait -= dt) <= 0) for (const c of g.cards) if (!c.done) c.up = false; },
};
/** Moves a game on by dt seconds. x is where the pointer is. */
export const step = (g, dt, x, rand = Math.random) => { if (g.over) return g; g.t += dt; g.hurt = Math.max(0, g.hurt - dt); g.marks = g.marks.filter((m) => (m.t += dt) < 0.8); MOVES[g.kind](g, dt, x, rand); return g; };
export const hop = (g) => { if (g.over || g.hops > 1) return; g.v = g.hops ? 400 : 470; g.hops++; };
export const pop = (g, id) => { const o = g.things.find((o) => o.id === id); if (!o || g.over) return; o.out = true; g.things = g.things.filter((x) => x !== o); if (o.bad) hurt(g, o.x, o.y); else gain(g, o.k ? 3 : 1, o.x, o.y); };
export const flip = (g, i) => { const c = g.cards[i]; if (g.over || g.wait > 0 || c.up) return; c.up = true; const two = g.cards.filter((c) => c.up && !c.done); if (two.length < 2) return; g.score++; if (two[0].k === two[1].k) { two.forEach((c) => { c.done = true; }); g.over = g.cards.every((c) => c.done); } else g.wait = 0.9; };
/** What a finished game leaves behind: fun, the best score (in Pairs fewer turns are better), and two treats for a new best. */
export const ends = (m, g) => { const best = m.best?.[g.kind], first = best === undefined, won = g.kind === "pairs" ? g.over && (first || g.score < best) : g.score > (best ?? 0); return { fun: g.kind === "pairs" ? 1.5 : Math.min(2, g.score / 8), won, more: won ? { best: { ...m.best, [g.kind]: g.score }, treats: Math.min(20, m.treats + 2) } : {} }; };
