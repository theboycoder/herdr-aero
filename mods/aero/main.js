// Aero: a bright sky with glass on it. One mod draws every part, picked by props().role:
// tabs (the bar on top), spaces (the glass list on the left), pane (a window's title bar), hill (your agents and your buddy, on the grass),
// agent and crew (the cards, crew.js), start and guide (start.js), garden and desk (buddy.js), talk (talk.js), toy (the pet's home, toy.js). With no role it's a notification.
import { View, div } from "gpui-kit";
import { HoverCard, h_flex, v_flex } from "gpui-base";
import { agents, checking, closeOverlay, hc, layout, nextCommand, openOverlay, panes, props, run, setAgentOrder, settings, spaces } from "herdr";
import { Buddy, Desk, Garden, pic } from "./buddy.js";
import { AgentCard, CrewCard, end, fold, folded, join, lineUp, newName, openAgent, openCrew, tag, togetherBar } from "./crew.js";
import { COLORS, GEL, INK, SAY, ago, art, button, colorOf, crewOf, everyone, glass, helpers, label, leads, names, pill, program, stop, task, tool } from "./kit.js";
import { me } from "./pet.js";
import { Talk, openTalk } from "./talk.js";
import { StartCard, appoint, gather, guide, openGuide, openStart, welcome } from "./start.js";
import { Toy } from "./toy.js";

const ART = [...Object.keys(COLORS).map((c) => `fig-${c}`), ...Object.keys(SAY).map((s) => `dot-${s}`), "new", "split", "full", "close", "ask", "egg", "heart", "bubble"];
const hue = (name) => Object.values(COLORS)[[...name].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7) % 8]; // a group's color comes from its name
// The panel on the right holds Files and Changes, one at a time.
const node = (id, n = layout()) => (n?.id === id ? n : (n?.children ?? []).reduce((f, c) => f ?? node(id, c), null));
const shown = (name) => !node("aero-side")?.hidden && node("aero-panels")?.active === name;
const panel = (name) => { if (shown(name)) return run("layout.hide", { id: "aero-side" }); run("layout.select", { stack: "aero-panels", child: name }); run("layout.show", { id: "aero-side" }); };
const menu = (tab, target) => openOverlay({ mod: "menu", kind: "popup", width: 200, props: { tab, target } });
const newAgent = () => openOverlay({ mod: "new-menu", kind: "popup", width: 250, height: 512 });

export default class Aero extends View {
  // Pictures arrive a moment after they're first asked for, and nothing redraws for them: ask for all of them now, then draw again.
  init(_p, cx) {
    const role = props()?.role; for (const ms of [150, 600, 2000]) cx.timer.after(ms, (cx) => cx.notify());
    if (role === "hill") { this.pet = new Buddy(cx); this.peeks = {}; if (!checking()) cx.timer.after(1500, welcome); cx.spawn(async () => { for (;;) if ((await nextCommand()) === "talk") openTalk(); }); } else if (role) this.part = role === "toy" ? new Toy(cx) : role === "agent" ? new AgentCard(this, cx) : role === "crew" ? new CrewCard() : role === "start" ? new StartCard(this, cx) : role === "garden" ? new Garden(cx) : role === "desk" ? new Desk(cx) : role === "talk" ? new Talk(cx) : null;
    else if (this.buddys()) closeOverlay(props().overlay);
  }
  /** News about an agent, which the buddy tells you itself unless it's inside its toy. */
  buddys() { const p = props() ?? {}; return !me().away && /^agent\./.test(p.action?.name ?? "") && / (finished|needs you)$/.test(p.title ?? ""); }
  toast() {
    const p = props() ?? {}; if (this.buddys()) return div();
    return h_flex().id("toast").size_full().px(16).gap(11).items_center().bg("#f4fbff").text_color(INK).cursor_pointer().on_click(() => { if (p.action?.name) run(p.action.name, p.action.args ?? {}); closeOverlay(p.overlay); })
      .child(art(`dot-${{ error: "blocked", warning: "blocked", success: "working" }[p.level] ?? "done"}`).size(18).flex_none()).child(v_flex().flex_1().min_w(0).child(div().text_size(13).font_weight(700).child(p.title ?? "")).when(!!p.body, (el) => el.child(div().text_size(12).child(p.body))));
  }

  /** Keeps this.w as wide as the element: glass is painted to size. */
  sized(el) { return el.on_size_change((s, cx) => { this.w = Math.round(s.width / (settings().zoom || 1)); cx.notify(); }); }

  tabs() {
    const waiting = everyone().filter((a) => a.status === "blocked"), list = (spaces().find((s) => s.active)?.tabs ?? []).filter((t) => !t.settled), w = Math.round(Math.max(92, Math.min(150, ((this.w ?? 1200) - (waiting.length ? 470 : 330)) / Math.max(1, list.length) - 8))); // they narrow before they scroll
    return this.sized(h_flex().id("tabs")).size_full().pl(96).pr(16).gap(8).items_center()
      .child(h_flex().id("tabs-row").min_w(0).h_full().gap(8).items_center().overflow_x_scroll().children(list.map((t) =>
        glass(h_flex().id(`tab-${t.id}`).flex_none().w(w).h(32).rounded(16).px(12).gap(7).items_center().justify_center().cursor_pointer().shadow_md(), [w, 32, 16], t.active ? GEL.leaf : GEL.ice)
          .text_size(12.5).font_weight(700).text_color(t.active ? "#ffffff" : INK)
          .on_mouse_down("left", stop).on_mouse_down("right", (e, cx) => { stop(e, cx); menu("tab", { id: t.id, space: spaces().find((s) => s.active)?.id }); }).on_click(() => run("tab.select", { id: t.id }))
          .when(!!t.status, (el) => el.child(art(`dot-${t.status}`).size(15).flex_none().relative()))
          .child(div().relative().min_w(0).truncate().child(t.named ? t.name : `Tab ${t.name}`)))))
      .child(button("tab-new", "new", "New tab", newAgent, 30))
      .child(h_flex().flex_1().children(ART.map((n) => art(n).size(1).opacity(0.01))))
      .when(!!waiting.length, (el) => el.child(pill("waiting", waiting.length > 1 ? `${waiting.length} need you` : "1 needs you", () => openAgent(waiting[0]), GEL.sun, 118, 32)))
      .child(tool("find", "search", "Find anything", () => run("app.palette"))).child(tool("files", "files", "Files", () => panel("aero-files"), shown("aero-files"))).child(tool("changes", "git-compare", "Changes", () => panel("aero-changes"), shown("aero-changes")))
      .child(tool("settings", "settings", "Settings", () => run("app.settings"))).child(glass(div().id("help").size(28).rounded(14).flex_none().flex().items_center().justify_center().cursor_pointer().tooltip("How this works").shadow_sm(), [28, 28, 14], GEL.ice).on_mouse_down("left", stop).on_click(openGuide).child(div().relative().text_size(14).font_weight(700).text_color(INK).child("?")));
  }

  /** On the left: your spaces with who's in each, and every agent by what it needs, most urgent first. */
  spaces() {
    const all = everyone(), name = names(all), above = new Map([...helpers(all)].flatMap(([p, kids]) => kids.map((k) => [k.address, all.find((a) => a.address === p)]))), box = () => v_flex().p(8).gap(4).rounded(12).border(1.5).border_color("#ffffff").bg("#eefaffc9"), title = (text) => h_flex().px(6).pt(2).pb(2).items_center().justify_between().text_size(12.5).font_weight(700).text_color(INK).child(text);
    const parts = [["blocked", "Needs you", "#b83a00"], ["done", "Done", "#1460b0"], ["working", "Working", "#1f7a10"], ["idle", "Idle", "#3d5f75"]].map(([s, t, c]) => [s, t, c, all.filter((a) => (SAY[a.status] ? a.status : "idle") === s).sort((a, b) => (b.since ?? 0) - (a.since ?? 0))]).filter((p) => p[3].length), brief = (since) => ago(since).replace("just now", "now").replace(/ min$/, "m").replace(/ h.*$/, "h").replace(/ d$/, "d");
    return v_flex().size_full().pl(14).gap(10)
      .child(box().max_h(all.length ? 270 : 2000).when(!all.length, (el) => el.flex_1()).child(title("Spaces").child(button("space-new", "new", "New space", () => run("space.new", {}), 22)))
        .child(v_flex().id("spaces").flex_1().min_h(0).gap(3).overflow_y_scroll().children(spaces().map((s) => {
          const who = all.filter((a) => a.space === s.id), row = h_flex().id(`space-${s.id}`).w_full().flex_none().h(38).px(8).gap(7).rounded(11).items_center().cursor_pointer().on_click(() => run("space.select", { id: s.id })).on_mouse_down("right", () => menu("space", { id: s.id }));
          return (s.active ? glass(row.shadow_md(), [185, 38, 11], GEL.sky) : row.hover((x) => x.bg("#ffffff")))
            .child(art(`dot-${s.status ?? "idle"}`).size(16).flex_none().relative())
            .child(v_flex().relative().flex_1().min_w(0).text_color(s.active ? "#ffffff" : INK).child(div().truncate().text_size(12.5).font_weight(700).child(s.name)).when(!!s.branch, (el) => el.child(div().truncate().text_size(10.5).child(s.branch))))
            .child(h_flex().relative().flex_none().children(who.slice(0, 4).map((a) => art(`fig-${colorOf(a.address)}`).w(12).h(17)))).when(who.length > 4, (el) => el.child(div().relative().text_size(11).font_weight(700).text_color(s.active ? "#ffffff" : INK).child(`+${who.length - 4}`)));
        }))))
      .when(!!all.length, (el) => el.child(box().flex_1().min_h(0).child(title("Agents")).child(v_flex().id("agents").flex_1().min_h(0).gap(2).overflow_y_scroll().children(parts.flatMap(([s, text, color, list]) => [
        h_flex().flex_none().px(6).pt(4).gap(5).items_center().text_size(11.5).font_weight(700).text_color(color).child(text).child(String(list.length)),
        ...list.map((a) => { const crew = crewOf(a.address), on = (task(a) !== name(a) && task(a)) || (crew ? `in ${crew}` : above.has(a.address) ? `helps ${name(above.get(a.address))}` : a.program.name); return h_flex().id(`list-${a.address}`).w_full().flex_none().h(38).px(6).gap(7).rounded(9).items_center().cursor_pointer().bg(a.focused ? "#ffffff" : "#ffffff00").hover((x) => x.bg("#ffffff")).tooltip(on).on_mouse_down("right", () => openAgent(a)).on_click(() => (s === "blocked" ? openAgent(a) : run("agent.focus", { terminal: a.address })))
          .child(div().relative().flex_none().w(20).h(32).child(art(`fig-${colorOf(a.address)}`).absolute().left(1).top(6).w(18).h(26)).when(leads(a.address) && !!crew, (x) => x.child(pic("icon/crown").absolute().left(3).top(-1).size(14))))
          .child(v_flex().flex_1().min_w(0).text_color(INK).child(div().truncate().text_size(12.5).font_weight(700).child(name(a))).child(div().truncate().text_size(11).text_color("#33596f").child(on))).child(div().flex_none().text_size(11).text_color("#33596f").child(brief(a.since))); }),
      ])))));
  }

  pane(id) {
    const p = panes().find((x) => x.pane === id), title = p?.name ?? (p?.mod ? p.title : p?.program?.name) ?? "Terminal", at = p?.cwd?.split("/").filter(Boolean).pop();
    const bar = this.sized(h_flex().id("bar")).size_full().pl(11).pr(8).gap(8).items_center().bg(p?.focused ? "#2f95e4" : "#a5cfe8").rounded_t(8);
    return (this.w ? glass(bar, [this.w, 32, 8, 0], p?.focused ? GEL.sky : ["#e3f5ff", "#8dbfdf"]) : bar).text_color(p?.focused ? "#ffffff" : INK).text_size(12)
      .child(div().relative().flex_none().size(20).rounded(5).bg("#ffffffe6").flex().items_center().justify_center().child(program(p?.program, 14)))
      .child(div().relative().flex_none().font_weight(700).child(title))
      .child(div().relative().flex_1().min_w(0).truncate().text_size(11).child([at, p?.branch].filter(Boolean).join(", ")))
      .when(!!p?.status, (el) => el.child(h_flex().relative().flex_none().gap(5).items_center().text_size(11).font_weight(700).child(art(`dot-${p.status}`).size(14)).child(SAY[p.status])))
      .child(button("split", "split", "Split", () => run("pane.split", { direction: "right", pane: id })))
      .child(button("full", "full", p?.zoomed ? "Make smaller" : "Make bigger", () => run("pane.zoom", { pane: id })))
      .child(button("close", "close", "Close", () => run("pane.close", { pane: id })));
  }

  /** Marks what a dragged agent is over. Hover isn't reported while a button is held, so it goes by the move itself: the grass gets the same one. */
  catches(el, at) { return el.on_mouse_move((e) => { if (this.drag) this.under = { at, ...e.position }; }); }
  target() { const d = this.drag, u = this.under; return d?.on && u && u.x === d.at.x && u.y === d.at.y ? u.at : null; }

  /** One agent. Each has its own color; working ones sway, one that needs you hops under a "?", and the dot by its name says the rest. */
  figure(a, name) {
    const s = SAY[a.status] ? a.status : "idle", at = a.address, held = this.drag?.on && this.drag.a.address === at, body = div().absolute().left(0).w(46).h(66).child(art(`fig-${colorOf(at)}`).w(46).h(66)).when(leads(at) && !!crewOf(at), (el) => el.child(pic("icon/crown").absolute().left(9).top(-15).size(28))), sure = this.sure === at;
    const moving = s === "blocked" ? body.id(`hop-${at}`).loop("top", { from: 14, to: 2, period: 620 }) : s === "working" ? body.id(`sway-${at}`).loop("top", { from: 14, to: 9, period: 1900 }) : body.top(14);
    const whole = this.catches(v_flex().id(`agent-${at}`), at).relative().flex_none().w(118).items_center().cursor_pointer().when(held, (el) => el.opacity(0.35))
      .on_hover((on, cx) => { this.over = on ? at : this.over === at ? null : this.over; if (!on && sure) this.sure = null; if (on) this.peek(at, cx); cx.notify(); })
      .on_mouse_down("left", (e) => { this.drag = { a, from: e.position, on: false }; }).on_mouse_down("right", () => openAgent(a))
      .on_click(() => { if (!this.moved) run("agent.focus", { terminal: at }); })
      .child(div().relative().w(46).h(80).child(div().absolute().left(3).top(73).w(40).h(8).rounded(4).bg("#0a3d0a4d")).child(moving)
        .child(div().absolute().left(30).top(54).size(20).rounded(10).bg("#fffffff2").border(1).border_color("#ffffff").shadow_sm().flex().items_center().justify_center().child(program(a.program, 13)))
        .when(s === "blocked", (el) => el.child(art("ask").absolute().left(33).top(0).size(24))))
      .child(glass(h_flex().w(112).h(22).mt(3).px(8).gap(4).rounded(11).items_center().justify_center().shadow_sm(), [112, 22, 11], s === "blocked" ? GEL.sun : this.target() === at && !held ? GEL.leaf : GEL.ice).text_size(11).font_weight(700).text_color(INK).child(art(`dot-${s}`).size(11).flex_none().relative()).child(div().relative().min_w(0).truncate().child(name(a))))
      .when(this.over === at && !this.drag?.on, (el) => el.child(sure ? div().absolute().left(2).top(2).child(pill("sure", "Close it?", (e, cx) => { stop(e, cx); this.sure = null; end(a); }, GEL.rose, 74, 22)) : div().absolute().left(12).top(4).child(button("bye", "close", "Close this agent", (e, cx) => { stop(e, cx); this.sure = at; cx.notify(); }, 20))));
    if (this.drag?.on) return whole;
    return HoverCard.new(`peek-${at}`).open_delay(450).close_delay(80).anchor("bottom_left").trigger(whole).content(v_flex().w(320).p(11).gap(7).rounded(13).bg("#f4fbff").border(2).border_color("#ffffff").shadow_lg().text_size(12).text_color(INK)
      .child(h_flex().justify_between().gap(10).child(div().min_w(0).truncate().font_weight(700).child(name(a))).child(div().flex_none().text_size(11).text_color("#4b7490").child(`${SAY[s]}${a.since ? ` for ${ago(a.since).replace("just now", "a moment")}` : ""}`)))
      .child(v_flex().p(8).rounded(8).bg("#052338").text_color("#d5ecfa").font_family("Menlo").text_size(10.5).children((this.peeks[at] ?? ["..."]).map((l) => div().truncate().child(l)))));
  }
  /** An agent with the helpers it started beside it: smaller, and a click looks in on one. */
  stand(a, name) {
    const kids = this.subs?.get(a.address) ?? []; if (!kids.length) return this.figure(a, name); const busy = kids.filter((k) => k.status === "working").length, asking = kids.some((k) => k.status === "blocked");
    return h_flex().flex_none().items_end().child(this.figure(a, name)).child(v_flex().flex_none().items_center().child(h_flex().h(60).items_end().children(kids.slice(0, 5).map((k) => { const s = SAY[k.status] ? k.status : "idle"; return div().id(`kid-${k.address}`).relative().flex_none().w(30).h(50).cursor_pointer().tooltip(`${task(k) || k.program.name}, ${SAY[s]}`).hover((x) => x.opacity(0.8)).on_mouse_down("left", stop).on_click(() => run("terminal.peek", { terminal: k.address })).child(div().absolute().left(4).top(43).w(22).h(5).rounded(3).bg("#0a3d0a4d")).child(art(`fig-${colorOf(k.address)}`).absolute().left(2).top(6).w(27).h(39)).child(art(`dot-${s}`).absolute().left(19).top(33).size(12)).when(s === "blocked", (x) => x.child(art("ask").absolute().left(17).top(0).size(16))); })))
      .child(glass(h_flex().w(92).h(22).mt(3).rounded(11).items_center().justify_center().shadow_sm(), [92, 22, 11], asking ? GEL.sun : GEL.ice).text_size(11).font_weight(700).text_color(INK).child(div().relative().child(asking ? "needs you" : `${kids.length} ${kids.length > 1 ? "helpers" : "helper"}${busy ? `, ${busy} on` : ""}`))));
  }
  /** The last lines on an agent's screen, read when you hover over it. */
  async peek(at, cx) { const r = await hc(["read", at]).catch(() => null); if (r?.code !== 0) return; const lines = r.stdout.split("\n").map((l) => l.trimEnd()).filter((l) => l.trim()).slice(-5); this.peeks[at] = lines.length ? lines : ["Nothing on its screen yet"]; cx.notify(); }

  /** A group: its members on one glass plate under its name. Folded, they stand close together. */
  crew(g, name) {
    const [light] = hue(g.name), small = folded().includes(g.name), asking = g.members.some((a) => a.status === "blocked");
    return this.catches(v_flex().id(`crew-${g.name}`), g.members[0].address).relative().flex_none().h(124).items_center().justify_end().px(small ? 14 : 6)
      .child(div().absolute().left(0).right(0).top(0).bottom(-4).rounded(14).border(2).border_color(light).bg("#ffffff5c"))
      .child(small ? h_flex().id(`stack-${g.name}`).cursor_pointer().pb(6).on_click(() => fold(g.name, false)).children(g.members.slice(0, 6).map((a, i) => div().relative().flex_none().w(i ? 26 : 46).h(80).child(art(`fig-${colorOf(a.address)}`).absolute().left(i ? -20 : 0).top(14).w(46).h(66)).when(a.status === "blocked", (el) => el.child(art("ask").absolute().left(i ? 6 : 26).top(4).size(22))))).child(div().w(4)) : h_flex().items_end().children(g.members.map((a) => this.stand(a, name))))
      .when(small, (el) => el.child(label(asking ? "needs you" : `${g.members.filter((a) => a.status === "working").length} working`, asking ? GEL.sun : GEL.ice)))
      .child(glass(h_flex().id(`tag-${g.name}`).w(118).h(20).px(8).gap(4).rounded(10).items_center().justify_center().cursor_pointer().shadow_sm().tooltip("Message them all, see them side by side, rename or fold").on_click(() => openCrew(g.name)), [118, 20, 10], ["#ffffff", light]).absolute().top(-10).text_size(11).font_weight(700).text_color(INK).child(div().relative().min_w(0).truncate().child(`${g.name}, ${g.members.length}`)));
  }

  /** Dropped on another agent: they become a group, or join its group. Dropped on the grass: it leaves its own. */
  drop() {
    const d = this.drag, at = this.target(), to = agents().find((a) => a.address === at); this.drag = null; if (!d?.on) return; if (to?.address === d.a.address) return;
    if (!to) return void (crewOf(d.a.address) && join(d.a.address, ""));
    const name = crewOf(to.address) ?? newName(d.a, to, agents().map((a) => crewOf(a.address))); if (!crewOf(to.address)) join(to.address, name); join(d.a.address, name);
  }

  hill(cx) {
    const list = agents(), whole = everyone(list), name = names(whole), subs = helpers(whole), order = lineUp(list), d = this.drag, zoom = settings().zoom || 1; setAgentOrder(order.flatMap((x) => (x.a ? [x.a.address] : x.members.map((a) => a.address)))); this.pet.notice(cx, whole, name); cx.timer.after(0, () => { gather(agents()); appoint(agents()); }); this.subs = subs;
    return h_flex().id("grass").relative().size_full().pl(18).pr(12).pb(6).gap(6).items_end()
      .on_window_mouse_move((e, cx) => { const g = this.drag; if (!g) return; g.at = e.position; if (e.pressed_button !== "left") { this.drag = null; return cx.notify(); } if (!g.on && Math.hypot(e.position.x - g.from.x, e.position.y - g.from.y) > 8) { g.on = true; this.moved = true; } if (g.on) { g.x = e.local_position.x / zoom; g.y = e.local_position.y / zoom; cx.notify(); } })
      .on_window_mouse_up("left", (_e, cx) => { this.drop(); cx.timer.after(50, () => { this.moved = false; }); cx.notify(); })
      .child(h_flex().id("hill").flex_1().min_w(0).h_full().gap(6).items_end().overflow_x_scroll()
        .children(order.map((x) => (x.a ? this.stand(x.a, name) : this.crew(x, name))))
        .child(v_flex().id("ghost").relative().flex_none().w(118).items_center().cursor_pointer().hover((s) => s.opacity(0.8)).on_click(openStart).child(div().relative().w(46).h(80).child(art("fig-aqua").absolute().left(0).top(14).w(46).h(66).opacity(0.38)).child(art("new").absolute().left(11).top(45).size(24))).child(label(list.length ? "Start more" : "Start an agent", GEL.leaf).text_color("#ffffff"))))
      .child(this.pet.draw(cx, (a) => (a.status === "blocked" ? openAgent(a) : run("agent.focus", { terminal: a.address })), openTalk))
      .when(!!d?.on && d.x != null, (el) => el.child(art(`fig-${colorOf(d.a.address)}`).absolute().left(d.x - 23).top(d.y - 30).w(46).h(66)));
  }

  render(cx) {
    const p = props() ?? {};
    switch (p.role) { case "tabs": return this.tabs(); case "spaces": return this.spaces(); case "pane": return this.pane(p.pane); case "hill": return this.hill(cx); case "together": return togetherBar(p); case "tag": return tag(p); case "guide": return guide(); case "toy": case "agent": case "crew": case "start": case "garden": case "desk": case "talk": return this.part.draw(cx); default: return this.toast(); }
  }
}
