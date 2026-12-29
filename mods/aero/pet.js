// The rules of the pet, the plants, the focus timer and the to-dos. No drawing here: everything is a plain value kept under one shared key.
import { setShared, shared } from "herdr";

export const PETS = { cat: ["Mittens", "meow!"], fish: ["Bubbles", "blub blub"], duck: ["Puddle", "quack!"], frog: ["Lily", "ribbit!"], ladybug: ["Dot", "bzz!"], sun: ["Sunny", "wheee!"], wizard: ["Wizzle", "abracadabra!"] }, KINDS = Object.keys(PETS);
export const COLORS = { own: null, lime: "#7fd62a", aqua: "#25c4d8", pink: "#ff6bb0", blue: "#3f8cf5", gold: "#ffc61f", violet: "#9b5cf2", orange: "#ff8a2a", red: "#f0364a", mint: "#3fd6a0", slate: "#7d8fb8" };
/** What it can wear: where it goes, and the level that unlocks it. */
export const CLOTHES = { bow: ["hat", 1], round: ["face", 1], party: ["hat", 2], scarf: ["neck", 3], propeller: ["hat", 4], flowers: ["hat", 5], shades: ["face", 6], beanie: ["hat", 7], phones: ["hat", 8], bowtie: ["neck", 9], hearts: ["face", 10], cowboy: ["hat", 11], bell: ["neck", 12], tophat: ["hat", 13], medal: ["neck", 14], crown: ["hat", 15] };
export const CALLED = { bow: "bow", round: "round glasses", party: "party hat", scarf: "scarf", propeller: "propeller cap", flowers: "flower crown", shades: "shades", beanie: "beanie", phones: "headphones", bowtie: "bow tie", hearts: "heart glasses", cowboy: "cowboy hat", bell: "bell collar", tophat: "top hat", medal: "medal", crown: "crown" };
export const PLACES = { meadow: 1, beach: 2, snow: 3, sea: 4, candy: 6, night: 8 }, SHELLS = { pink: "#ff6bb0", blue: "#3f8cf5", mint: "#3fd6a0", gold: "#ffc61f", violet: "#9b5cf2", ice: "#d8f0ff" };
/** Plants: minutes to grow, how often one comes up, and its name. */
export const PLANTS = { tulip: [25, 10, "Tulip"], daisy: [20, 10, "Daisy"], sunflower: [30, 10, "Sunflower"], mushroom: [30, 8, "Mushrooms"], bluebell: [35, 8, "Bluebell"], rose: [40, 6, "Rose"], cactus: [45, 6, "Cactus"], berries: [45, 5, "Strawberries"], candy: [60, 3, "Candy flower"], crystal: [75, 2, "Crystals"], rainbow: [90, 1, "Rainbow tree"] };
const HOUR = 3600000, ROOM = 40; // how many plants the garden shows at once
export const any = (list) => list[Date.now() % list.length], level = (xp) => Math.floor((Math.sqrt(8 * xp + 1) + 1) / 2), starts = (l) => (l * (l - 1)) / 2; // a level takes one more finished agent than the last

/** A new plant. r, from 0 to 1, decides which. */
export function seed(now = Date.now(), r = Math.random()) { let left = r * Object.values(PLANTS).reduce((n, p) => n + p[1], 0); return { kind: Object.keys(PLANTS).find((k) => (left -= PLANTS[k][1]) < 0) ?? "tulip", min: 0, at: now }; }
/** The first version had a smiley, and one hat for every pet. */
const moved = (o) => { if (!o || !("hat" in o || o.pet === "smiley")) return o; const { hat, ...m } = o, pet = o.pet === "smiley" ? "sun" : o.pet, names = { ...o.names }; if (names.smiley) { names.sun = names.smiley; delete names.smiley; } return { ...m, pet, names, wear: hat && pet ? { [pet]: { hat: hat === "cap" ? "propeller" : hat } } : {} }; };
export const me = () => ({ xp: 0, done: 0, treats: 3, food: 3, fun: 3, at: Date.now(), names: {}, color: {}, wear: {}, place: "meadow", shell: "pink", plant: null, garden: [], found: {}, focus: null, focused: 0, todos: [], loud: false, ...moved(shared("aero-buddy")) });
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

export const needed = (p) => PLANTS[p.kind][0], ripe = (p) => p.min >= needed(p), stage = (p) => (ripe(p) ? p.kind : p.min * 3 >= needed(p) ? "bud" : "sprout");
/** Once a minute: a plant grows while agents work, and while you focus. Two windows open at once don't count it twice. */
export const minute = (m, working, now) => { const p = m.plant ?? seed(now), by = (working ? 1 : 0) + (m.focus ? 1 : 0); return !m.plant ? { plant: p } : by && now - p.at > 50000 ? { plant: { ...p, min: p.min + by, at: now } } : null; };
/** Into the garden with it, and a new one comes up. */
export const picked = (m, now, r) => { const k = m.plant.kind, i = m.done + m.garden.length * 7 + (m.found[k] ?? 0); return { garden: [...m.garden, { k, x: 0.06 + 0.8 * ((i * 0.618) % 1), y: (i * 0.377) % 1 }].slice(-ROOM), found: { ...m.found, [k]: (m.found[k] ?? 0) + 1 }, plant: seed(now, r) }; };
export const focusOver = (m) => ({ focus: null, focused: m.focused + m.focus.min, treats: Math.min(20, m.treats + 2), xp: m.xp + 1, plant: m.plant && { ...m.plant, min: m.plant.min + 5 } });

export const addTodo = (m, text) => { const t = text.replace(/\s+/g, " ").trim().slice(0, 200); return t ? { todos: [...m.todos, { id: Math.max(0, ...m.todos.map((x) => x.id)) + 1, t }].slice(-50) } : null; };
export const tick = (m, id) => { const now = m.todos.find((x) => x.id === id); return { todos: m.todos.map((x) => (x === now ? { ...x, done: !x.done, paid: true } : x)), treats: now.done || now.paid ? m.treats : Math.min(20, m.treats + 1) }; }; // one treat a task, however often it's ticked
