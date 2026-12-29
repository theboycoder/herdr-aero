// The pet on the grass with its plant beside it, the garden, and the card with the focus timer and your to-dos.
import { div, image } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { agents, closeOverlay, openOverlay, props } from "herdr";
import { field, line, sheet, small } from "./crew.js";
import { GEL, INK, art, button, crewOf, dial, glass, label, pill, stop, tiny } from "./kit.js";
import { GARDENS, PLANTS, SPOTS, WEEDS, addTodo, another, any, begin, colorOf, dry, finished, focusOver, focusing, full, keep, last, level, longer, me, minute, nameOf, needed, needs, opens, patches, pause, picked, plantAt, resume, ripe, stage, swap, thirsty, tick, timeLeft, water, wearing, weed, weeds } from "./pet.js";
import { openStart } from "./start.js";

export const pic = (name) => image(`mods/aero/art/${name}.webp`), clock = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
const FINISHED = ["is done!", "finished, go look", "is all done"], today = () => new Date().toDateString(); const win = (key, role, width, height) => openOverlay({ mod: "aero", kind: "window", frame: "none", key, keep: true, width, height, props: { role } });
export const openToy = () => win("aero-egg", "toy", 474, 550), openGarden = () => win("aero-garden-2", "garden", 760, 520), openDesk = () => openOverlay({ mod: "aero", kind: "popup", frame: "none", width: 440, height: 560, props: { role: "desk" } });
/** A plant, h px tall. Its roots are nine tenths of the way down. */
const bed = (name, h) => pic(name).w(h * 0.84).h(h);

/** A pet h px tall with its clothes on. 0 awake, 1 happy, 2 asleep. The other faces wait behind it, so changing never blinks. */
export const drawn = (m, face, h) => { const w = h * 0.8, at = (n) => pic(n).absolute().left(0).top(0).w(w).h(h), own = `pets/${m.pet}-${colorOf(m)}-`; return div().relative().w(w).h(h).children([0, 1, 2].filter((f) => f !== face).map((f) => pic(own + f).absolute().left(w / 2).top(h / 2).size(1).opacity(0.01))).child(at(own + face)).children(wearing(m).map((it) => at(`wear/${m.pet}-${it}`))); };
/** Breathing, hopping or asleep. */
export const lively = (el, id, m, face, y) => el.id(`${id}-${m.pet}-${face}`).loop("top", face === 1 ? { from: y, to: y - 8, period: 420 } : face === 0 ? { from: y, to: y - 2, period: 1700 } : { from: y, to: y + 2, period: 3400 });

export class Buddy {
  constructor(cx) { this.missed = 0; const each = (cx) => { const m = me(), more = m.pet && minute(m, agents().some((a) => a.status === "working"), Date.now()); if (more) keep(more); cx.notify(); cx.timer.after(60000, each); }; cx.timer.after(3000, each); }
  say(cx, text, { happy = false, go = null, ms = 6000 } = {}) { const said = (this.line = { text, happy, go }); cx.timer.after(ms, (cx) => { if (this.line === said) { this.line = null; cx.notify(); } }); }

  /** What changed since the last look at your agents. While you focus it only speaks up if one needs you, and tells you the rest after. */
  notice(cx, list, name) {
    const was = this.was; this.was = new Map(list.map((a) => [a.address, a.status])); if (!was) return; let m = me(), more = null;
    for (const a of list) {
      const before = was.get(a.address);
      if (a.status === "blocked" && before && before !== "blocked") this.say(cx, `${name(a)} needs you`, { go: a, ms: 12000 });
      else if (before === "working" && (a.status === "done" || a.status === "idle")) {
        const old = level(m.xp); if (m.pet) { more = finished(m, today()); m = { ...m, ...more }; } const now = level(m.xp), got = now > old ? opens(now) : []; // an egg passes on the news but learns nothing
        if (focusing(m)) { this.missed++; continue; }
        const crew = crewOf(a.address), over = crew && list.filter((x) => crewOf(x.address) === crew).length > 1 && !list.some((x) => crewOf(x.address) === crew && (x.status === "working" || x.status === "blocked"));
        this.say(cx, now === old ? (over ? `${crew} is all done!` : `${name(a)} ${any(FINISHED)}`) : got.length ? `level ${now}! I unlocked ${got[0]}` : `level ${now}!`, { happy: true, go: a, ms: 8000 });
      }
    }
    if (more) cx.timer.after(0, () => keep(more));
  }

  /** Ends the focus timer, or the break, on the second. */
  watch(cx, f) {
    const until = f && f.left === undefined ? f.until : null; if (this.until === until) return; this.until = until; if (!until) return;
    cx.timer.after(Math.max(0, until - Date.now()), (cx) => {
      const m = me(), n = this.missed; if (m.focus?.until !== until || m.focus.left !== undefined) return; keep(focusOver(m, today())); if (f.rest) this.say(cx, "break's over! ready?", { happy: true, go: openDesk, ms: 20000 }); else { this.missed = 0; this.say(cx, `${f.min} minutes done! ${n ? `${n} ${n > 1 ? "agents" : "agent"} finished meanwhile` : "Tap me for a break"}`, { happy: true, go: n ? openDesk : () => keep(begin(5, Date.now(), { rest: true })), ms: 30000 }); }
    });
  }

  /** The plant that's growing, in its pot. */
  plant(m) {
    const p = m.plant; if (!p) return div().w(84); const ready = ripe(p), name = PLANTS[p.kind][2], part = Math.min(1, p.min / needed(p));
    return v_flex().id("plant").flex_none().w(84).h_full().justify_end().items_center().cursor_pointer().tooltip(ready ? `Pick it for your garden` : `${name}, it grows while your agents work and while you focus`).on_click((_e, cx) => { const more = ready && picked(me(), Date.now(), Math.random()); if (!more) return openGarden(); this.say(cx, `${name.toLowerCase()} for our garden!`, { happy: true, go: openGarden, ms: 5000 }); keep(more); })
      .child(div().relative().w(84).h(112).child(div().absolute().left(20).top(104).w(44).h(7).rounded(4).bg("#0a3d0a4d")).child(pic("pot").absolute().left(18).top(62).size(48)).child(ready ? bed(stage(p), 104).id("ripe").absolute().left(-2).loop("top", { from: -5, to: -8, period: 700 }) : bed(stage(p), 104).absolute().left(-2).top(-5)))
      .child(ready ? label("Pick me!", GEL.sun, 84) : h_flex().relative().w(84).h(22).mt(3).rounded(11).overflow_hidden().border(2).border_color("#ffffff").bg("#d6e6ee").shadow_sm().items_center().justify_center().text_size(11.5).font_weight(700).text_color(INK).child(div().absolute().left(0).top(0).h(18).w(Math.max(9, 80 * part)).rounded(9).bg("#8fe04a")).child(div().relative().child(`${Math.max(1, Math.ceil(needed(p) - p.min))} min left`)));
  }

  draw(cx, open) {
    const m = me(), said = this.line, now = Date.now(), f = m.focus, chores = dry(last(m), now) + weeds(last(m), now); this.watch(cx, f); const key = `${m.pet} ${colorOf(m)} ${wearing(m)} ${m.plant && stage(m.plant)}`; if (this.key !== key) { this.key = key; for (const ms of [120, 500, 1500]) cx.timer.after(ms, (cx) => cx.notify()); }
    const side = (id, name, tip, act, n) => div().id(id).relative().size(34).cursor_pointer().tooltip(tip).accessibility_label(tip).hover((s) => s.opacity(0.8)).on_mouse_down("left", stop).on_click((e, cx) => { stop(e, cx); act(); }).child(glass(div().absolute().left(0).top(0).size(34).rounded(17).shadow_md(), [34, 34, 17], GEL.ice)).child(name === "daisy" ? bed(name, 26).absolute().left(6).top(4) : pic(name).absolute().left(5).top(5).size(24))
      .when(!!n, (el) => el.child(div().absolute().left(21).top(-4).min_w(17).h(17).px(4).rounded(9).bg("#f0384a").text_color("#ffffff").text_size(10).font_weight(700).flex().items_center().justify_center().child(String(n))));
    if (!m.pet) return v_flex().id("egg").flex_none().w(118).h_full().justify_end().items_center().cursor_pointer().on_click(openToy).child(div().relative().size(84).child(art("egg").id("egg-pic").absolute().left(0).size(84).loop("top", { from: 2, to: -2, period: 900 }))).child(label("tap to hatch", GEL.leaf).text_color("#ffffff")).when(!!said, (el) => el.child(this.bubble(said, open, 110)));
    const awake = !!said || !!m.focus || agents().some((a) => a.status !== "idle"), hungry = needs(m).food < 1, face = said?.happy ? 1 : awake ? 0 : 2, tools = v_flex().flex_none().h_full().justify_end().gap(6).pb(2).child(f ? div().id("desk").relative().size(34).cursor_pointer().tooltip("Your timer and to-dos").accessibility_label("Your timer and to-dos").hover((s) => s.opacity(0.8)).on_mouse_down("left", stop).on_click((e, cx) => { stop(e, cx); openDesk(); }).child(dial(34, timeLeft(f, now) / (f.min * 60000), f.rest ? GEL.sky : GEL.leaf, div().text_size(12).font_weight(700).child(String(Math.ceil(timeLeft(f, now) / 60000))))) : side("desk", "clock", "Focus timer and to-dos", openDesk, m.todos.filter((t) => !t.done).length)).child(side("garden", "daisy", chores ? "Your garden, it needs you" : "Your garden", openGarden, chores));
    if (m.away) return h_flex().flex_none().h_full().gap(4).items_end().child(this.plant(m)).child(v_flex().id("away").w(112).h_full().justify_end().items_center().cursor_pointer().tooltip("Call it back").on_click(() => { keep({ away: false }); openToy(); }).child(pic(`egg-${m.shell}`).w(70).h(81)).child(label(`${nameOf(m)} is inside`, GEL.ice))).child(tools);
    return h_flex().flex_none().h_full().gap(4).items_end().child(this.plant(m))
      .child(v_flex().id("buddy").relative().w(112).h_full().justify_end().items_center().cursor_pointer().on_click(openToy).on_hover((on, cx) => { this.over = on; cx.notify(); })
        .child(div().relative().w(112).h(112).child(div().absolute().left(24).top(101).w(64).h(8).rounded(4).bg("#0a3d0a4d")).child(lively(div().absolute().left(11).w(90).h(112), "pet", m, face, 1).child(drawn(m, face, 112)))
          .when(!!said?.happy, (el) => el.child(art("heart").id("heart").absolute().left(86).size(22).loop("top", { from: 24, to: 8, period: 900 })))
          .when(hungry && !said, (el) => el.child(div().absolute().left(82).top(12).size(28).rounded(14).bg("#fffffff0").flex().items_center().justify_center().child(pic(`eat-${m.pet}`).size(21))))
          .when(!!this.over, (el) => el.child(div().absolute().left(4).top(20).child(button("buddy-in", "close", "Send it inside", (e, cx) => { stop(e, cx); keep({ away: true }); }, 20)))))
        .child(f ? label(f.left !== undefined ? "timer paused" : f.rest ? "on a break" : "focusing", GEL.sun) : label(`${nameOf(m)}, level ${level(m.xp)}`, GEL.leaf).text_color("#ffffff"))
        .when(!!said, (el) => el.child(this.bubble(said, open, 100))))
      .child(tools);
  }

  bubble(said, open, right) { return div().absolute().right(right).top(26).child(h_flex().id("says").max_w(230).px(13).py(8).rounded(16).bg("#ffffff").shadow_lg().text_size(12).font_weight(700).text_color(INK).when(!!said.go, (x) => x.on_click((e, cx) => { stop(e, cx); this.line = null; if (typeof said.go === "function") said.go(); else open(said.go); cx.notify(); })).child(said.text)).child(div().absolute().right(-9).top(25).size(9).rounded(5).bg("#ffffff")); }
}

/** The gardens. Drag a plant and it snaps to a place, or changes places with what's there. The can waters what it passes over. */
export class Garden {
  constructor(cx) { this.at = null; this.drops = []; for (const ms of [150, 600, 1500]) cx.timer.after(ms, (cx) => cx.notify()); const beat = (cx) => { cx.notify(); cx.timer.after(60000, beat); }; cx.timer.after(60000, beat); }
  say(cx, text) { const said = (this.line = text); cx.timer.after(3500, (cx) => { if (this.line === said) { this.line = null; cx.notify(); } }); cx.notify(); }
  /** Water one place. It always pours; a thirsty plant is thankful for it. */
  pour(cx, i, at) {
    if (!me().gardens[i].plants[at] || this.drops.some((d) => d.at === at)) return; const more = water(me(), i, at, Date.now()), drop = { at }; this.drops.push(drop); cx.timer.after(1000, (cx) => { this.drops = this.drops.filter((d) => d !== drop); cx.notify(); });
    if (more) keep(more); this.say(cx, !more ? "Splash! Not thirsty yet, but they love it." : more.treats !== undefined ? "All looked after. A treat for me!" : "Glug glug, thank you!");
  }
  move(cx, e, i) {
    const h = this.held; if (!h) return; if (e.pressed_button !== "left") return void this.drop(cx, i); const dx = e.position.x - h.from.x, dy = e.position.y - h.from.y; h.moved ||= Math.abs(dx) + Math.abs(dy) > 4; h.x = h.sx + dx; h.y = h.sy + dy;
    const near = (x, y, far, ok = () => true) => SPOTS.map((s, n) => [Math.hypot(s[0] - x, (s[1] - y) * 1.5), n]).filter(([d, n]) => d < far && ok(n)).sort((a, b) => a[0] - b[0])[0]?.[1] ?? null;
    if (h.can) { const at = near(h.x - 46, h.y + 64, 84, (n) => me().gardens[i].plants[n]); if (at !== null) this.pour(cx, i, at); } else h.to = near(h.x, h.y, 90); cx.notify();
  }
  drop(cx, i) {
    const h = this.held; if (!h) return; this.held = null;
    if (h.can && !h.moved) { const all = me().gardens[i].plants.flatMap((p, at) => (p ? [at] : [])); if (!all.length) this.say(cx, "Nothing to water yet. Pick the plant beside me first!"); all.forEach((at, n) => cx.timer.after(n * 80, (cx) => this.pour(cx, i, at))); }
    if (!h.can && h.moved && h.to !== null && h.to !== h.at) keep(swap(me(), i, h.at, h.to)); if (!h.can && !h.moved) this.pour(cx, i, h.at); cx.notify();
  }
  grab(e, cx, more) { stop(e, cx); this.held = { from: e.position, x: more.sx, y: more.sy, ...more }; cx.notify(); }

  /** The plant under the pointer lights up, and says its name. */
  look(cx, e, i) { if (this.held || !e.local_position) return; const { x, y } = e.local_position, on = plantAt(me().gardens[i], x, y); if (on !== this.on) { this.on = on; cx.notify(); } }

  draw() {
    const m = me(), W = 760, H = 520, now = Date.now(), n = m.gardens.length, i = Math.min(this.at ?? n - 1, n - 1), g = m.gardens[i], h = this.held, moving = h && !h.can && h.moved, plants = moving && h.to !== null ? swap(m, i, h.at, h.to).gardens[i].plants : g.plants, count = g.plants.filter(Boolean).length, thirst = dry(g, now), wild = weeds(g, now), done = full(g) && i === n - 1, kinds = Object.keys(PLANTS), got = kinds.filter((k) => m.found[k]).length;
    const say = this.line ?? (moving ? "Let go to plant it there" : thirst ? `${thirst} ${thirst > 1 ? "plants are" : "plant is"} thirsty. Drag the can over ${thirst > 1 ? "them" : "it"}, or click it to water all.` : wild ? `${wild > 1 ? `${wild} weeds have` : "A weed has"} come up. Click to pull ${wild > 1 ? "them" : "it"}.` : !count ? "The plant beside your pet grows while agents work. Pick it and it lands here." : patches(g).length ? "All looked after. The butterflies like it here!" : "Drag a plant to move it. Three of a kind together bring a butterfly.");
    const turn = (id, sign, to, tip) => div().id(id).size(28).rounded(14).flex().items_center().justify_center().text_size(20).font_weight(700).text_color(to === null ? "#9fbccd" : "#ffffff").bg(to === null ? "#dbe9f1" : "#1f7fd4").when(to !== null, (el) => el.cursor_pointer().tooltip(tip).hover((s) => s.bg("#0c5fa8")).on_click((_e, cx) => { this.at = to; for (const ms of [0, 200]) cx.timer.after(ms, (cx) => cx.notify()); })).on_mouse_down("left", stop).child(sign);
    const plant = (p, s, lift = 0) => { const [x, y, k] = SPOTS[s], tall = 152 * k, dry = thirsty(p, now); return div().id(`p-${s}`).absolute().left(x - tall * 0.42).top(y - tall * 0.9 - lift).w(tall * 0.84).h(tall).child(pic("shade").absolute().left(tall * 0.12).top(tall * 0.82).w(tall * 0.6).h(tall * 0.16)).child(bed(p.k, tall).absolute().left(0).top(0)).when(dry && !this.drops.some((d) => d.at === s), (el) => el.child(div().id(`dry-${s}`).absolute().left(tall * 0.42 - 13).size(26).rounded(13).bg("#ffffff").shadow_sm().flex().items_center().justify_center().loop("top", { from: tall * 0.3, to: tall * 0.3 - 5, period: 900 }).child(pic("drop").size(20)))); };
    const order = SPOTS.map((_s, s) => s).filter((s) => plants[s] && !(moving && s === (h.to ?? h.at)));
    return div().id("garden-box").relative().w(W).h(H).rounded(22).overflow_hidden().child(pic(`garden-${g.place}`).id(`ground-${g.place}`).absolute().left(0).top(0).w(W).h(H).rounded(22)).child(div().absolute().left(0).top(0).w(W).h(H).rounded(22).border(3).border_color("#ffffff"))
      .when(this.on != null && !this.book, (el) => el.cursor_pointer()).on_mouse_move((e, cx) => this.look(cx, e, i)).on_mouse_down("left", (e, cx) => { const { x, y } = e.local_position ?? {}, at = x === undefined ? this.on : plantAt(g, x, y); stop(e, cx); if (at != null && !this.book) this.grab(e, cx, { at, to: at, sx: SPOTS[at][0], sy: SPOTS[at][1] }); })
      .on_window_mouse_move((e, cx) => this.move(cx, e, i)).on_window_mouse_up("left", (_e, cx) => this.drop(cx, i))
      .when(!!moving, (el) => el.children(SPOTS.map(([x, y, k], s) => div().absolute().left(x - 40 * k).top(y - 15 * k).w(80 * k).h(30 * k).rounded(15 * k).border(s === h.to ? 3 : 2).border_color(s === h.to ? "#ffffff" : "#ffffff80").bg(s === h.to ? "#8fe04ab0" : "#ffffff1f"))))
      .children(Array.from({ length: wild }, (_, w) => div().id(`weed-${w}`).absolute().left(WEEDS[w][0] - 33).top(WEEDS[w][1] - 58).size(66).cursor_pointer().tooltip("Pull it out").hover((s) => s.opacity(0.7)).on_mouse_down("left", stop).on_click((_e, cx) => { const more = weed(me(), i, Date.now()); if (more) { keep(more); if (more.treats !== undefined) this.say(cx, "All looked after. A treat for me!"); } cx.notify(); }).child(pic("weed").size(66))))
      .children(order.map((s) => plant(plants[s], s, s === this.on && !h ? 5 : 0)))
      .children(this.drops.map((d) => { const [x, y] = SPOTS[d.at]; return div().id(`rain-${d.at}`).absolute().left(x - 30).w(60).h(24).loop("top", { from: y - 130, to: y - 40, period: 420 }).children([0, 1, 2].map((c) => pic("drop").absolute().left(c * 21).top(c % 2 ? 8 : 0).size(16))); }))
      .when(!h && !this.book && this.on != null && !!plants[this.on], (el) => { const [x, y] = SPOTS[this.on]; return el.child(h_flex().absolute().left(x - 80).top(y + 12).w(160).justify_center().child(div().px(10).py(3).rounded(11).bg("#ffffff").shadow_md().text_size(12.5).font_weight(700).text_color(INK).child(`${PLANTS[plants[this.on].k][2]}${thirsty(plants[this.on], now) ? ", thirsty" : ""}`))); })
      .children(patches({ plants }).map((s, b) => div().id(`fly-${s}`).absolute().top(SPOTS[s][1] - 142 * SPOTS[s][2]).size(46).loop("left", { from: SPOTS[s][0] - 50, to: SPOTS[s][0] + 10, period: 2600 }).child(div().id(`flap-${s}`).absolute().left(0).size(46).loop("top", { from: 0, to: 14, period: 700 }).child(pic(`fly${(b % 3) + 1}`).size(46)))))
      .when(!!moving, (el) => { const p = g.plants[h.at]; return el.child(h.to !== null ? plant(p, h.to, 10) : bed(p.k, 152).absolute().left(h.x - 64).top(h.y - 147)); })
      .when(!!m.pet && !m.away, (el) => el.child(lively(div().absolute().left(662).w(88).h(110), "g-pet", m, this.line || moving ? 1 : 0, 398).child(drawn(m, this.line || moving ? 1 : 0, 110))))
      .child(h_flex().absolute().left(16).right(16).top(12).h(50).items_center().justify_between()
        .child(pill("kinds", `Plants, ${got} of ${kinds.length}`, (_e, cx) => { this.book = !this.book; cx.notify(); }, this.book ? GEL.leaf : GEL.ice, 140, 34).text_size(13.5))
        .child(h_flex().h(50).px(9).gap(10).rounded(25).bg("#ffffff").shadow_md().items_center().child(turn("back", "‹", i > 0 ? i - 1 : null, "The garden before")).child(v_flex().w(190).items_center().child(div().text_size(15).font_weight(700).text_color(INK).child(`${GARDENS[g.place]} garden`)).child(div().text_size(12).font_weight(700).text_color("#2f566f").child(count === 12 ? "finished" : `${count} of 12 planted`))).child(turn("on", "›", i < n - 1 ? i + 1 : null, "The next garden")))
        .child(h_flex().w(140).justify_end().child(button("garden-x", "close", "Close", () => closeOverlay(props().overlay), 28))))
      .child(done && !thirst && !wild && !this.line ? this.next(m, now) : h_flex().absolute().left(16).bottom(14).w(630).h(66).pl(8).pr(18).gap(12).rounded(20).bg("#ffffff").shadow_md().items_center()
        .child(div().id("can").size(54).flex_none().rounded(16).bg(thirst ? "#c9ecff" : "#eaf5fb").border(2).border_color(thirst ? "#1f7fd4" : "#c3dff0").flex().items_center().justify_center().cursor_pointer().tooltip("Drag it over your plants, or click to water all").hover((s) => s.bg("#9fd6f8").border_color("#1f7fd4")).on_mouse_down("left", (e, cx) => this.grab(e, cx, { can: true, sx: 51, sy: 473 })).child(h?.can && h.moved ? div() : pic("can").size(44)))
        .child(div().flex_1().min_w(0).text_size(14).font_weight(700).text_color(INK).child(say)))
      .when(!!h?.can && h.moved, (el) => el.child(pic("pour").absolute().left(h.x - 44).top(h.y - 44).size(88)))
      .when(!!this.book, (el) => el.child(this.all(m, kinds)));
  }
  /** Every place is planted: where does the next one grow? */
  next(m, now) { const had = m.gardens.map((g) => g.place); return v_flex().absolute().left(16).bottom(14).w(630).h(112).px(12).py(8).gap(6).rounded(20).bg("#ffffff").shadow_md().child(div().text_size(14).font_weight(700).text_color(INK).child("This garden is finished! Where should the next one grow?")).child(h_flex().gap(8).children(Object.keys(GARDENS).map((k) => div().id(`new-${k}`).relative().w(94).h(66).rounded(10).border(2).border_color("#b9d9ec").overflow_hidden().cursor_pointer().tooltip(`${GARDENS[k]}${had.includes(k) ? ", you have one" : ""}`).hover((s) => s.border_color("#1f7fd4").opacity(0.85)).on_mouse_down("left", stop).on_click((_e, cx) => { keep(another(me(), k, now)); this.at = null; this.say(cx, `Our ${GARDENS[k].toLowerCase()} garden!`); cx.timer.after(200, (cx) => cx.notify()); }).child(pic(`garden-${k}`).absolute().left(0).top(-2).w(94).h(66).rounded(8)).child(div().absolute().left(0).right(0).bottom(0).h(18).bg("#fffffff0").flex().items_center().justify_center().text_size(12).font_weight(700).text_color(INK).child(GARDENS[k]))))); }
  /** Every kind there is, and how many you have grown. */
  all(m, kinds) { return v_flex().id("book").absolute().left(16).top(68).w(728).h(376).p(14).gap(10).rounded(20).bg("#f4fbff").border(2).border_color("#ffffff").shadow_lg().on_mouse_down("left", stop).child(h_flex().items_center().child(div().flex_1().text_size(17).font_weight(700).text_color(INK).child("Everything you can grow")).child(button("book-x", "close", "Close", (_e, cx) => { this.book = false; cx.notify(); }, 24))).child(h_flex().flex_wrap().gap(7).children(kinds.map((k) => { const n = m.found[k]; return v_flex().w(93).h(150).py(6).rounded(14).bg(n ? "#ffffff" : "#e3eff6").border(2).border_color(n ? "#a9d8f2" : "#d2e3ed").items_center().justify_between().child(bed(k, 92).opacity(n ? 1 : 0.16)).child(v_flex().items_center().child(div().text_size(12.5).font_weight(700).text_color(INK).child(PLANTS[k][2])).child(div().text_size(12).font_weight(700).text_color("#2f566f").child(n ? `${n} grown` : PLANTS[k][1] < 4 ? "very rare" : PLANTS[k][1] < 7 ? "rare" : "not yet"))); }))); }
}

const go = (min, more) => keep({ ...begin(min, Date.now(), more), ...(!more?.rest && { len: min }) });
/** What the timer's buttons do now: what the card and the toy both offer. */
export const turns = (m) => { const f = m.focus, now = Date.now(), len = m.len; return f ? [f.left === undefined ? { id: "pause", text: "Pause", act: () => keep(pause(me(), now)) } : { id: "resume", text: "Carry on", act: () => keep(resume(me(), Date.now())) }, { id: "more", text: "+5 min", act: () => keep(longer(me(), 5)) }, { id: "stop", text: "Stop", act: () => keep({ focus: null }) }] : [{ id: "less", text: "−", act: () => keep({ len: Math.max(5, len - 5) }) }, { id: "start", text: "Start", act: () => go(len) }, { id: "longer", text: "+", act: () => keep({ len: Math.min(120, len + 5) }) }]; };
/** The dial with the time in it. */
export const face = (m, size) => { const f = m.focus, left = f ? timeLeft(f, Date.now()) : m.len * 60000; return dial(size, f ? left / (f.min * 60000) : 1, f?.rest ? GEL.sky : f?.left !== undefined ? ["#dbe6ec", "#93abba"] : f ? GEL.leaf : GEL.sun, v_flex().items_center().child(div().text_size(size * 0.23).font_weight(700).child(clock(left))).child(div().text_size(Math.max(12, size * 0.085)).font_weight(700).text_color("#2f566f").child(f ? (f.left !== undefined ? "paused" : f.rest ? "break" : "focus") : "minutes"))); };

/** The focus timer and your to-dos, on one card. */
export class Desk {
  constructor(cx) { this.text = field(this, "", (t, cx) => { const more = addTodo(me(), t); if (more) { keep(more); this.text.set_value(""); } cx.notify(); }); cx.timer.after(60, () => this.text.focus()); const beat = (cx) => { if (me().focus) cx.notify(); cx.timer.after(1000, beat); }; beat(cx); }
  draw() {
    const m = me(), f = m.focus, list = [...m.todos.filter((t) => !t.done), ...m.todos.filter((t) => t.done)], done = m.todos.length - m.todos.filter((t) => !t.done).length, sat = m.sat?.day === today() ? m.sat : null, acts = turns(m), rested = !f && m.ended && Date.now() - m.ended < 600000, say = (t, size = 14) => div().text_size(size).font_weight(700).text_color(INK).child(t);
    const big = (o, w, c, h = 40) => pill(o.id, o.text, (_e, cx) => { o.act(); cx.notify(); }, c, w, h).text_size(h > 36 ? 16 : 13.5);
    return sheet("desk")
      .child(h_flex().items_center().child(say("Focus", 16).flex_1()).child(button("desk-x", "close", "Close this card", () => closeOverlay(props().overlay), 24)))
      .child(h_flex().flex_none().gap(18).items_center().child(face(m, 172)).child(v_flex().flex_1().min_w(0).gap(10)
        .child(f ? v_flex().gap(3).child(say(f.rest ? "Have a stretch" : (f.on ?? "Deep in it"), 15)).child(small(f.rest ? "Your agents carry on." : f.left !== undefined ? "Your pet speaks up about everything." : "I only speak up if an agent needs you.")) : v_flex().gap(3).child(say(rested ? "Nice work!" : "How long?", 15)).child(h_flex().gap(6).children([15, 25, 50].map((n) => tiny(`len-${n}`, String(n), (_e, cx) => { keep({ len: n }); cx.notify(); }).when(m.len === n, (el) => el.bg("#1f7fd4").border_color("#1f7fd4").text_color("#ffffff"))))))
        .child(f ? h_flex().gap(8).child(big(acts[0], 104, f.left === undefined ? GEL.sky : GEL.leaf)).child(big(acts[1], 82, GEL.ice)) : h_flex().gap(8).items_center().child(big(acts[0], 40, GEL.ice)).child(big(acts[1], 98, GEL.leaf)).child(big(acts[2], 40, GEL.ice)))
        .child(f ? tiny("stop", "Stop", (_e, cx) => { acts[2].act(); cx.notify(); }).w(64) : rested ? tiny("rest", "Take a 5 min break", (_e, cx) => { go(5, { rest: true }); cx.notify(); }).w(140) : small(sat ? `Today: ${sat.n} ${sat.n > 1 ? "times" : "time"}, ${sat.min} min` : "Your plant grows twice as fast."))))
      .child(h_flex().mt(4).items_center().child(say("To do", 16).flex_1()).when(done > 0, (el) => el.child(tiny("clear", "Clear done", () => keep({ todos: me().todos.filter((t) => !t.done) })))))
      .child(h_flex().flex_none().child(line(this.text, "todo", "Add something to do")))
      .child(v_flex().id("todos").flex_1().min_h(0).gap(4).overflow_y_scroll().when(!list.length, (el) => el.child(small("Tick one off and your pet gets a treat. Or give it to an agent.")))
        .children(list.map((t) => h_flex().id(`todo-${t.id}`).flex_none().w_full().min_h(40).py(4).px(8).gap(8).rounded(10).items_center().bg(t.done ? "#e9f3f9" : "#ffffff").border_1().border_color("#c3dff0")
          .child(div().id(`tick-${t.id}`).flex_none().size(22).rounded(11).border(2).border_color(t.done ? "#3aa51b" : "#62b2e8").bg(t.done ? "#5cc92f" : "#ffffff").text_color("#ffffff").text_size(12).font_weight(700).flex().items_center().justify_center().cursor_pointer().tooltip(t.done ? "Not done after all" : "Done").hover((s) => s.border_color("#2f9f17")).on_click(() => keep(tick(me(), t.id))).child(t.done ? "✓" : ""))
          .child(div().flex_1().min_w(0).text_size(13.5).text_color(t.done ? "#55788d" : INK).when(!!t.done, (el) => el.line_through()).child(t.t))
          .when(!t.done, (el) => el.child(tiny(`on-${t.id}`, "Focus", (_e, cx) => { go(m.len, { on: t.t }); cx.notify(); })).child(tiny(`give-${t.id}`, "Give to agent", () => { closeOverlay(props().overlay); openStart(t.t); })))
          .child(button(`drop-${t.id}`, "close", "Remove", () => keep({ todos: me().todos.filter((x) => x.id !== t.id) }), 17)))));
  }
}
