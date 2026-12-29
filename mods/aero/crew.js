// Groups of agents, and the two cards: one agent (what it's asking, answer it, message it) and one group (message all, see all).
import { div, image } from "gpui-kit";
import { Input, InputState, h_flex, v_flex } from "gpui-base";
import { agents, closeOverlay, hc, openOverlay, panes, props, run, setShared, shared } from "herdr";
import { COLORS, GEL, INK, SAY, ago, art, button, colorOf, crewOf, everyone, glass, leads, names, pill, stop, task, tiny } from "./kit.js";
import { openStart } from "./start.js";

const PAPER = "#f4fbff", SOFT = "#2f566f", DARK = "#052338";
const put = (address, key, value) => hc(["label", address, `aero.${key}=${value}`]);
export const join = (address, name) => put(address, "crew", name);
export const tint = (address, color) => put(address, "color", color);
export const folded = () => shared("aero-folded") ?? [];
export const fold = (name, on) => setShared("aero-folded", folded().filter((n) => n !== name).concat(on ? [name] : []));
export const clean = (text) => text.replace(/\s+/g, " ").trim().slice(0, 24);

/** A group has one leader at most. */
export const crown = (address, members) => Promise.all(members.filter((a) => a.address === address || leads(a.address)).map((a) => put(a.address, "lead", a.address === address && !leads(address) ? "1" : "")));
/** What the leader is told: the goal, who's on the team, and the commands that reach them. */
export const brief = (goal, name, team, call) => `You lead the group "${name}". The goal:
${goal}

Your team, each a coding agent in a terminal of its own:
${team.map((a) => `- ${a.address}: ${call(a)}, ${a.program.name}`).join("\n")}

1. Split the goal into parts that don't touch the same files.
2. Give each one a part, with everything it needs to know: hc send ${team[0]?.address ?? "t1"} "the task"
3. Wait for one with: hc wait ${team[0]?.address ?? "t1"}  Then read what it did with: hc read ${team[0]?.address ?? "t1"}
4. Check the work, sort out what doesn't fit together, and tell me in a few lines what was done.
hc --skill explains more. If a part needs someone new, hc run --bg starts a helper.`;
export const REVIEW = "Review the uncommitted changes in this folder (git status, git diff). Look for bugs, missing tests and unfinished parts. Don't change any files. List what to fix, worst first.";

/** Agents as they stand on the grass: groups first come first served with their leader in front, everyone else where they were. */
export function lineUp(list, crew = crewOf, lead = leads) {
  const out = [], by = new Map();
  for (const a of list) { const name = crew(a.address); if (!name) out.push({ a }); else if (by.has(name)) by.get(name).members.push(a); else { const g = { name, members: [a] }; by.set(name, g); out.push(g); } }
  for (const g of out) g.members?.sort((a, b) => lead(b.address) - lead(a.address));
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
export const openCrew = (name) => openOverlay({ mod: "aero", kind: "popup", frame: "none", width: 420, height: 500, props: { role: "crew", name } });
/** Every member's own terminal, live, in one window: type in any of them. */
function together(name, members) {
  const list = members.slice(0, 6), rows = list.length > 3 ? [list.slice(0, Math.ceil(list.length / 2)), list.slice(Math.ceil(list.length / 2))] : [list], block = (role, p, px) => ({ type: "block", size: { px }, content: { mod: "aero", props: { role, ...p } } });
  openOverlay({ kind: "window", key: "aero-together", width: 0.94, height: 0.7, at: { x: 40, y: 62 }, layout: { type: "column", children: [block("together", { name, left: members.length - list.length }, 36), ...rows.map((r) => ({ type: "row", children: r.map((a) => ({ type: "column", children: [block("tag", { address: a.address }, 26), { type: "block", content: { terminal: a.address } }] })) }))] } });
}

/** A one-line text box that does something on Enter. */
export const field = (view, value, enter) => { const s = InputState.new({ value }); s.on("submit", (_e, cx) => enter(s.value(), cx)); s.on("change", (_e, cx) => { view.said = null; cx.notify(); }); for (const [e, on] of [["focus", true], ["blur", false]]) s.on(e, (_e, cx) => { s.lit = on; cx.notify(); }); return s; };
export const line = (state, id, hint) => div().relative().flex_1().min_w(0).child(Input.new(state).id(id).h(36).px(14).rounded(18).border(2).border_color(state.lit ? "#5cc8ff" : "#0c3a5a").bg(state.lit ? "#062a44" : "#0d3f63").text_size(14).text_color("#ffffff").cursor_text().focus((s) => s.border_color("#5cc8ff")).hover((s) => s.border_color("#5cc8ff")).when(!!state.lit, (el) => el.shadow_md())).when(!state.value(), (el) => el.child(div().absolute().left(state.lit ? 21 : 16).top(9).text_size(14).text_color("#b9dcf0").child(hint)));
export const sheet = (id) => v_flex().id(id).size_full().p(14).gap(11).rounded(16).bg(PAPER).border(2).border_color("#ffffff").shadow_lg().text_size(12.5).text_color(INK);
export const small = (text) => div().text_size(12.5).text_color(SOFT).child(text);

/** Presses the number of a choice, but only if the same question is still on the screen. */
export async function press(address, i, q) { const same = (s) => JSON.stringify(asks(s ?? "")) === JSON.stringify(q), now = await hc(["read", address]).catch(() => null); return now?.code === 0 && same(now.stdout) && (await hc(["keys", address, String(i + 1)]).catch(() => null))?.code === 0; }
/** Sends a goal to a group's leader, or a message to everyone in it. */
export async function tell(name, text) {
  const all = agents(), list = all.filter((a) => crewOf(a.address) === name), boss = list.length > 1 && list.find((a) => leads(a.address)), send = (a, t) => hc(["send", "--json", a.address, "--", t]).then((r) => r.code === 0, () => false);
  return boss ? [await send(boss, brief(text, name, list.filter((a) => a !== boss), names(all)))] : Promise.all(list.map((a) => send(a, text)));
}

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
    const list = everyone(), a = list.find((x) => x.address === this.at), close = () => closeOverlay(props().overlay);
    if (!a) return sheet("agent").items_center().justify_center().child("This agent has closed.");
    const q = a.status === "blocked" ? asks(this.screen ?? "") : null, crew = crewOf(a.address), taken = [...new Set(list.map((x) => crewOf(x.address)).filter(Boolean))], mine = colorOf(a.address);
    const next = this.said?.startsWith("Answered") && list.find((x) => x.status === "blocked" && x.address !== a.address);
    const tail = (this.screen ?? "").split("\n").map((l) => l.trimEnd()).filter((l) => l.trim()).slice(q ? -5 : -8);
    return sheet("agent")
      .child(h_flex().gap(10).items_center().child(art(`fig-${mine}`).w(29).h(42)).child(v_flex().flex_1().min_w(0).child(div().truncate().text_size(15).font_weight(700).child(names(list)(a))).child(small(`${a.program.name}, ${SAY[a.status] ?? "idle"}${a.since ? ` for ${ago(a.since).replace("just now", "a moment")}` : ""}`))).child(button("card-x", "close", "Close this card", close, 22)))
      .child(v_flex().flex_1().min_h(0).justify_end().p(10).rounded(10).bg(DARK).overflow_hidden().font_family("Menlo").text_size(10.5).text_color("#d5ecfa").children(tail.map((l) => div().flex_none().truncate().child(l))))
      .when(!!q, (el) => el.child(v_flex().gap(6).child(div().font_weight(700).child(q.question)).children(q.options.slice(0, 4).map((o, i) => pill(`pick-${i}`, o, (_e, cx) => this.answer(i, q, cx), i ? GEL.ice : GEL.leaf, 348, 30)))))
      .when(!q, (el) => el.child(h_flex().gap(8).child(line(this.text, "say", `Message ${a.program.name}`)).child(pill("send", "Send", (_e, cx) => this.send(this.text.value(), cx), GEL.leaf, 70, 36))))
      .when(!!this.said, (el) => el.child(small(this.said)))
      .when(!!next, (el) => el.child(pill("next", `Next: ${names(list)(next)}`, () => { close(); openAgent(next); }, GEL.sun, 348, 30)))
      .child(h_flex().gap(7).items_center().children(Object.keys(COLORS).map((c) => div().id(`tint-${c}`).size(24).rounded(12).flex().items_center().justify_center().border(2).border_color(c === mine ? "#1b83dd" : "#f4fbff00").cursor_pointer().tooltip(c).on_click(() => tint(a.address, c)).child(glass(div().size(17).rounded(8.5), [17, 17, 8.5], COLORS[c])))))
      .child(h_flex().gap(6).flex_wrap().items_center().children(taken.slice(0, 4).map((n) => pill(`in-${n}`, n, () => join(a.address, n === crew ? "" : n), n === crew ? GEL.sky : GEL.ice, 78, 24))).child(pill("in-new", "New group", () => join(a.address, newName(a, a, taken)), GEL.ice, 88, 24)))
      .child(h_flex().gap(8).justify_between().child(pill("go", "Open", () => { close(); run("agent.focus", { terminal: a.address }); }, GEL.sky, 90)).when(a.status === "done" || a.status === "idle", (el) => el.child(pill("review", "Get a review", () => { close(); openStart(REVIEW, panes().find((p) => p.terminal === a.address)?.cwd); }, GEL.leaf, 118))).child(pill("end", this.sure ? "Yes, close it" : "Close agent", (_e, cx) => { if (!this.sure) { this.sure = true; return cx.notify(); } close(); end(a); }, this.sure ? GEL.rose : GEL.ice, 112)));
  }
}
/** Ends an agent and its terminal. */
export const end = (a) => (a.pane ? run("pane.close", { pane: a.pane }) : run("terminal.kill", { terminal: a.address }));

export class CrewCard {
  constructor() { this.name = props().name; this.all = false; this.title = field(this, this.name, (t, cx) => this.rename(t, cx)); this.text = field(this, "", (t, cx) => this.send(t, cx)); }
  members() { return agents().filter((a) => crewOf(a.address) === this.name).sort((a, b) => leads(b.address) - leads(a.address)); }
  boss() { const list = this.members(); return list.length > 1 && list.find((a) => leads(a.address)); }
  async goal(text, boss, cx) {
    if (!text.trim() || this.busy) return; this.busy = true; this.note(cx, "Sending"); const all = agents(), team = this.members().filter((a) => a !== boss && a.address !== boss.address);
    const r = await hc(["send", "--json", boss.address, "--", brief(text.trim(), this.name, team, names(all))]).catch(() => null); this.busy = false; if (r?.code === 0) this.text.set_value("");
    this.note(cx, r?.code === 0 ? `${names(all)(boss)} has it and will split it up` : "Not sent: the leader is waiting for an answer first.");
  }
  note(cx, text) { this.said = text; cx.notify(); }

  async rename(text, cx) {
    const to = clean(text), list = this.members(); if (!to || to === this.name) return; if (agents().some((a) => crewOf(a.address) === to)) return this.note(cx, "There's already a group with that name.");
    const was = this.name; this.name = to; if (folded().includes(was)) { fold(was, false); fold(to, true); } await Promise.all(list.map((a) => join(a.address, to))); this.note(cx, "Renamed");
  }
  async send(text, cx) {
    const boss = this.boss(); if (boss && !this.all) return this.goal(text, boss, cx); const list = this.members(); if (!text.trim() || this.busy || !list.length) return; this.busy = true; this.note(cx, "Sending");
    const got = await Promise.all(list.map((a) => hc(["send", "--json", a.address, "--", text]).then((r) => r.code === 0, () => false))), missed = list.filter((_a, i) => !got[i]); this.busy = false;
    if (missed.length < list.length) this.text.set_value(""); this.note(cx, missed.length ? `Not sent to ${missed.map(names(agents())).join(", ")}: waiting for an answer first.` : `Sent to all ${list.length}`);
  }

  draw() {
    const all = agents(), list = this.members(), call = names(all), close = () => closeOverlay(props().overlay), many = list.length > 1, boss = this.boss(), to = (id, text, on, act) => div().id(id).h(26).px(12).rounded(13).flex().items_center().text_size(12.5).font_weight(700).text_color(on ? "#ffffff" : INK).bg(on ? "#1f7fd4" : "#dcedf8").cursor_pointer().hover((s) => (on ? s : s.bg("#b9dcf2"))).on_click((_e, cx) => { act(); cx.notify(); }).child(text);
    if (!list.length) return sheet("crew").items_center().justify_center().child("This group is empty.");
    return sheet("crew")
      .child(h_flex().gap(8).items_center().child(line(this.title, "crew-name", "Name")).child(button("crew-x", "close", "Close this card", close, 22)))
      .child(v_flex().id("crew-list").flex_1().min_h(0).gap(2).overflow_y_scroll().children(list.map((a) => { const on = boss?.address === a.address; return h_flex().id(`m-${a.address}`).flex_none().h(44).px(8).gap(9).rounded(9).items_center().cursor_pointer().bg(on ? "#fff3cf" : "#ffffff00").hover((s) => s.bg(on ? "#ffeab0" : "#dff1fc")).on_click(() => { close(); run("agent.focus", { terminal: a.address }); })
        .child(div().relative().w(24).h(38).child(art(`fig-${colorOf(a.address)}`).absolute().left(2).top(9).w(20).h(29)).when(on, (el) => el.child(image("mods/aero/art/icon/crown.webp").absolute().left(4).top(0).size(16))))
        .child(v_flex().flex_1().min_w(0).child(div().truncate().text_size(13).font_weight(700).child(call(a))).child(div().truncate().text_size(12.5).text_color(SOFT).child(on ? "Leads the group" : (task(a) !== call(a) && task(a)) || a.program.name)))
        .child(h_flex().flex_none().gap(5).items_center().child(art(`dot-${SAY[a.status] ? a.status : "idle"}`).size(14)).child(small(SAY[a.status] ?? "idle"))).when(many, (el) => el.child(tiny(`lead-${a.address}`, on ? "Step down" : "Make leader", () => crown(a.address, list)))).child(button(`out-${a.address}`, "close", "Take out of the group", (e, cx) => { stop(e, cx); if (on) put(a.address, "lead", ""); join(a.address, ""); }, 17)); })))
      .when(!!boss, (el) => el.child(h_flex().gap(6).items_center().child(small("To")).child(to("to-lead", "The leader", !this.all, () => { this.all = false; })).child(to("to-all", "Everyone", this.all, () => { this.all = true; }))))
      .child(h_flex().gap(8).child(line(this.text, "crew-say", boss && !this.all ? "Give the leader a goal" : many ? `Message all ${list.length}` : "Message it")).child(pill("crew-send", "Send", (_e, cx) => this.send(this.text.value(), cx), GEL.leaf, 70, 36)))
      .child(small(this.said ?? (boss && !this.all ? "It splits the goal up, hands it out and reports back." : many && !boss ? "Make one the leader and it can hand out the work for you." : "Everyone gets the same message.")))
      .child(pill("crew-see", many ? "See them side by side" : "See it bigger", () => { close(); together(this.name, list); }, GEL.sky, 388, 32))
      .child(h_flex().justify_between().child(pill("crew-fold", folded().includes(this.name) ? "Unfold" : "Fold up", (_e, cx) => { fold(this.name, !folded().includes(this.name)); cx.notify(); }, GEL.ice, 110)).child(pill("crew-split", "Ungroup", () => { close(); list.forEach((a) => { put(a.address, "lead", ""); join(a.address, ""); }); }, GEL.ice, 110))
        .child(pill("crew-end", this.sure ? `Close all ${list.length}?` : "Close all", (_e, cx) => { if (!this.sure) { this.sure = true; return cx.notify(); } close(); list.forEach(end); }, this.sure ? GEL.rose : GEL.ice, 120)));
  }
}
/** The bar on top of the side by side window, and the name over each terminal in it. */
export const togetherBar = ({ name, left, overlay }) => h_flex().size_full().px(12).gap(8).items_center().bg("#5cb6f0").text_color("#ffffff").text_size(13).font_weight(700).child(div().flex_1().child(left ? `${name}, first 6 (${left} more)` : name)).child(button("tog-x", "close", "Close this window", () => closeOverlay(overlay), 22));
export const tag = ({ address }) => { const list = agents(), a = list.find((x) => x.address === address); return h_flex().size_full().px(10).gap(7).items_center().bg("#d9f0fd").text_color(INK).text_size(11.5).font_weight(700).child(art(`fig-${colorOf(address)}`).w(13).h(19)).child(div().flex_1().min_w(0).truncate().child(a ? names(list)(a) : "Closed")).when(!!a, (el) => el.child(art(`dot-${SAY[a.status] ? a.status : "idle"}`).size(13)).child(SAY[a.status] ?? "idle")); };
