// What every part of Aero is drawn with: glass, name pills, round buttons, and what an agent is called.
import { Background, PathBuilder, div, image, svg } from "gpui-kit";
import { h_flex } from "gpui-base";
import { agents, terminals } from "herdr";

export const INK = "#0c3454", art = (name) => image(`mods/aero/${name}.png`), stop = (_e, cx) => cx.stop_propagation();
export const GEL = { sky: ["#8fdcff", "#1b83dd"], leaf: ["#c4f46a", "#2f9f17"], sun: ["#ffe07a", "#f0720e"], rose: ["#ffb3a0", "#d0230f"], ice: ["#ffffffd9", "#d9f1ff99"] };
export const SAY = { working: "working", blocked: "needs you", done: "done", idle: "idle" };
export const COLORS = { lime: ["#d3f98a", "#4ba816"], aqua: ["#a5f4ff", "#12a3c4"], pink: ["#ffb8dc", "#e02f86"], blue: ["#a9d2ff", "#2b72dd"], yellow: ["#fff0a0", "#dba20c"], violet: ["#dcc2ff", "#7d3fdc"], orange: ["#ffd9a8", "#ea7a1a"], red: ["#ffb9ae", "#dc3524"] }, NAMES = Object.keys(COLORS);

// Boxes here only fill with one color, so glass is painted as a shape of its own: that needs its size in px.
const box = (w, h, top, end = top) => { const p = PathBuilder.fill().move_to(top, 0).line_to(w - top, 0); if (top) p.arc_to(top, top, 0, false, true, w, top); p.line_to(w, h - end); if (end) p.arc_to(end, end, 0, false, true, w - end, h); p.line_to(end, h); if (end) p.arc_to(end, end, 0, false, true, 0, h - end); p.line_to(0, top); if (top) p.arc_to(top, top, 0, false, true, top, 0); return p.close().build(); };
const paint = (path, from, to, x, y, w, h) => globalThis.window.paint_path(path, Background.linear_gradient(180, from, to)).absolute().left(x).top(y).w(w).h(h);
/** Glass: a color that deepens downward, and a light along its upper half. */
export const glass = (el, [w, h, top, end = top], [from, to], shine = "#ffffffcc") => { const g = Math.max(0, top - 2), half = Math.round(h * 0.46); return el.relative().child(paint(box(w, h, top, end), from, to, 0, 0, w, h)).child(paint(box(w - 4, half, Math.min(g, half), Math.min(g, half / 3)), shine, "#ffffff26", 2, 1.5, w - 4, half)); };
/** A glossy pill with words on it. */
export const pill = (id, text, act, colors, w = 112, h = 28) => glass(h_flex().id(id).flex_none().w(w).h(h).px(10).rounded(h / 2).items_center().justify_center().cursor_pointer().shadow_sm().hover((s) => s.shadow_lg().opacity(0.82)), [w, h, h / 2], colors)
  .text_size(h < 25 ? 11 : 12).font_weight(700).text_color(colors === GEL.ice ? INK : "#ffffff").on_mouse_down("left", stop).on_click(act).child(div().relative().min_w(0).truncate().child(text));
export const label = (text, colors, w = 112) => glass(h_flex().w(w).h(22).mt(3).px(9).rounded(11).items_center().justify_center().shadow_sm(), [w, 22, 11], colors).text_size(11).font_weight(700).text_color(INK).child(div().relative().min_w(0).truncate().child(text));
export const program = (p, size) => (p?.icon ? (p.tint ? svg(p.icon).text_color(INK) : image(p.icon)) : div()).size(size);
/** A round glass clock face with a ring that empties. left goes from 1, all of it, to 0. */
export const dial = (size, left, colors, inside) => {
  const c = size / 2, out = c - size * 0.05, thick = size * 0.1, mid = out - thick / 2, turn = Math.min(0.992, Math.max(0, left)), at = (r, t) => [c + r * Math.sin(t * 6.28318), c - r * Math.cos(t * 6.28318)], own = (p, a, b) => paint(p, a, b, 0, 0, size, size);
  const ring = () => { const hole = mid - thick / 2, a = at(out, 0); return PathBuilder.fill().move_to(...a).arc_to(out, out, 0, false, true, ...at(out, turn / 2)).arc_to(out, out, 0, false, true, ...at(out, turn)).arc_to(thick / 2, thick / 2, 0, false, true, ...at(hole, turn)).arc_to(hole, hole, 0, false, false, ...at(hole, turn / 2)).arc_to(hole, hole, 0, false, false, ...at(hole, 0)).arc_to(thick / 2, thick / 2, 0, false, true, ...a).close().build(); };
  const marks = () => { const p = PathBuilder.stroke(Math.max(1, size / 110)); for (let i = 0; i < 60; i += size < 60 ? 15 : 5) p.move_to(...at(out - thick * 0.72, i / 60)).line_to(...at(out - thick * 0.28, i / 60)); return p.build(); };
  return div().relative().flex_none().size(size).rounded(c).shadow_md().child(own(box(size, size, c), "#ffffff", "#a9d8f2")).child(own(PathBuilder.fill().move_to(...at(out, 0)).arc_to(out, out, 0, false, true, ...at(out, 0.5)).arc_to(out, out, 0, false, true, ...at(out, 0)).close().build(), "#c3dff0", "#dff0fa")).when(turn > 0.002, (el) => el.child(own(ring(), ...colors))).child(own(marks(), "#0c345466", "#0c345466"))
    .child(own(PathBuilder.fill().move_to(...at(out - thick, 0)).arc_to(out - thick, out - thick, 0, false, true, ...at(out - thick, 0.5)).arc_to(out - thick, out - thick, 0, false, true, ...at(out - thick, 0)).close().build(), "#ffffff", "#e6f5fd")).child(div().absolute().left(0).top(0).size(size).flex().flex_col().items_center().justify_center().text_color(INK).child(inside));
};
/** A small button inside a list: outlined, and it fills with blue under the pointer. */
export const tiny = (id, text, act) => div().id(id).flex_none().h(24).px(10).rounded(12).border_1().border_color("#62b2e8").bg("#ffffff").flex().items_center().justify_center().text_size(11.5).font_weight(700).text_color("#145a96").cursor_pointer().hover((s) => s.bg("#1f7fd4").border_color("#1f7fd4").text_color("#ffffff")).on_mouse_down("left", stop).on_click((e, cx) => { stop(e, cx); act(e, cx); }).child(text);

export const button = (id, name, label, act, size = 20) => div().id(id).relative().size(size).flex_none().cursor_pointer().tooltip(label).accessibility_label(label).hover((s) => s.opacity(0.8)).on_mouse_down("left", stop).on_click(act).child(art(name).size(size));

/** A round glass button with one of Herdr's own icons. */
export const tool = (id, icon, tip, act, on = false) => glass(div().id(id).size(28).rounded(14).flex_none().flex().items_center().justify_center().cursor_pointer().tooltip(tip).accessibility_label(tip).shadow_sm().hover((s) => s.opacity(0.85)), [28, 28, 14], on ? GEL.leaf : GEL.ice).on_mouse_down("left", stop).on_click(act).child(svg(`mods/workspace-chrome/${icon}.svg`).size(14).relative().text_color(on ? "#ffffff" : INK));

/** What to call an agent. shared: another one is in the same tab, so it goes by its program. */
export const called = (a, shared) => a.pane_name ?? (shared ? a.program.name : a.tab_name.length > 2 ? a.tab_name : a.space_name);
export const names = (list) => (a) => called(a, list.some((b) => b.address !== a.address && b.tab === a.tab));
/** A group and a color are labels on the terminal itself, so they last as long as it does and every Herdr window sees them. */
let asked = null; const live = () => (asked ??= (Promise.resolve().then(() => { asked = null; }), new Map(terminals().map((t) => [t.address, t])))); // asked once per drawing: every look costs a copy of the whole list
export const labels = (address) => live().get(address)?.labels ?? {};
export const colorOf = (address) => { const own = labels(address)["aero.color"]; return COLORS[own] ? own : NAMES[parseInt(address.replace(/^.*?t/, ""), 36) % NAMES.length || 0]; }; // the next agent gets the next color
export const crewOf = (address) => labels(address)["aero.crew"] || null, leads = (address) => labels(address)["aero.lead"] === "1";
/** Every agent, and the helpers they started with `hc run`. Herdr lists only the ones with a window of their own; the rest are here with sub: true. */
export function everyone(list = agents(), all = [...live().values()]) { const have = new Set(list.map((a) => a.address)); return list.concat(all.filter((t) => t.parent && t.status && t.state === "live" && !have.has(t.address)).map((t) => ({ address: t.address, status: t.status, program: t.program, title: t.title ?? "", since: t.status_ms ?? t.created_ms ?? null, tab: t.address, tab_name: t.name ?? t.title ?? "", space: null, space_name: "", pane: "", sub: true }))); }
/** Which helpers stand beside which agent: the nearest one above them that has a place on the grass. */
export function helpers(list, all = [...live().values()]) { const up = new Map(all.map((t) => [t.address, t.parent])), stands = new Set(list.filter((a) => !a.sub).map((a) => a.address)), by = new Map(); for (const a of list) { if (!a.sub) continue; let p = up.get(a.address), n = 0; while (p && !stands.has(p) && n++ < 9) p = up.get(p); if (p && stands.has(p)) by.set(p, [...(by.get(p) ?? []), a]); } return by; }
/** What an agent is on, from its terminal's title, without the symbols programs put in front. */
export const task = (a) => { const raw = (a.title ?? "").trim(), t = raw.replace(/^[^\p{L}\p{N}"'(]+/u, "").trim(); return !t || t === a.address || t.toLowerCase() === a.program.name.toLowerCase() || /^[~/]/.test(raw) ? "" : t; };
export const ago = (since) => { const m = Math.floor((Date.now() - since) / 60000); return !since ? "" : m < 1 ? "just now" : m < 60 ? `${m} min` : m < 1440 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${Math.floor(m / 1440)} d`; };
