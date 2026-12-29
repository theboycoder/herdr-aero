// The rules of the pet, the plants, the focus timer and the to-dos. No drawing here: everything is a plain value kept under one shared key.
import { setShared, shared } from "herdr";

export const PETS = { cat: ["Mittens", "meow!"], fish: ["Bubbles", "blub blub"], duck: ["Puddle", "quack!"], frog: ["Lily", "ribbit!"], ladybug: ["Dot", "bzz!"], sun: ["Sunny", "wheee!"], wizard: ["Wizzle", "abracadabra!"] }, KINDS = Object.keys(PETS);
export const COLORS = { own: null, lime: "#7fd62a", aqua: "#25c4d8", pink: "#ff6bb0", blue: "#3f8cf5", gold: "#ffc61f", violet: "#9b5cf2", orange: "#ff8a2a", red: "#f0364a", mint: "#3fd6a0", slate: "#7d8fb8" };
/** What it can wear: where it goes, and the level that unlocks it. */
export const CLOTHES = { bow: ["hat", 1], round: ["face", 1], party: ["hat", 2], scarf: ["neck", 3], propeller: ["hat", 4], flowers: ["hat", 5], shades: ["face", 6], beanie: ["hat", 7], phones: ["hat", 8], bowtie: ["neck", 9], hearts: ["face", 10], cowboy: ["hat", 11], bell: ["neck", 12], tophat: ["hat", 13], medal: ["neck", 14], crown: ["hat", 15] };
export const CALLED = { bow: "bow", round: "round glasses", party: "party hat", scarf: "scarf", propeller: "propeller cap", flowers: "flower crown", shades: "shades", beanie: "beanie", phones: "headphones", bowtie: "bow tie", hearts: "heart glasses", cowboy: "cowboy hat", bell: "bell collar", tophat: "top hat", medal: "medal", crown: "crown" };
export const PLACES = { meadow: 1, beach: 2, snow: 3, sea: 4, candy: 6, night: 8 }, SHELLS = { pink: "#ff6bb0", blue: "#3f8cf5", mint: "#3fd6a0", gold: "#ffc61f", violet: "#9b5cf2", ice: "#d8f0ff" };
/** Plants: minutes to grow, how often one comes up, and its name. */
export const PLANTS = { tulip: [25, 10, "Tulip"], daisy: [20, 10, "Daisy"], sunflower: [30, 10, "Sunflower"], mushroom: [30, 8, "Mushrooms"], bluebell: [35, 8, "Bluebell"], rose: [40, 6, "Rose"], cactus: [45, 6, "Cactus"], berries: [45, 5, "Strawberries"], candy: [60, 3, "Candy flower"], crystal: [75, 2, "Crystals"], rainbow: [90, 1, "Rainbow tree"], lavender: [30, 9, "Lavender"], hydrangea: [50, 5, "Hydrangea"], lily: [55, 4, "Lily"] };
/** The gardens: a name each. All have the same twelve places to plant, in three rows, the middle one half a step over. x, y of the roots and how big, in a 760 x 520 picture (art/garden-*.webp). */
export const GARDENS = { meadow: "Meadow", beach: "Beach", snow: "Snow", sea: "Undersea", candy: "Candy", night: "Night" };
export const SPOTS = [[190, 278, 0.86], [298, 278, 0.86], [407, 278, 0.86], [515, 278, 0.86], [232, 318, 0.94], [351, 318, 0.94], [470, 318, 0.94], [588, 318, 0.94], [150, 368, 1.04], [281, 368, 1.04], [412, 368, 1.04], [543, 368, 1.04]], WEEDS = [[52, 352], [716, 332], [60, 430]];
const HOUR = 3600000, THIRST = 5 * HOUR, WEED = 8 * HOUR;
export const any = (list) => list[Date.now() % list.length], level = (xp) => Math.floor((Math.sqrt(8 * xp + 1) + 1) / 2), starts = (l) => (l * (l - 1)) / 2; // a level takes one more finished agent than the last

/** A new plant. r, from 0 to 1, decides which. */
export function seed(now = Date.now(), r = Math.random()) { let left = r * Object.values(PLANTS).reduce((n, p) => n + p[1], 0); return { kind: Object.keys(PLANTS).find((k) => (left -= PLANTS[k][1]) < 0) ?? "tulip", min: 0, at: now }; }
/** The first version had a smiley, and one hat for every pet. */
const moved = (o) => { if (!o || !("hat" in o || o.pet === "smiley")) return o; const { hat, ...m } = o, pet = o.pet === "smiley" ? "sun" : o.pet, names = { ...o.names }; if (names.smiley) { names.sun = names.smiley; delete names.smiley; } return { ...m, pet, names, wear: hat && pet ? { [pet]: { hat: hat === "cap" ? "propeller" : hat } } : {} }; };
/** The second version had one garden, with plants anywhere. */
const plot = (place, at, plants = []) => ({ place, at, plants: Array.from({ length: 12 }, (_, i) => plants[i] ?? null) }), beds = (o) => { if (o?.gardens) return o; const { garden = [], ...m } = o ?? {}, now = Date.now(), names = Object.keys(GARDENS), gardens = []; for (let i = 0; i === 0 || i < garden.length; i += 12) gardens.push(plot(names[(i / 12) % names.length], now, garden.slice(i, i + 12).map((g) => ({ k: g.k, w: now })))); return { ...m, gardens }; };
export const me = () => ({ xp: 0, done: 0, treats: 3, food: 3, fun: 3, at: Date.now(), names: {}, color: {}, wear: {}, place: "meadow", shell: "pink", plant: null, found: {}, focus: null, len: 25, focused: 0, todos: [], ...beds(moved(shared("aero-buddy"))) });
export const keep = (more) => setShared("aero-buddy", { ...me(), ...more });
export const nameOf = (m) => m.names[m.pet] ?? PETS[m.pet]?.[0] ?? "egg", colorOf = (m, pet = m.pet) => m.color[pet] ?? "own";
export const wearing = (m) => Object.entries(m.wear[m.pet] ?? {}).filter(([slot, it]) => it && !(m.pet === "wizard" && slot === "hat")).map(([, it]) => it);
export const dress = (m, slot, item) => ({ wear: { ...m.wear, [m.pet]: { ...m.wear[m.pet], [slot]: item } } });
export const opens = (l) => [...Object.keys(CLOTHES).filter((c) => CLOTHES[c][1] === l).map((c) => CALLED[c]), ...Object.keys(PLACES).filter((p) => PLACES[p] === l).map((p) => `the ${p}`)];

/** Food and fun out of 5: one food goes every 3 hours, one fun every 4. */
export const needs = (m, now = Date.now()) => { const h = Math.max(0, now - m.at) / HOUR, left = (v, every) => Math.max(0, Math.min(5, v - h / every)); return { food: left(m.food, 3), fun: left(m.fun, 4) }; };
export const feed = (m, now) => { const n = needs(m, now); return m.treats < 1 ? "no treats left, my agents bring them" : n.food > 4.4 ? "so full" : { food: Math.min(5, n.food + 1.5), fun: n.fun, at: now, treats: m.treats - 1 }; };
export const cheer = (m, by, now) => { const n = needs(m, now); return { food: n.food, fun: Math.min(5, n.fun + by), at: now }; };
/** An agent finished: a treat, and one step to the next level. */
export const finished = (m, day) => ({ xp: m.xp + 1, done: m.done + 1, treats: Math.min(20, m.treats + 1), today: { day, n: (m.today?.day === day ? m.today.n : 0) + 1 } });

export const needed = (p) => PLANTS[p.kind][0], ripe = (p) => p.min >= needed(p), stage = (p) => `${p.kind}${ripe(p) ? "" : p.min * 2 >= needed(p) ? "-2" : "-1"}`;
/** Once a minute: a plant grows while agents work, and while you focus. Two windows open at once don't count it twice. */
export const minute = (m, working, now) => { const p = m.plant ?? seed(now), by = (working ? 1 : 0) + (focusing(m) ? 1 : 0); return !m.plant ? { plant: p } : by && now - p.at > 50000 ? { plant: { ...p, min: p.min + by, at: now } } : null; };

export const full = (g) => g.plants.every(Boolean), last = (m) => m.gardens[m.gardens.length - 1], near = (i) => { const r = Math.floor(i / 4), c = i % 4, over = r === 1 ? [c, c + 1] : [c - 1, c]; return [...[c - 1, c + 1].map((x) => [r, x]), ...[r - 1, r + 1].flatMap((y) => over.map((x) => [y, x]))].filter(([y, x]) => y >= 0 && y < 3 && x >= 0 && x < 4).map(([y, x]) => y * 4 + x); };
const put = (m, i, g) => ({ gardens: m.gardens.map((x, j) => (j === i ? { ...x, ...g } : x)) });
/** The ripe plant goes in the last garden, beside its own kind if it can, and a new one comes up. Null when that garden is full. */
export const picked = (m, now, r) => { const g = last(m), k = m.plant.kind, free = g.plants.flatMap((p, i) => (p ? [] : [i])), at = free.find((i) => near(i).some((n) => g.plants[n]?.k === k)) ?? free[0]; return at === undefined ? null : { ...put(m, m.gardens.length - 1, { plants: g.plants.map((p, i) => (i === at ? { k, w: now } : p)) }), found: { ...m.found, [k]: (m.found[k] ?? 0) + 1 }, plant: seed(now, r) }; };
/** A new garden, once the last one is full. */
export const another = (m, place, now) => (full(last(m)) ? { gardens: [...m.gardens, plot(place, now)] } : {});
/** Two places change over; an empty one works too. */
export const swap = (m, i, a, b) => put(m, i, { plants: m.gardens[i].plants.map((p, j, all) => (j === a ? all[b] : j === b ? all[a] : p)) });
export const thirsty = (p, now) => !!p && now - p.w > THIRST, dry = (g, now) => g.plants.filter((p) => thirsty(p, now)).length, weeds = (g, now) => Math.max(0, Math.min(WEEDS.length, Math.floor((now - (g.weeded ?? g.at)) / WEED)));
/** Water one, or pull a weed. When that leaves nothing to do, it's a treat, and five minutes for the plant that's growing. */
const tended = (m, i, g, now) => { const next = { ...m, ...put(m, i, g) }, it = next.gardens[i]; return { gardens: next.gardens, ...(!dry(it, now) && !weeds(it, now) && { treats: Math.min(20, m.treats + 1), ...(m.plant && { plant: { ...m.plant, min: m.plant.min + 5 } }) }) }; };
export const water = (m, i, at, now) => (thirsty(m.gardens[i].plants[at], now) ? tended(m, i, { plants: m.gardens[i].plants.map((p, j) => (j === at ? { ...p, w: now } : p)) }, now) : null);
export const weed = (m, i, now) => { const n = weeds(m.gardens[i], now); return n ? tended(m, i, { weeded: now - (n - 1) * WEED }, now) : null; };
/** The plant a point in the picture is on: the one whose middle is nearest, since tall ones overlap. Null for bare ground. */
export const plantAt = (g, x, y) => g.plants.map((p, i) => { const [sx, sy, k] = SPOTS[i]; return [p ? Math.max(Math.abs(x - sx) / (48 * k), Math.abs(y - (sy - 56 * k)) / (72 * k)) : 9, i]; }).filter(([d]) => d < 1).sort((a, b) => a[0] - b[0])[0]?.[1] ?? null;
/** Three or more of a kind side by side bring a butterfly. Gives back the middle place of each such patch. */
export const patches = (g) => { const seen = new Set(), out = []; g.plants.forEach((p, i) => { if (!p || seen.has(i)) return; const patch = [], todo = [i]; while (todo.length) { const at = todo.pop(); if (seen.has(at) || g.plants[at]?.k !== p.k) continue; seen.add(at); patch.push(at); todo.push(...near(at)); } if (patch.length > 2) out.push(patch.sort((a, b) => a - b)[patch.length >> 1]); }); return out; };

/** The focus timer. left is set while it's paused; rest is a break, which asks nothing of anyone. */
export const focusing = (m) => !!m.focus && !m.focus.rest && m.focus.left === undefined, timeLeft = (f, now) => Math.max(0, f.left ?? f.until - now);
export const begin = (min, now, more = {}) => ({ focus: { min, until: now + min * 60000, ...more } }), pause = (m, now) => ({ focus: { ...m.focus, left: timeLeft(m.focus, now) } }), resume = (m, now) => { const { left, ...f } = m.focus; return { focus: { ...f, until: now + left } }; };
export const longer = (m, by) => { const f = m.focus; return { focus: { ...f, min: f.min + by, until: f.until + by * 60000, ...(f.left !== undefined && { left: f.left + by * 60000 }) } }; };
export const focusOver = (m, day) => (m.focus.rest ? { focus: null } : { focus: null, ended: Date.now(), focused: m.focused + m.focus.min, sat: { day, n: (m.sat?.day === day ? m.sat.n : 0) + 1, min: (m.sat?.day === day ? m.sat.min : 0) + m.focus.min }, treats: Math.min(20, m.treats + 2), xp: m.xp + 1, plant: m.plant && { ...m.plant, min: m.plant.min + 5 } });

export const addTodo = (m, text) => { const t = text.replace(/\s+/g, " ").trim().slice(0, 200); return t ? { todos: [...m.todos, { id: Math.max(0, ...m.todos.map((x) => x.id)) + 1, t }].slice(-50) } : null; };
export const tick = (m, id) => { const now = m.todos.find((x) => x.id === id); return { todos: m.todos.map((x) => (x === now ? { ...x, done: !x.done, paid: true } : x)), treats: now.done || now.paid ? m.treats : Math.min(20, m.treats + 1) }; }; // one treat a task, however often it's ticked
