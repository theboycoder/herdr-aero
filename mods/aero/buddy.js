// The buddy: a small glossy pet that lives in a toy. It hatches from an egg, tells you when an agent finishes or needs you, naps when
// nothing is running, eats the treats your agents earn, plays, and unlocks hats as it grows. It gets peckish, never sick.
import { div } from "gpui-kit";
import { Input, InputState, h_flex, v_flex } from "gpui-base";
import { agents, closeOverlay, openOverlay, props, setShared, shared } from "herdr";
import { GEL, INK, art, button, glass, label, stop } from "./kit.js";

export const PETS = { duck: ["Puddle", "quack!"], fish: ["Bubbles", "blub blub"], frog: ["Lily", "ribbit!"], ladybug: ["Dot", "bzz!"], smiley: ["Sunny", "wheee!"], wizard: ["Wizzle", "abracadabra!"], cat: ["Mittens", "meow!"] }, NAMES = Object.keys(PETS);
export const HATS = { bow: 2, party: 3, cap: 5, crown: 8 }; // the level each one unlocks at
const HEAD = { duck: [0.47, 0.17, 0.46], fish: [0.47, 0.23, 0.4], frog: [0.5, 0.22, 0.42], ladybug: [0.5, 0.29, 0.46], smiley: [0.5, 0.17, 0.52], cat: [0.56, 0.24, 0.46] }, BASE = { bow: 0.6, party: 0.84, cap: 0.76, crown: 0.76 }; // top of the head and hat size, as shares of the picture
const TICKLED = ["hehe", "again!", "that tickles", "best human"], FINISHED = ["is done!", "finished, go look", "is all done"], HOUR = 3600000;
export const PET_ART = ["egg", "heart", "bubble", "treat", "toy", ...Object.keys(HATS), ...NAMES.flatMap((n) => [n, `${n}-happy`, `${n}-asleep`])];
export const level = (xp) => Math.floor((Math.sqrt(8 * xp + 1) + 1) / 2), any = (list) => list[Date.now() % list.length];

/** Everything about the buddy, shared by the grass and the toy, and kept between starts. */
export const me = () => ({ xp: 0, treats: 3, food: 3, fun: 3, at: Date.now(), names: {}, ...shared("aero-buddy") });
export const keep = (more) => setShared("aero-buddy", { ...me(), ...more });
export const nameOf = (m) => m.names[m.pet] ?? PETS[m.pet]?.[0] ?? "egg";
/** Food and fun out of 5: one food goes every 3 hours, one fun every 4. */
export const needs = (m, now = Date.now()) => { const h = Math.max(0, now - m.at) / HOUR, left = (v, every) => Math.max(0, Math.min(5, v - h / every)); return { food: left(m.food, 3), fun: left(m.fun, 4) }; };
export const feed = (m, now) => { const n = needs(m, now); return m.treats < 1 ? "no treats left, my agents bring them" : n.food > 4.4 ? "so full" : { ...m, food: Math.min(5, n.food + 1.5), fun: n.fun, at: now, treats: m.treats - 1, xp: m.xp + 1 }; };
export const played = (m, popped, now) => { const n = needs(m, now); return { ...m, food: n.food, fun: Math.min(5, n.fun + popped / 3), at: now }; };
export const wardrobe = (m) => [null, ...Object.keys(HATS).filter((h) => level(m.xp) >= HATS[h])];
export const opens = (l) => Object.keys(HATS).find((h) => HATS[h] === l);

const face = (m, happy, awake) => (!m.pet ? "egg" : happy ? `${m.pet}-happy` : awake ? m.pet : `${m.pet}-asleep`);
const hat = (m, size) => { const at = HEAD[m.pet]; if (!m.hat || !at) return div(); const w = at[2] * size * 1.25; return art(m.hat).absolute().left(at[0] * size - w / 2).top(at[1] * size - BASE[m.hat] * w).size(w); };
const move = (el, id, m, happy, awake, y) => (m.pet ? el.id(`${id}-${m.pet}-${happy}-${awake}`).loop("top", happy ? { from: y, to: y - 7, period: 420 } : awake ? { from: y, to: y - (m.pet === "fish" ? 6 : 2), period: m.pet === "fish" ? 2600 : 1700 } : { from: y, to: y + 2, period: 3400 }) : el.id(`${id}-egg`).top(y));
export const openToy = () => openOverlay({ mod: "aero", kind: "window", frame: "none", key: "aero-toy", keep: true, width: 340, height: 370, props: { role: "toy" } });

/** On the grass. */
export class Buddy {
  say(cx, text, { happy = false, go = null, ms = 6000 } = {}) { const line = (this.line = { text, happy, go }); cx.timer.after(ms, (cx) => { if (this.line === line) { this.line = null; cx.notify(); } }); }

  /** What changed since the last look at your agents. */
  notice(cx, list, name) {
    const was = this.was; this.was = new Map(list.map((a) => [a.address, a.status])); if (!was) return; let m = me(), fresh = m;
    for (const a of list) {
      const before = was.get(a.address);
      if (a.status === "blocked" && before && before !== "blocked") this.say(cx, `${name(a)} needs you`, { go: a, ms: 12000 });
      else if (before === "working" && (a.status === "done" || a.status === "idle")) {
        const old = level(m.xp); if (m.pet) m = { ...m, xp: m.xp + 1, treats: Math.min(20, m.treats + 1) }; const now = level(m.xp); // an egg passes on the news but learns nothing
        this.say(cx, now === old ? `${name(a)} ${any(FINISHED)}` : opens(now) ? `level ${now}! I got a new hat` : `level ${now}!`, { happy: true, go: a, ms: 8000 });
      }
    }
    if (m !== fresh) cx.timer.after(0, () => keep({ xp: m.xp, treats: m.treats }));
  }

  draw(open) {
    const m = me(), line = this.line, awake = !!line || agents().some((a) => a.status !== "idle"), hungry = m.pet && needs(m).food < 1;
    if (m.away) return v_flex().id("buddy-away").flex_none().w(118).h_full().justify_end().items_center().cursor_pointer().tooltip("Call it back").on_click(() => { keep({ away: false }); openToy(); }).child(art("toy").w(61).h(66)).child(label(`${nameOf(m)} is inside`, GEL.ice));
    return v_flex().id("buddy").relative().flex_none().w(118).h_full().justify_end().items_center().cursor_pointer().on_click(openToy).on_hover((on, cx) => { this.over = on; cx.notify(); })
      .child(div().relative().w(118).h(84)
        .when(m.pet !== "fish", (el) => el.child(div().absolute().left(30).top(77).w(58).h(8).rounded(4).bg("#0a3d0a4d")))
        .child(move(div().absolute().left(17).size(84), "pet", m, !!line?.happy, awake, 1).child(art(face(m, line?.happy, awake)).absolute().left(0).top(0).size(84)).child(hat(m, 84)))
        .when(!!m.pet && !!line?.happy, (el) => el.child(art("heart").id("heart").absolute().left(84).size(22).loop("top", { from: 14, to: -2, period: 900 })))
        .when(hungry && !line, (el) => el.child(div().absolute().left(86).top(4).size(26).rounded(13).bg("#fffffff0").flex().items_center().justify_center().child(art("treat").size(20))))
        .when(!!this.over && !!m.pet, (el) => el.child(div().absolute().left(8).top(4).child(button("buddy-in", "close", "Send it inside", (e, cx) => { stop(e, cx); keep({ away: true }); }, 20)))))
      .child(label(m.pet ? `${nameOf(m)}, level ${level(m.xp)}` : "tap to hatch", GEL.leaf).text_color("#ffffff"))
      .when(!!line, (el) => el.child(h_flex().id("says").absolute().right(120).top(26).max_w(230).px(13).py(8).rounded(16).bg("#fffffff5").shadow_md().text_size(12).font_weight(700).text_color(INK)
          .when(!!line.go, (x) => x.on_click((e, cx) => { stop(e, cx); this.line = null; open(line.go); cx.notify(); })).child(line.text))
        .child(div().absolute().right(108).top(50).size(10).rounded(5).bg("#fffffff5")).child(div().absolute().right(99).top(59).size(6).rounded(3).bg("#fffffff5")));
  }
}

const W = 232, H = 195, SIZE = 118; // the toy's screen, and the pet on it
/** The toy it lives in: feed it, play with it, dress it, name it, or meet the others. */
export class Toy {
  constructor(cx) { this.cracks = 0; const tick = (cx) => { cx.notify(); cx.timer.after(20000, tick); }; cx.timer.after(20000, tick); }
  say(cx, text, happy = true, ms = 2200) { const line = (this.line = { text, happy }); cx.timer.after(ms, (cx) => { if (this.line === line) { this.line = null; cx.notify(); } }); cx.notify(); }

  tap(cx) {
    const m = me(); if (m.pet) { this.love = (this.love ?? 0) + 1; return this.say(cx, any([PETS[m.pet][1], ...TICKLED]), true, 1800); }
    if (++this.cracks < 3) return this.say(cx, ["tap tap", "it moved!"][this.cracks - 1], false, 1500);
    const pet = any(NAMES); keep({ pet, at: Date.now() }); this.say(cx, `hi! I'm ${PETS[pet][0]}`, true, 4000);
  }
  feed(cx) { const now = Date.now(), next = feed(me(), now); if (this.eating) return; if (typeof next === "string") return this.say(cx, next, false, 2600); this.eating = true; cx.notify(); cx.timer.after(800, (cx) => { this.eating = false; keep(next); this.say(cx, "yum!"); }); }
  dress(cx) { const m = me(), all = wardrobe(m); if (m.pet === "wizard") return this.say(cx, "I have the best hat already"); if (all.length < 2) return this.say(cx, "first hat at level 2", false); const hat = all[(all.indexOf(m.hat ?? null) + 1) % all.length]; keep({ hat }); this.say(cx, hat ? "how do I look?" : "au naturel"); }
  swap(cx, by) { const m = me(); if (!m.pet) return; const pet = NAMES[(NAMES.indexOf(m.pet) + by + NAMES.length) % NAMES.length]; keep({ pet }); this.say(cx, PETS[pet][1], true, 1200); }
  rename(cx) { if (!me().pet) return; const s = (this.naming = InputState.new({ value: nameOf(me()) })); s.on("submit", (_e, cx) => { const n = s.value().replace(/\s+/g, " ").trim().slice(0, 14); if (n) { const m = me(); keep({ names: { ...m.names, [m.pet]: n } }); } this.naming = null; cx.notify(); }); cx.timer.after(60, () => s.focus()); cx.notify(); }

  /** Ten bubbles float up; pop as many as you can. */
  play(cx) {
    if (this.game || !me().pet) return; const from = Date.now(); this.game = Array.from({ length: 10 }, (_, i) => ({ i, x: 8 + ((i * 67 + from) % (W - 56)), at: from + i * 620, popped: false }));
    const step = (cx) => { const now = Date.now(); if (now < from + 9600 && this.game.some((b) => !b.popped)) { cx.notify(); return cx.timer.after(33, step); } const n = this.game.filter((b) => b.popped).length; this.game = null; keep(played(me(), n, now)); this.say(cx, n > 9 ? "all ten, wow!" : n ? `${n} of 10!` : "you missed them all", n > 0, 3000); }; step(cx);
  }

  draw() {
    const m = me(), n = needs(m), line = this.line, awake = !!line || !!this.game || !!this.eating || agents().some((a) => a.status !== "idle"), now = Date.now(), y = m.pet === "fish" ? 58 : 66;
    const meter = (pic, v, side) => h_flex().absolute().top(9)[side](11).gap(3).items_center().px(7).py(4).rounded(11).bg("#ffffffc7").child(art(pic).size(14)).children([0, 1, 2, 3, 4].map((i) => div().size(7).rounded(3.5).bg(v > i + 0.25 ? (side === "left" ? "#f0384a" : "#f0509a") : "#0c345426")));
    const knob = (id, pic, tip, act, left, top, count, gel = ["#ffffff", "#bfeaff"]) => glass(div().id(id).absolute().size(46).rounded(23).cursor_pointer().tooltip(tip).accessibility_label(tip).shadow_md().hover((s) => s.opacity(0.85)).on_mouse_down("left", stop).on_click((_e, cx) => act(cx)), [46, 46, 23], gel).absolute().left(left).top(top).child(art(pic).absolute().left(8).top(8).size(30))
      .when(count != null, (el) => el.child(div().absolute().left(30).top(-3).min_w(18).h(18).px(4).rounded(9).bg("#f0384a").text_color("#ffffff").text_size(10.5).font_weight(700).flex().items_center().justify_center().child(String(count))));
    const turn = (id, text, by, side) => div().id(id).absolute().top(92)[side](6).size(24).rounded(12).bg("#ffffffb0").text_color(INK).text_size(15).font_weight(700).flex().items_center().justify_center().cursor_pointer().tooltip("Another buddy").hover((s) => s.bg("#ffffff")).on_mouse_down("left", stop).on_click((_e, cx) => this.swap(cx, by)).child(text);
    return div().id("toy").relative().w(340).h(370).child(art("toy").absolute().left(0).top(0).w(340).h(370))
      .child(div().absolute().left(54).top(60).w(W).h(H).rounded(22).overflow_hidden()
        .when(!!m.pet, (el) => el.child(meter("treat", n.food, "left")).child(meter("heart", n.fun, "right")).when(!this.game, (x) => x.child(turn("before", "‹", -1, "left")).child(turn("after", "›", 1, "right"))))
        .child(div().absolute().left(W / 2 - 40).top(y + SIZE - 12).w(80).h(9).rounded(5).bg("#0a3d0a40"))
        .child(move(div().absolute().left((W - SIZE) / 2).size(SIZE), "toy-pet", m, !!line?.happy, awake, y).cursor_pointer().on_mouse_down("left", stop).on_click((_e, cx) => this.tap(cx)).child(art(face(m, line?.happy, awake)).absolute().left(0).top(0).size(SIZE)).child(hat(m, SIZE)))
        .when(!!this.eating, (el) => el.child(art("treat").id("bite").absolute().left(W / 2 + 14).size(38).loop("top", { from: 116, to: 122, period: 180 })))
        .when(!!m.pet && !!line?.happy, (el) => el.child(art("heart").id(`love-${this.love ?? 0}`).absolute().left(160).size(24).loop("top", { from: 74, to: 52, period: 900 })))
        .when(!!this.game, (el) => el.children(this.game.filter((b) => !b.popped && now > b.at).map((b) => art("bubble").id(`b-${b.i}`).absolute().left(b.x).top(H - ((now - b.at) / 3600) * (H + 44)).size(44).cursor_pointer().on_mouse_down("left", (e, cx) => { stop(e, cx); b.popped = true; cx.notify(); }))))
        .when(!!line, (el) => el.child(h_flex().absolute().left(0).right(0).top(36).justify_center().child(div().max_w(200).px(11).py(5).rounded(13).bg("#fffffff5").shadow_sm().text_size(11.5).font_weight(700).text_color(INK).child(line.text)))))
      .child(h_flex().absolute().left(70).top(266).w(200).h(24).justify_center().items_center()
        .child(this.naming ? Input.new(this.naming).id("name-it").w(150).h(24).px(8).rounded(12).bg("#ffffff").text_size(13).text_color(INK) : div().id("name").text_size(14).font_weight(700).text_color(INK).when(!!m.pet, (el) => el.cursor_pointer().tooltip("Rename").on_mouse_down("left", stop).on_click((_e, cx) => this.rename(cx))).child(m.pet ? `${nameOf(m)}, level ${level(m.xp)}` : "tap the egg")))
      .when(!!m.pet, (el) => el.child(knob("feed", "treat", "Feed: agents bring a treat when they finish", (cx) => this.feed(cx), 88, 294, m.treats)).child(knob("play", "bubble", "Play: pop the bubbles", (cx) => this.play(cx), 147, 304, null, GEL.sky)).child(knob("dress", "party", "Hats", (cx) => this.dress(cx), 206, 294)))
      .child(div().absolute().left(262).top(30).child(button("toy-x", "close", "Close", () => closeOverlay(props().overlay), 24)));
  }
}
