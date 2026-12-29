// What every part of Aero is drawn with: glass, name pills, round buttons, and what an agent is called.
import { Background, PathBuilder, div, image, svg } from "gpui-kit";
import { h_flex } from "gpui-base";
import { terminals } from "herdr";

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
export const pill = (id, text, act, colors, w = 112, h = 28) => glass(h_flex().id(id).flex_none().w(w).h(h).px(10).rounded(h / 2).items_center().justify_center().cursor_pointer().shadow_sm().hover((s) => s.opacity(0.88)), [w, h, h / 2], colors)
  .text_size(h < 25 ? 11 : 12).font_weight(700).text_color(colors === GEL.ice ? INK : "#ffffff").on_mouse_down("left", stop).on_click(act).child(div().relative().min_w(0).truncate().child(text));
export const label = (text, colors) => glass(h_flex().w(112).h(22).mt(3).px(9).rounded(11).items_center().justify_center().shadow_sm(), [112, 22, 11], colors).text_size(11).font_weight(700).text_color(INK).child(div().relative().min_w(0).truncate().child(text));
export const program = (p, size) => (p?.icon ? (p.tint ? svg(p.icon).text_color(INK) : image(p.icon)) : div()).size(size);
export const button = (id, name, label, act, size = 20) => div().id(id).relative().size(size).flex_none().cursor_pointer().tooltip(label).accessibility_label(label).hover((s) => s.opacity(0.8)).on_mouse_down("left", stop).on_click(act).child(art(name).size(size));

/** What to call an agent. shared: another one is in the same tab, so it goes by its program. */
export const called = (a, shared) => a.pane_name ?? (shared ? a.program.name : a.tab_name.length > 2 ? a.tab_name : a.space_name);
export const names = (list) => (a) => called(a, list.some((b) => b.address !== a.address && b.tab === a.tab));
/** A group and a color are labels on the terminal itself, so they last as long as it does and every Herdr window sees them. */
export const labels = (address) => terminals().find((t) => t.address === address)?.labels ?? {};
export const colorOf = (address) => { const own = labels(address)["aero.color"]; return COLORS[own] ? own : NAMES[parseInt(address.replace(/^.*?t/, ""), 36) % NAMES.length || 0]; }; // the next agent gets the next color
export const crewOf = (address) => labels(address)["aero.crew"] || null;
export const ago = (since) => { const m = Math.floor((Date.now() - since) / 60000); return !since ? "" : m < 1 ? "just now" : m < 60 ? `${m} min` : m < 1440 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${Math.floor(m / 1440)} d`; };
