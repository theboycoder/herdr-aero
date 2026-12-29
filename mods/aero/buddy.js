// The pet on the grass with its plant beside it, the garden, and the card with the focus timer and your to-dos.
import { div, image } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { agents, closeOverlay, exec, hc, openOverlay, props } from "herdr";
import { asks, field, line, sheet, small } from "./crew.js";
import { GEL, INK, art, button, crewOf, glass, label, pill, stop, tiny } from "./kit.js";
import { PLANTS, addTodo, any, colorOf, finished, focusOver, keep, level, me, minute, nameOf, needed, needs, opens, picked, ripe, stage, tick, wearing } from "./pet.js";
import { openStart } from "./start.js";

export const pic = (name) => image(`mods/aero/art/${name}.webp`), clock = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
const FINISHED = ["is done!", "finished, go look", "is all done"], today = () => new Date().toDateString(); const win = (key, role, width, height) => openOverlay({ mod: "aero", kind: "window", frame: "none", key, keep: true, width, height, props: { role } });
export const openToy = () => win("aero-egg", "toy", 474, 550), openGarden = () => win("aero-garden", "garden", 640, 420), openDesk = () => openOverlay({ mod: "aero", kind: "popup", frame: "none", width: 440, height: 480, props: { role: "desk" } });

/** A pet h px tall with its clothes on. 0 awake, 1 happy, 2 asleep. The other faces wait behind it, so changing never blinks. */
export const drawn = (m, face, h) => { const w = h * 0.8, at = (n) => pic(n).absolute().left(0).top(0).w(w).h(h), own = `pets/${m.pet}-${colorOf(m)}-`; return div().relative().w(w).h(h).children([0, 1, 2].filter((f) => f !== face).map((f) => pic(own + f).absolute().left(w / 2).top(h / 2).size(1).opacity(0.01))).child(at(own + face)).children(wearing(m).map((it) => at(`wear/${m.pet}-${it}`))); };
/** Breathing, hopping or asleep. */
export const lively = (el, id, m, face, y) => el.id(`${id}-${m.pet}-${face}`).loop("top", face === 1 ? { from: y, to: y - 8, period: 420 } : face === 0 ? { from: y, to: y - 2, period: 1700 } : { from: y, to: y + 2, period: 3400 });

/** Says it out loud, if you turned that on. */
export const speak = (text, always = false) => { if (always || me().loud) exec("say", [text]).catch(() => null); };

export class Buddy {
  constructor(cx) { this.missed = 0; const each = (cx) => { const m = me(), more = m.pet && minute(m, agents().some((a) => a.status === "working"), Date.now()); if (more) keep(more); cx.notify(); cx.timer.after(60000, each); }; cx.timer.after(3000, each); }
  say(cx, text, { happy = false, go = null, ms = 6000 } = {}) { const said = (this.line = { text, happy, go }); cx.timer.after(ms, (cx) => { if (this.line === said) { this.line = null; cx.notify(); } }); }

  /** What changed since the last look at your agents. While you focus it only speaks up if one needs you, and tells you the rest after. */
  notice(cx, list, name) {
    const was = this.was; this.was = new Map(list.map((a) => [a.address, a.status])); if (!was) return; let m = me(), more = null;
    for (const a of list) {
      const before = was.get(a.address);
      if (a.status === "blocked" && before && before !== "blocked") { this.say(cx, `${name(a)} needs you`, { go: a, ms: 12000 }); if (m.loud) hc(["read", a.address]).then((r) => speak(`${name(a)} needs you. ${asks(r.stdout ?? "")?.question ?? ""}`), () => null); }
      else if (before === "working" && (a.status === "done" || a.status === "idle")) {
        const old = level(m.xp); if (m.pet) { more = finished(m, today()); m = { ...m, ...more }; } const now = level(m.xp), got = now > old ? opens(now) : []; // an egg passes on the news but learns nothing
        if (m.focus) { this.missed++; continue; }
        const crew = crewOf(a.address), over = crew && list.filter((x) => crewOf(x.address) === crew).length > 1 && !list.some((x) => crewOf(x.address) === crew && (x.status === "working" || x.status === "blocked"));
        this.say(cx, now === old ? (over ? `${crew} is all done!` : `${name(a)} ${any(FINISHED)}`) : got.length ? `level ${now}! I unlocked ${got[0]}` : `level ${now}!`, { happy: true, go: a, ms: 8000 }); speak(this.line.text);
      }
    }
    if (more) cx.timer.after(0, () => keep(more));
  }

  /** Ends the focus timer on the second, and pays for it. */
  watch(cx, f) { if (!f || this.until === f.until) return; this.until = f.until; cx.timer.after(Math.max(0, f.until - Date.now()), (cx) => { const m = me(), n = this.missed; if (m.focus?.until !== f.until) return; this.missed = 0; keep(focusOver(m)); this.say(cx, n ? `${f.min} minutes! ${n} ${n > 1 ? "agents" : "agent"} finished meanwhile` : `${f.min} minutes done, take a break`, { happy: true, ms: 20000 }); speak(this.line.text); }); }

  plant(m) {
    const p = m.plant; if (!p) return div().w(84); const ready = ripe(p), size = ready ? 88 : 44 + 34 * (p.min / needed(p));
    return v_flex().id("plant").flex_none().w(84).h_full().justify_end().items_center().cursor_pointer().tooltip(ready ? `Pick it: ${PLANTS[p.kind][2]}` : "It grows while your agents work, and faster while you focus").on_click((_e, cx) => { if (!ready) return openGarden(); this.say(cx, `a ${PLANTS[p.kind][2].toLowerCase()} for our garden!`, { happy: true, ms: 4000 }); keep(picked(me(), Date.now(), Math.random())); })
      .child(pic(stage(p)).size(size).when(ready, (el) => el.id("ripe").mb(-2))).child(glass(h_flex().w(80).h(22).mt(3).rounded(11).items_center().justify_center().shadow_sm(), [80, 22, 11], ready ? GEL.sun : GEL.ice).text_size(11).font_weight(700).text_color(INK).child(div().relative().child(ready ? "Pick me!" : `${Math.floor(p.min)} of ${needed(p)} min`)));
  }

  draw(cx, open, talk) {
    const m = me(), said = this.line; this.watch(cx, m.focus); const key = `${m.pet} ${colorOf(m)} ${wearing(m)} ${m.plant && stage(m.plant)}`; if (this.key !== key) { this.key = key; for (const ms of [120, 500, 1500]) cx.timer.after(ms, (cx) => cx.notify()); }
    const side = (id, name, tip, act, n) => div().id(id).relative().size(34).cursor_pointer().tooltip(tip).accessibility_label(tip).hover((s) => s.opacity(0.8)).on_mouse_down("left", stop).on_click((e, cx) => { stop(e, cx); act(); }).child(glass(div().absolute().left(0).top(0).size(34).rounded(17).shadow_md(), [34, 34, 17], GEL.ice)).child(pic(name).absolute().left(5).top(5).size(24))
      .when(!!n, (el) => el.child(div().absolute().left(21).top(-4).min_w(17).h(17).px(4).rounded(9).bg("#f0384a").text_color("#ffffff").text_size(10).font_weight(700).flex().items_center().justify_center().child(String(n))));
    if (!m.pet) return v_flex().id("egg").flex_none().w(118).h_full().justify_end().items_center().cursor_pointer().on_click(openToy).child(div().relative().size(84).child(art("egg").id("egg-pic").absolute().left(0).size(84).loop("top", { from: 2, to: -2, period: 900 }))).child(label("tap to hatch", GEL.leaf).text_color("#ffffff")).when(!!said, (el) => el.child(this.bubble(said, open, 110)));
    const awake = !!said || !!m.focus || agents().some((a) => a.status !== "idle"), hungry = needs(m).food < 1, face = said?.happy ? 1 : awake ? 0 : 2, tools = v_flex().flex_none().h_full().justify_end().gap(6).pb(2).child(side("talk", "mic", "Talk to your pet (cmd-j)", talk)).child(side("desk", "clock", "Focus timer and to-dos", openDesk, m.todos.filter((t) => !t.done).length)).child(side("garden", "daisy", "Your garden", openGarden));
    if (m.away) return h_flex().flex_none().h_full().gap(4).items_end().child(this.plant(m)).child(v_flex().id("away").w(112).h_full().justify_end().items_center().cursor_pointer().tooltip("Call it back").on_click(() => { keep({ away: false }); openToy(); }).child(pic(`egg-${m.shell}`).w(70).h(81)).child(label(`${nameOf(m)} is inside`, GEL.ice))).child(tools);
    return h_flex().flex_none().h_full().gap(4).items_end().child(this.plant(m))
      .child(v_flex().id("buddy").relative().w(112).h_full().justify_end().items_center().cursor_pointer().on_click(openToy).on_hover((on, cx) => { this.over = on; cx.notify(); })
        .child(div().relative().w(112).h(112).child(div().absolute().left(24).top(101).w(64).h(8).rounded(4).bg("#0a3d0a4d")).child(lively(div().absolute().left(11).w(90).h(112), "pet", m, face, 1).child(drawn(m, face, 112)))
          .when(!!said?.happy, (el) => el.child(art("heart").id("heart").absolute().left(86).size(22).loop("top", { from: 24, to: 8, period: 900 })))
          .when(hungry && !said, (el) => el.child(div().absolute().left(82).top(12).size(28).rounded(14).bg("#fffffff0").flex().items_center().justify_center().child(pic(`eat-${m.pet}`).size(21))))
          .when(!!this.over, (el) => el.child(div().absolute().left(4).top(20).child(button("buddy-in", "close", "Send it inside", (e, cx) => { stop(e, cx); keep({ away: true }); }, 20)))))
        .child(m.focus ? label(`focus, ${Math.ceil((m.focus.until - Date.now()) / 60000)} min left`, GEL.sun) : label(`${nameOf(m)}, level ${level(m.xp)}`, GEL.leaf).text_color("#ffffff"))
        .when(!!said, (el) => el.child(this.bubble(said, open, 100))))
      .child(tools);
  }

  bubble(said, open, right) { return div().absolute().right(right).top(26).child(h_flex().id("says").max_w(230).px(13).py(8).rounded(16).bg("#ffffff").shadow_lg().text_size(12).font_weight(700).text_color(INK).when(!!said.go, (x) => x.on_click((e, cx) => { stop(e, cx); this.line = null; open(said.go); cx.notify(); })).child(said.text)).child(div().absolute().right(-9).top(25).size(9).rounded(5).bg("#ffffff")); }
}

/** The garden: every plant you picked. Drag them where you like. */
export class Garden {
  constructor(cx) { for (const ms of [150, 600]) cx.timer.after(ms, (cx) => cx.notify()); }
  draw() {
    const m = me(), W = 640, H = 420, band = [176, 112], at = (g) => [g.x * (W - 84), band[0] + g.y * band[1] - 62], h = this.held, plants = (h?.garden ?? m.garden).map((g, i) => ({ g, i })).sort((a, b) => a.g.y - b.g.y), got = Object.values(m.found).reduce((a, b) => a + b, 0);
    return div().id("garden-box").relative().w(W).h(H).rounded(22).overflow_hidden().child(pic("garden").absolute().left(0).top(0).w(W).h(H).rounded(22)).child(div().absolute().left(0).top(0).w(W).h(H).rounded(22).border(3).border_color("#ffffff"))
      .on_window_mouse_move((e, cx) => { if (!h) return; if (e.pressed_button !== "left") return void this.put(cx); const x = Math.min(1, Math.max(0, h.x + (e.position.x - h.from.x) / (W - 84))), y = Math.min(1, Math.max(0, h.y + (e.position.y - h.from.y) / band[1])); this.held = { ...h, garden: h.garden.map((g, i) => (i === h.i ? { ...g, x, y } : g)) }; cx.notify(); }).on_window_mouse_up("left", (_e, cx) => this.put(cx))
      .child(h_flex().absolute().left(18).right(14).top(13).items_center().child(glass(h_flex().h(30).w(210).rounded(15).items_center().justify_center().shadow_sm(), [210, 30, 15], GEL.ice).text_size(14).font_weight(700).text_color(INK).child(div().relative().child(got ? `Our garden, ${got} picked` : "Our garden"))).child(div().flex_1()).child(button("garden-x", "close", "Close", () => closeOverlay(props().overlay), 26)))
      .when(!plants.length, (el) => el.child(h_flex().absolute().left(0).right(0).top(150).justify_center().child(div().px(16).py(10).rounded(16).bg("#ffffff").text_size(13).font_weight(700).text_color(INK).child("The plant beside your pet grows while agents work. Pick it when it blooms."))))
      .children(plants.map(({ g, i }) => { const [x, y] = at(g); return pic(g.k).id(`g-${i}`).absolute().left(x).top(y).size(84).cursor_pointer().tooltip(PLANTS[g.k][2]).on_mouse_down("left", (e, cx) => { stop(e, cx); this.held = { i, x: g.x, y: g.y, from: e.position, garden: m.garden }; }); }))
      .when(!!m.pet && !m.away, (el) => el.child(lively(div().absolute().left(538).w(88).h(110), "g-pet", m, this.held ? 1 : 0, 176).child(drawn(m, this.held ? 1 : 0, 110))))
      .child(h_flex().absolute().left(14).right(14).bottom(12).h(66).px(8).gap(4).items_center().justify_between().rounded(18).bg("#fffffff0").shadow_md().children(Object.keys(PLANTS).map((k) => { const n = m.found[k]; return v_flex().id(`kind-${k}`).w(50).items_center().tooltip(n ? PLANTS[k][2] : `Not found yet${PLANTS[k][1] < 4 ? ", and rare" : ""}`).child(n ? pic(k).size(38) : div().size(38).flex().items_center().justify_center().text_size(20).font_weight(700).text_color("#8fb3c9").child("?")).child(div().text_size(13).font_weight(700).text_color(n ? INK : "#7a9db3").child(n ? String(n) : " ")); })));
  }
  put(cx) { const h = this.held; if (!h) return; this.held = null; if (h.garden !== me().garden) keep({ garden: h.garden }); cx.notify(); }
}

/** The focus timer and your to-dos, on one card. */
export class Desk {
  constructor(cx) { this.text = field(this, "", (t, cx) => { const more = addTodo(me(), t); if (more) { keep(more); this.text.set_value(""); } cx.notify(); }); cx.timer.after(60, () => this.text.focus()); const beat = (cx) => { if (me().focus) cx.notify(); cx.timer.after(1000, beat); }; beat(cx); }
  draw() {
    const m = me(), f = m.focus, list = [...m.todos.filter((t) => !t.done), ...m.todos.filter((t) => t.done)], done = m.todos.length - m.todos.filter((t) => !t.done).length;
    return sheet("desk")
      .child(h_flex().items_center().child(div().flex_1().text_size(15).font_weight(700).child("Focus")).child(button("desk-x", "close", "Close this card", () => closeOverlay(props().overlay), 22)))
      .child(f ? h_flex().h(44).gap(12).items_center().child(pic("clock").size(40)).child(div().flex_1().text_size(28).font_weight(700).child(clock(f.until - Date.now()))).child(pill("stop", "Stop", () => keep({ focus: null }), GEL.rose, 90, 32))
        : h_flex().h(44).gap(8).items_center().child(pic("clock").size(40)).children([15, 25, 50].map((n) => pill(`focus-${n}`, `${n} min`, (_e, cx) => { keep({ focus: { min: n, until: Date.now() + n * 60000 } }); cx.notify(); }, GEL.sky, 110, 36))))
      .child(small(f ? "Your pet only speaks up if an agent needs you." : "Finished agents wait until the time is up. Your plant grows faster."))
      .child(h_flex().mt(4).items_center().child(div().flex_1().text_size(15).font_weight(700).child("To do")).when(done > 0, (el) => el.child(tiny("clear", "Clear done", () => keep({ todos: me().todos.filter((t) => !t.done) })))))
      .child(h_flex().flex_none().child(line(this.text, "todo", "Add something to do")))
      .child(v_flex().id("todos").flex_1().min_h(0).gap(3).overflow_y_scroll().when(!list.length, (el) => el.child(small("Tick one off and your pet gets a treat. Or give it to an agent.")))
        .children(list.map((t) => h_flex().id(`todo-${t.id}`).flex_none().w_full().min_h(36).py(4).px(8).gap(9).rounded(10).items_center().bg(t.done ? "#e9f3f9" : "#ffffff").border_1().border_color("#c3dff0")
          .child(div().id(`tick-${t.id}`).flex_none().size(20).rounded(10).border(2).border_color(t.done ? "#3aa51b" : "#62b2e8").bg(t.done ? "#5cc92f" : "#ffffff").text_color("#ffffff").text_size(12).font_weight(700).flex().items_center().justify_center().cursor_pointer().tooltip(t.done ? "Not done after all" : "Done").hover((s) => s.border_color("#2f9f17")).on_click(() => keep(tick(me(), t.id))).child(t.done ? "✓" : ""))
          .child(div().flex_1().min_w(0).text_size(13).text_color(t.done ? "#6f8fa3" : INK).when(!!t.done, (el) => el.line_through()).child(t.t))
          .when(!t.done, (el) => el.child(tiny(`give-${t.id}`, "Give to an agent", () => { closeOverlay(props().overlay); openStart(t.t); })))
          .child(button(`drop-${t.id}`, "close", "Remove", () => keep({ todos: me().todos.filter((x) => x.id !== t.id) }), 16)))));
  }
}
