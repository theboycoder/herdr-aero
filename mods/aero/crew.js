// Groups of agents, and the two cards: one agent (what it's asking, answer it, message it) and one group (message all, see all).
import { div } from "gpui-kit";
import { Input, InputState, h_flex, v_flex } from "gpui-base";
import { agents, closeOverlay, hc, openOverlay, props, run, setShared, shared } from "herdr";
import { COLORS, GEL, INK, SAY, ago, art, button, colorOf, crewOf, glass, names, pill, stop } from "./kit.js";

const PAPER = "#f4fbff", SOFT = "#4b7490", DARK = "#052338";
const put = (address, key, value) => hc(["label", address, `aero.${key}=${value}`]);
export const join = (address, name) => put(address, "crew", name);
export const tint = (address, color) => put(address, "color", color);
export const folded = () => shared("aero-folded") ?? [];
export const fold = (name, on) => setShared("aero-folded", folded().filter((n) => n !== name).concat(on ? [name] : []));
export const clean = (text) => text.replace(/\s+/g, " ").trim().slice(0, 24);

/** Agents as they stand on the grass: groups first come first served, everyone else where they were. */
export function lineUp(list, crew = crewOf) {
  const out = [], by = new Map();
  for (const a of list) { const name = crew(a.address); if (!name) out.push({ a }); else if (by.has(name)) by.get(name).members.push(a); else { const g = { name, members: [a] }; by.set(name, g); out.push(g); } }
  return out;
}
/** What two agents dropped together are called: their space, or the next free number. */
export const newName = (a, b, taken) => { if (a.space === b.space && !taken.includes(clean(a.space_name))) return clean(a.space_name); let n = 1; while (taken.includes(`Group ${n}`)) n++; return `Group ${n}`; };

/** The numbered choices an agent has on its screen, e.g. "1. Yes", with the question above them. Null when there are none. */
export function asks(screen) {
  const lines = screen.split("\n").map((l) => l.replace(/[│┃╭╰╮╯─━]/g, " ").trimEnd()).filter((l) => l.trim()).slice(-16), at = lines.map((l) => /^\s*[❯›>▶]?\s*(\d)[.)]\s+(\S.*)$/.exec(l));
  const first = at.findLastIndex((m) => m?.[1] === "1"); if (first < 0) return null;
  const options = []; for (const m of at.slice(first)) if (m && Number(m[1]) === options.length + 1) options.push(m[2].trim());
  return options.length > 1 ? { question: lines[first - 1]?.trim() ?? "", options } : null;
}

export const openAgent = (a) => openOverlay({ mod: "aero", kind: "popup", frame: "none", width: 380, height: 500, props: { role: "agent", address: a.address } });
export const openCrew = (name) => openOverlay({ mod: "aero", kind: "popup", frame: "none", width: 340, height: 430, props: { role: "crew", name } });
/** Every member's own terminal, live, in one window: type in any of them. */
function together(name, members) {
  const list = members.slice(0, 6), rows = list.length > 3 ? [list.slice(0, Math.ceil(list.length / 2)), list.slice(Math.ceil(list.length / 2))] : [list], block = (role, p, px) => ({ type: "block", size: { px }, content: { mod: "aero", props: { role, ...p } } });
  openOverlay({ kind: "window", key: "aero-together", width: 0.94, height: 0.7, at: { x: 40, y: 62 }, layout: { type: "column", children: [block("together", { name, left: members.length - list.length }, 36), ...rows.map((r) => ({ type: "row", children: r.map((a) => ({ type: "column", children: [block("tag", { address: a.address }, 26), { type: "block", content: { terminal: a.address } }] })) }))] } });
}

/** A one-line text box that does something on Enter. */
const field = (view, value, enter) => { const s = InputState.new({ value }); s.on("submit", (_e, cx) => enter(s.value(), cx)); s.on("change", (_e, cx) => { view.said = null; cx.notify(); }); return s; };
const line = (state, id, hint) => div().relative().flex_1().min_w(0).child(Input.new(state).id(id).h(32).px(12).rounded(16).border_1().border_color("#9fcbe6").bg("#ffffff").text_size(12.5).text_color(INK)).when(!state.value(), (el) => el.child(div().absolute().left(14).top(8).text_size(12.5).text_color("#7d9db3").child(hint)));
const sheet = (id) => v_flex().id(id).size_full().p(14).gap(11).rounded(16).bg(PAPER).border(2).border_color("#ffffff").shadow_lg().text_size(12.5).text_color(INK);
const small = (text) => div().text_size(11.5).text_color(SOFT).child(text);

export class AgentCard {
  constructor(view, cx) { this.at = props().address; this.view = view; this.text = field(this, "", (t, cx) => this.send(t, cx)); this.look(cx); const again = (cx) => { this.look(cx); cx.timer.after(2000, again); }; cx.timer.after(2000, again); }
  async look(cx) { const r = await hc(["read", this.at]).catch(() => null); if (r?.code === 0 && r.stdout !== this.screen) { this.screen = r.stdout; cx.notify(); } }
  note(cx, text) { this.said = text; cx.notify(); }

  async send(text, cx) {
    if (!text.trim() || this.busy) return; this.busy = true; this.note(cx, "Sending");
    const r = await hc(["send", "--json", this.at, "--", text]).catch(() => null); this.busy = false;
    if (r?.code === 0) this.text.set_value(""); this.note(cx, r?.code === 0 ? "Sent" : "Not sent: it's waiting for an answer first.");
  }
  /** Presses the number of a choice, but only if the same question is still on its screen. */
  async answer(i, q, cx) {
    if (this.busy) return; this.busy = true; this.note(cx, "Answering");
    const same = (s) => JSON.stringify(asks(s ?? "")) === JSON.stringify(q), now = await hc(["read", this.at]).catch(() => null);
    if (now?.code !== 0 || !same(now.stdout)) { this.busy = false; if (now?.code === 0) this.screen = now.stdout; return this.note(cx, "It moved on. Nothing was pressed."); }
    const r = await hc(["keys", this.at, String(i + 1)]).catch(() => null);
    cx.timer.after(1200, async (cx) => { await this.look(cx); this.busy = false; this.note(cx, r?.code === 0 && !same(this.screen) ? `Answered: ${q.options[i]}` : "It's still asking. Open it to answer there."); });
  }

  draw() {
    const list = agents(), a = list.find((x) => x.address === this.at), close = () => closeOverlay(props().overlay);
    if (!a) return sheet("agent").items_center().justify_center().child("This agent has closed.");
    const q = a.status === "blocked" ? asks(this.screen ?? "") : null, crew = crewOf(a.address), taken = [...new Set(list.map((x) => crewOf(x.address)).filter(Boolean))], mine = colorOf(a.address);
    const tail = (this.screen ?? "").split("\n").map((l) => l.trimEnd()).filter((l) => l.trim()).slice(q ? -5 : -8);
    return sheet("agent")
      .child(h_flex().gap(10).items_center().child(art(`fig-${mine}`).w(29).h(42)).child(v_flex().flex_1().min_w(0).child(div().truncate().text_size(15).font_weight(700).child(names(list)(a))).child(small(`${a.program.name}, ${SAY[a.status] ?? "idle"}${a.since ? ` for ${ago(a.since).replace("just now", "a moment")}` : ""}`))).child(button("card-x", "close", "Close this card", close, 22)))
      .child(v_flex().flex_1().min_h(0).justify_end().p(10).rounded(10).bg(DARK).overflow_hidden().font_family("Menlo").text_size(10.5).text_color("#d5ecfa").children(tail.map((l) => div().flex_none().truncate().child(l))))
      .when(!!q, (el) => el.child(v_flex().gap(6).child(div().font_weight(700).child(q.question)).children(q.options.slice(0, 4).map((o, i) => pill(`pick-${i}`, o, (_e, cx) => this.answer(i, q, cx), i ? GEL.ice : GEL.leaf, 348, 30)))))
      .when(!q, (el) => el.child(h_flex().gap(8).child(line(this.text, "say", `Message ${a.program.name}`)).child(pill("send", "Send", (_e, cx) => this.send(this.text.value(), cx), GEL.leaf, 70, 32))))
      .when(!!this.said, (el) => el.child(small(this.said)))
      .child(h_flex().gap(7).items_center().children(Object.keys(COLORS).map((c) => div().id(`tint-${c}`).size(24).rounded(12).flex().items_center().justify_center().border(2).border_color(c === mine ? "#1b83dd" : "#f4fbff00").cursor_pointer().tooltip(c).on_click(() => tint(a.address, c)).child(glass(div().size(17).rounded(8.5), [17, 17, 8.5], COLORS[c])))))
      .child(h_flex().gap(6).flex_wrap().items_center().children(taken.slice(0, 4).map((n) => pill(`in-${n}`, n, () => join(a.address, n === crew ? "" : n), n === crew ? GEL.sky : GEL.ice, 78, 24))).child(pill("in-new", "New group", () => join(a.address, newName(a, a, taken)), GEL.ice, 88, 24)))
      .child(h_flex().gap(8).justify_between().child(pill("go", "Open", () => { close(); run("agent.focus", { terminal: a.address }); }, GEL.sky, 100)).child(pill("end", this.sure ? "Yes, close it" : "Close agent", (_e, cx) => { if (!this.sure) { this.sure = true; return cx.notify(); } close(); end(a); }, this.sure ? GEL.rose : GEL.ice, 112)));
  }
}
/** Ends an agent and its terminal. */
export const end = (a) => (a.pane ? run("pane.close", { pane: a.pane }) : run("terminal.kill", { terminal: a.address }));

export class CrewCard {
  constructor() { this.name = props().name; this.title = field(this, this.name, (t, cx) => this.rename(t, cx)); this.text = field(this, "", (t, cx) => this.send(t, cx)); }
  members() { return agents().filter((a) => crewOf(a.address) === this.name); }
  note(cx, text) { this.said = text; cx.notify(); }

  async rename(text, cx) {
    const to = clean(text), list = this.members(); if (!to || to === this.name) return; if (agents().some((a) => crewOf(a.address) === to)) return this.note(cx, "There's already a group with that name.");
    const was = this.name; this.name = to; if (folded().includes(was)) { fold(was, false); fold(to, true); } await Promise.all(list.map((a) => join(a.address, to))); this.note(cx, "Renamed");
  }
  async send(text, cx) {
    const list = this.members(); if (!text.trim() || this.busy || !list.length) return; this.busy = true; this.note(cx, "Sending");
    const got = await Promise.all(list.map((a) => hc(["send", "--json", a.address, "--", text]).then((r) => r.code === 0, () => false))), missed = list.filter((_a, i) => !got[i]); this.busy = false;
    if (missed.length < list.length) this.text.set_value(""); this.note(cx, missed.length ? `Not sent to ${missed.map(names(agents())).join(", ")}: waiting for an answer first.` : `Sent to all ${list.length}`);
  }

  draw() {
    const all = agents(), list = this.members(), call = names(all), close = () => closeOverlay(props().overlay), many = list.length > 1;
    if (!list.length) return sheet("crew").items_center().justify_center().child("This group is empty.");
    return sheet("crew")
      .child(h_flex().gap(8).items_center().child(line(this.title, "crew-name", "Name")).child(button("crew-x", "close", "Close this card", close, 22)))
      .child(v_flex().id("crew-list").flex_1().min_h(0).gap(2).overflow_y_scroll().children(list.map((a) => h_flex().id(`m-${a.address}`).flex_none().h(38).px(8).gap(9).rounded(9).items_center().cursor_pointer().hover((s) => s.bg("#dff1fc")).on_click(() => { close(); run("agent.focus", { terminal: a.address }); })
        .child(art(`fig-${colorOf(a.address)}`).w(19).h(28)).child(div().flex_1().min_w(0).truncate().font_weight(700).child(call(a))).child(art(`dot-${SAY[a.status] ? a.status : "idle"}`).size(14)).child(small(SAY[a.status] ?? "idle")).child(div().id(`out-${a.address}`).px(6).text_size(11.5).text_color("#1b6fb5").on_click((e, cx) => { stop(e, cx); join(a.address, ""); }).child("Take out")))))
      .child(h_flex().gap(8).child(line(this.text, "crew-say", many ? `Message all ${list.length}` : "Message it")).child(pill("crew-send", "Send", (_e, cx) => this.send(this.text.value(), cx), GEL.leaf, 70, 32)))
      .when(!!this.said, (el) => el.child(small(this.said)))
      .child(pill("crew-see", many ? "See them side by side" : "See it bigger", () => { close(); together(this.name, list); }, GEL.sky, 308, 32))
      .child(h_flex().justify_between().child(pill("crew-fold", folded().includes(this.name) ? "Unfold" : "Fold up", (_e, cx) => { fold(this.name, !folded().includes(this.name)); cx.notify(); }, GEL.ice, 92)).child(pill("crew-split", "Ungroup", () => { close(); list.forEach((a) => join(a.address, "")); }, GEL.ice, 92))
        .child(pill("crew-end", this.sure ? `Close all ${list.length}?` : "Close all", (_e, cx) => { if (!this.sure) { this.sure = true; return cx.notify(); } close(); list.forEach(end); }, this.sure ? GEL.rose : GEL.ice, 104)));
  }
}
/** The bar on top of the side by side window, and the name over each terminal in it. */
export const togetherBar = ({ name, left, overlay }) => h_flex().size_full().px(12).gap(8).items_center().bg("#5cb6f0").text_color("#ffffff").text_size(13).font_weight(700).child(div().flex_1().child(left ? `${name}, first 6 (${left} more)` : name)).child(button("tog-x", "close", "Close this window", () => closeOverlay(overlay), 22));
export const tag = ({ address }) => { const list = agents(), a = list.find((x) => x.address === address); return h_flex().size_full().px(10).gap(7).items_center().bg("#d9f0fd").text_color(INK).text_size(11.5).font_weight(700).child(art(`fig-${colorOf(address)}`).w(13).h(19)).child(div().flex_1().min_w(0).truncate().child(a ? names(list)(a) : "Closed")).when(!!a, (el) => el.child(art(`dot-${SAY[a.status] ? a.status : "idle"}`).size(13)).child(SAY[a.status] ?? "idle")); };
