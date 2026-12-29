// The toy the pet lives in: a glass egg with a little screen, eight icons and three buttons. Everything can be clicked, or reached with the buttons.
import { div } from "gpui-kit";
import { Input, InputState, h_flex, v_flex } from "gpui-base";
import { agents, closeOverlay, props } from "herdr";
import { clock, drawn, lively, openDesk, openGarden, pic } from "./buddy.js";
import { GEL, INK, art, button, glass, stop } from "./kit.js";
import { CALLED, CLOTHES, COLORS, KINDS, PETS, PLACES, SHELLS, any, cheer, colorOf, dress, feed, keep, level, me, nameOf, needs, starts, wearing } from "./pet.js";

const W = 284, H = 260, BAR = 45, PET = 120, TICKLED = ["hehe", "again!", "that tickles", "best human"]; // the screen, its rows of icons, and the pet
const ICONS = [["feed", "Feed"], ["play", "Play"], ["dress", "Closet"], ["friends", "Friends"], ["focus", "Focus"], ["desk", "To do"], ["garden", "Garden"], ["me", "Level"]], TABS = ["color", "hat", "face", "neck", "place", "shell"];
const cap = (t) => t[0].toUpperCase() + t.slice(1), floor = (game) => (game ? H - 10 : H - BAR - 3), TITLES = { play: "Play", dress: "Closet", friends: "Friends", focus: "Focus timer", me: "Level" };

export class Toy {
  constructor(cx) { this.cracks = 0; this.at = 0; this.mode = null; this.tab = "hat"; this.pick = 0; const beat = (cx) => { cx.notify(); cx.timer.after(this.mode === "focus" ? 1000 : 20000, beat); }; beat(cx); this.soon(cx); }
  /** Pictures show a moment after they're first asked for. */
  soon(cx) { for (const ms of [90, 350, 1000]) cx.timer.after(ms, (cx) => cx.notify()); }
  say(cx, text, happy = true, ms = 2200) { const said = (this.line = { text, happy }); cx.timer.after(ms, (cx) => { if (this.line === said) { this.line = null; cx.notify(); } }); cx.notify(); }
  /** Begins on what it has on now. */
  start() { this.hint = null; this.pick = this.mode ? Math.max(0, this.options(me()).findIndex((o) => o.on)) : 0; }
  go(cx, mode) { this.mode = mode; this.start(); this.soon(cx); cx.notify(); if (mode === "focus") cx.timer.after(1000, (cx) => cx.notify()); }

  tap(cx) {
    const m = me(); if (m.pet) { this.love = (this.love ?? 0) + 1; return this.say(cx, any([PETS[m.pet][1], ...TICKLED]), true, 1800); }
    if (++this.cracks < 3) return this.say(cx, ["tap tap", "it moved!"][this.cracks - 1], false, 1500);
    const pet = any(KINDS); keep({ pet, at: Date.now() }); this.soon(cx); this.say(cx, `hi! I'm ${PETS[pet][0]}`, true, 4000);
  }
  feed(cx) { const now = Date.now(), next = feed(me(), now); if (this.eating) return; if (typeof next === "string") return this.say(cx, next, false, 2600); this.eating = true; cx.notify(); cx.timer.after(900, (cx) => { this.eating = false; keep(next); this.say(cx, "yum!"); }); }
  rename(cx) { const s = (this.naming = InputState.new({ value: nameOf(me()) })); s.on("submit", (_e, cx) => { const n = s.value().replace(/\s+/g, " ").trim().slice(0, 14), m = me(); if (n) keep({ names: { ...m.names, [m.pet]: n } }); this.naming = null; cx.notify(); }); cx.timer.after(60, () => s.focus()); cx.notify(); }

  /** Games: bubbles float up to be popped, treats fall to be caught by the pet, which follows the mouse, and its toy can be thrown. */
  play(cx, kind) {
    const from = Date.now(), n = kind === "throw" ? 1 : 12, every = kind === "pop" ? 560 : 700, last = kind === "throw" ? 1300 : 3400; this.mode = null; this.x = W / 2;
    const game = (this.game = { kind, from, got: 0, things: Array.from({ length: n }, (_, i) => ({ i, x: 12 + ((i * 67 + from) % (W - 64)), at: from + i * every })) });
    const step = (cx) => {
      const now = Date.now(); if (this.game !== game) return;
      if (kind === "catch") for (const b of game.things) { const y = ((now - b.at) / 2200) * floor(true); if (!b.gone && y > floor(true) - PET + 6 && y < floor(true) - 40 && Math.abs(b.x + 18 - this.x) < 36) { b.gone = true; game.got++; } }
      if (now < from + n * every + last - every && game.things.some((b) => !b.gone)) { cx.notify(); return cx.timer.after(33, step); }
      this.game = null; if (kind === "throw") { keep(cheer(me(), 1, now)); return this.say(cx, "again! again!"); }
      keep(cheer(me(), game.got / 4, now)); this.say(cx, game.got === n ? `all ${n}, wow!` : game.got ? `${game.got} of ${n}!` : "none this time", game.got > 0, 3000);
    }; step(cx);
  }

  open(cx, i = this.at) {
    this.at = i; const id = ICONS[i][0]; if (this.game) return;
    if (id === "feed") { this.mode = null; return this.feed(cx); } if (id === "desk") return openDesk(); if (id === "garden") return openGarden();
    this.go(cx, this.mode === id ? null : id);
  }
  /** The three buttons: back, choose, the next one. */
  press(cx, b) {
    const m = me(); if (!m.pet) return this.tap(cx); if (this.game) return void (this.game = null); const all = this.mode ? this.options(m) : ICONS;
    if (b === 0) { if (this.mode) this.go(cx, null); else closeOverlay(props().overlay); } else if (b === 2) { if (this.mode) this.pick = (this.pick + 1) % Math.max(1, all.length); else this.at = (this.at + 1) % ICONS.length; } else if (this.mode) all[this.pick]?.act(cx); else this.open(cx); cx.notify();
  }

  /** What can be chosen on the open screen. */
  options(m) {
    const l = level(m.xp), wear = m.wear[m.pet] ?? {}, put = (more) => (cx) => { keep(more); this.soon(cx); cx.notify(); }, locked = (at) => (cx) => this.say(cx, `at level ${at}`, false, 1600);
    if (this.mode === "play") return [["pop", "Pop the bubbles", div().rounded(17).bg("#54b4ee").child(art("bubble").size(34))], ["catch", "Catch the treats", pic(`eat-${m.pet}`)], ["throw", "Throw the toy", pic(`toy-${m.pet}`)]].map(([id, text, p]) => ({ id, text, p, act: (cx) => this.play(cx, id) }));
    if (this.mode === "friends") return KINDS.map((k) => ({ id: k, on: k === m.pet, text: m.names[k] ?? PETS[k][0], p: pic(`pets/${k}-${colorOf(m, k)}-0`), act: (cx) => { keep({ pet: k }); this.go(cx, null); this.say(cx, PETS[k][1], true, 1400); } }));
    if (this.mode === "focus") return m.focus ? [{ id: "stop", text: "Stop", act: put({ focus: null }) }] : [15, 25, 50].map((n) => ({ id: `f${n}`, text: `${n} min`, act: (cx) => { keep({ focus: { min: n, until: Date.now() + n * 60000 } }); cx.notify(); } }));
    if (this.mode === "me") return [{ id: "rename", text: "Rename", act: (cx) => { this.go(cx, null); this.rename(cx); } }];
    if (this.tab === "color") return Object.keys(COLORS).map((c) => ({ id: c, on: colorOf(m) === c, text: c === "own" ? "Its own color" : cap(c), fill: COLORS[c], p: c === "own" ? pic(`pets/${m.pet}-own-0`) : null, act: put({ color: { ...m.color, [m.pet]: c } }) }));
    if (this.tab === "shell") return Object.keys(SHELLS).map((s) => ({ id: s, on: m.shell === s, text: cap(s), fill: SHELLS[s], act: put({ shell: s }) }));
    if (this.tab === "place") return Object.keys(PLACES).map((p) => ({ id: p, on: m.place === p, lock: PLACES[p] > l ? PLACES[p] : 0, text: cap(p), p: pic(`place-${p}`), wide: true, act: PLACES[p] > l ? locked(PLACES[p]) : put({ place: p }) }));
    if (this.tab === "hat" && m.pet === "wizard") return [];
    return [{ id: "none", on: !wear[this.tab], text: "None", act: put(dress(m, this.tab, null)) }, ...Object.keys(CLOTHES).filter((c) => CLOTHES[c][0] === this.tab).map((c) => ({ id: c, on: wear[this.tab] === c, lock: CLOTHES[c][1] > l ? CLOTHES[c][1] : 0, text: cap(CALLED[c]), p: pic(`icon/${c}`), act: CLOTHES[c][1] > l ? locked(CLOTHES[c][1]) : put(dress(m, this.tab, c)) }))];
  }

  /** One thing to choose, as a tile. Under the pointer, its name shows below. */
  tile(o, i, w, h = w, name = false) {
    const at = this.pick === i, ph = name ? h - 26 : h - 10;
    return v_flex().id(`o-${o.id}`).relative().flex_none().w(w).h(h).rounded(10).border(2).border_color(o.on ? "#3aa51b" : at ? "#1f7fd4" : "#b9d9ec").bg(o.fill ?? (o.on ? "#dff7cf" : "#ffffff")).items_center().justify_center().overflow_hidden().cursor_pointer().accessibility_label(o.text).hover((s) => s.border_color("#1f7fd4").bg(o.fill ?? "#d9efff"))
      .on_hover((on, cx) => { this.hint = on ? o : this.hint === o ? null : this.hint; cx.notify(); }).on_mouse_down("left", stop).on_click((_e, cx) => { this.pick = i; o.act(cx); cx.notify(); })
      .when(!!o.p, (el) => el.child(o.p.w(o.wide ? w - 4 : ph * (name ? 0.8 : 1)).h(o.wide ? (w - 4) * 0.885 : ph).opacity(o.lock ? 0.4 : 1))).when(o.id === "none", (el) => el.child(div().text_size(11).font_weight(700).text_color(INK).child("none")))
      .when(name, (el) => el.child(div().text_size(12.5).font_weight(700).text_color(INK).child(o.text))).when(!!o.lock, (el) => el.child(div().absolute().right(0).bottom(0).px(4).rounded(6).bg("#0c3454").text_color("#ffffff").text_size(11).font_weight(700).child(String(o.lock))));
  }
  /** One thing to choose, as a button. */
  row(o, i, w = 240, h = 48) { const at = this.pick === i; return h_flex().id(`o-${o.id}`).w(w).h(h).px(o.p ? 12 : 4).gap(12).rounded(14).items_center().border(2).border_color(at ? "#1f7fd4" : "#b9d9ec").bg("#ffffff").text_size(15).font_weight(700).text_color(INK).cursor_pointer().hover((s) => s.bg("#1f7fd4").border_color("#1f7fd4").text_color("#ffffff")).on_mouse_down("left", stop).on_click((_e, cx) => { this.pick = i; o.act(cx); cx.notify(); }).when(!!o.p, (el) => el.child(o.p.size(34))).when(!o.p, (el) => el.justify_center()).child(o.text); }

  /** An open menu fills the whole screen, dark on plain light. */
  panel(m) {
    const all = this.options(m), said = (t, size = 14) => div().text_size(size).font_weight(700).text_color(INK).text_center().child(t), l = level(m.xp);
    const box = v_flex().flex_1().min_h(0).w_full().px(9).pb(8).gap(9).items_center().justify_center(), name = this.hint ?? all[this.pick], note = name && (name.lock ? `${name.text}, from level ${name.lock}` : name.text);
    const tab = (t) => div().id(`tab-${t}`).h(26).px(5).rounded(9).flex().items_center().text_size(12.5).font_weight(700).text_color(this.tab === t ? "#ffffff" : INK).bg(this.tab === t ? "#1f7fd4" : "#dcedf8").cursor_pointer().hover((s) => (this.tab === t ? s : s.bg("#b9dcf2"))).on_mouse_down("left", stop).on_click((_e, cx) => { this.tab = t; this.start(); this.soon(cx); cx.notify(); }).child(cap(t));
    const inside = {
      play: () => box.children(all.map((o, i) => this.row(o, i))),
      friends: () => box.child(h_flex().w(262).flex_wrap().gap(5).justify_center().children(all.map((o, i) => this.tile(o, i, 61, 94, true)))),
      focus: () => (m.focus ? box.child(said(clock(m.focus.until - Date.now()), 50)).child(this.row(all[0], 0, 120, 40)) : box.child(pic("clock").size(58)).child(h_flex().gap(7).children(all.map((o, i) => this.row(o, i, 80, 44)))).child(said("I'll keep quiet unless an agent needs you"))),
      me: () => { const a = starts(l), b = starts(l + 1), day = m.today?.day === new Date().toDateString() ? m.today.n : 0, stat = (n, t) => v_flex().w(88).items_center().child(said(String(n), 26)).child(said(t, 13)); return box.child(div().relative().w(244).h(16).rounded(8).bg("#cfe5f3").overflow_hidden().child(div().absolute().left(0).top(0).h(16).w(Math.max(16, (244 * (m.xp - a)) / (b - a))).rounded(8).bg("#4fbb25"))).child(said(`${b - m.xp} more finished agents to level ${l + 1}`)).child(h_flex().child(stat(day, "done today")).child(stat(Object.values(m.found).reduce((x, y) => x + y, 0), "plants")).child(stat(m.focused, "focus min"))).child(this.row(all[0], 0, 120, 36)); },
      dress: () => box.gap(6).justify_start().child(h_flex().gap(2).children(TABS.map(tab))).child(h_flex().flex_1().gap(5).items_center().child(drawn(m, this.line?.happy ? 1 : 0, 112)).child(h_flex().w(168).flex_wrap().gap(4).children(all.map((o, i) => this.tile(o, i, this.tab === "place" ? 53 : 39))).when(!all.length, (el) => el.child(said("The wizard never takes its own hat off"))))).child(div().h(18).child(said(this.line?.text ?? note ?? ""))),
    };
    return v_flex().absolute().left(0).top(0).w(W).h(H).rounded(12).bg("#f4fbff")
      .child(h_flex().flex_none().h(38).px(7).gap(8).items_center().child(div().id("menu-back").size(26).rounded(13).bg("#dcedf8").text_size(17).font_weight(700).text_color(INK).flex().items_center().justify_center().cursor_pointer().tooltip("Back").hover((s) => s.bg("#1f7fd4").text_color("#ffffff")).on_mouse_down("left", stop).on_click((_e, cx) => this.go(cx, null)).child("‹")).child(div().text_size(16).font_weight(700).text_color(INK).child(this.mode === "me" ? `Level ${l}` : TITLES[this.mode])))
      .child(inside[this.mode]());
  }

  draw() {
    const m = me(), n = needs(m), said = this.line, FLOOR = floor(this.game), now = Date.now(), g = this.game, awake = !!said || !!g || !!this.eating || !!m.focus || agents().some((a) => a.status !== "idle"), face = said?.happy || this.eating ? 1 : awake ? 0 : 2, x = g?.kind === "catch" ? this.x - PET * 0.4 : (W - PET * 0.8) / 2;
    const show = { feed: () => pic(`eat-${m.pet}`), play: () => pic(`toy-${m.pet}`), dress: () => pic("icon/party"), friends: () => pic(`pets/${m.pet === "cat" ? "duck" : "cat"}-own-0`), focus: () => pic("clock"), desk: () => pic("list"), garden: () => pic("daisy"), me: () => pic("icon/medal") };
    const icon = ([id, tip], i) => v_flex().id(`i-${id}`).relative().w(66).h(BAR - 4).rounded(10).items_center().justify_center().cursor_pointer().bg(this.at === i ? "#bfe4fb" : "#ffffff00").hover((s) => s.bg("#9fd6f8")).on_mouse_down("left", stop).on_click((_e, cx) => { this.open(cx, i); cx.notify(); }).child(show[id]().w(id === "friends" ? 20 : 25).h(25)).child(div().text_size(12.5).font_weight(700).text_color(INK).child(tip))
      .when(id === "feed" || (id === "desk" && m.todos.some((t) => !t.done)), (el) => el.child(div().absolute().right(12).top(0).min_w(17).h(17).px(4).rounded(9).bg("#e02438").text_color("#ffffff").text_size(11).font_weight(700).flex().items_center().justify_center().child(String(id === "feed" ? m.treats : m.todos.filter((t) => !t.done).length))));
    const bar = (list, from, top) => h_flex().absolute().left(0).right(0).top(top).h(BAR).px(4).justify_between().items_center().bg("#f4fbff").children(list.map((k, i) => icon(k, from + i)));
    const meter = (p, v, side, c) => h_flex().absolute().top(BAR + 6)[side](7).gap(3).items_center().px(7).py(4).rounded(12).bg("#ffffff").child(p.size(17)).children([0, 1, 2, 3, 4].map((i) => div().size(8).rounded(4).bg(v > i + 0.25 ? c : "#cfdfe9")));
    const key = (i, tip, sign) => { const [w, l, t] = i === 1 ? [56, 209, 453] : [48, i ? 285 : 141, 445]; return div().id(`key-${i}`).absolute().left(l).top(t).size(w).rounded(w / 2).shadow_md().flex().items_center().justify_center().cursor_pointer().tooltip(tip).accessibility_label(tip).hover((s) => s.opacity(0.82)).on_mouse_down("left", stop).on_click((_e, cx) => this.press(cx, i)).child(pic("btn").absolute().left(0).top(0).size(w)).child(div().relative().text_size(21).font_weight(700).text_color("#5a3800").child(sign)); };
    const thing = (b) => { const t = (now - b.at) / (g.kind === "pop" ? 3400 : 2200), at = g.kind === "pop" ? H - t * (H + 46) : t * FLOOR, el = (g.kind === "pop" ? art("bubble") : pic(`eat-${m.pet}`)).id(`b-${b.i}`).absolute().left(b.x).top(at).size(g.kind === "pop" ? 46 : 36); return g.kind === "pop" ? el.cursor_pointer().on_mouse_down("left", (e, cx) => { stop(e, cx); if (!b.gone) g.got++; b.gone = true; cx.notify(); }) : el; };
    const fly = g?.kind === "throw" ? (now - g.from) / 1300 : 0;
    return div().id("toy").relative().w(474).h(550).child(pic(`egg-${m.shell}`).absolute().left(0).top(0).w(474).h(550))
      .child(div().id("screen").absolute().left(95).top(137).w(W).h(H).rounded(12).overflow_hidden().on_mouse_down("left", stop).on_mouse_move((e, cx) => { if (g?.kind === "catch" && e.local_position) { this.x = Math.max(34, Math.min(W - 34, e.local_position.x)); cx.notify(); } })
        .child(pic(`place-${m.place}`).absolute().left(-5).top(0).w(294).h(H).rounded(12))
        .when(!m.pet, (el) => el.child(art("egg").id("shell").absolute().left(74).size(130).cursor_pointer().loop("top", { from: 70, to: 65, period: 900 }).on_mouse_down("left", stop).on_click((_e, cx) => this.tap(cx))))
        .when(!!m.pet, (el) => el
          .when(!this.mode, (e2) => e2.child(div().absolute().left(x + 12).top(FLOOR - 9).w(PET * 0.8 - 24).h(8).rounded(4).bg("#0a2d3d40")))
          .when(!g && !this.mode && n.fun < 4.9, (e2) => e2.child(pic(`toy-${m.pet}`).id("its-toy").absolute().left(W - 56).top(FLOOR - 46).size(44).cursor_pointer().tooltip("Throw it").hover((s) => s.opacity(0.8)).on_mouse_down("left", stop).on_click((_e, cx) => this.play(cx, "throw"))))
          .when(!this.mode, (e2) => e2.child(lively(div().absolute().left(x).w(PET * 0.8).h(PET), "toy-pet", m, face, FLOOR - PET + 2).cursor_pointer().on_mouse_down("left", stop).on_click((_e, cx) => this.tap(cx)).child(drawn(m, face, PET))))
          .when(!!g && g.kind !== "throw", (e2) => e2.children(g.things.filter((b) => !b.gone && now > b.at && (now - b.at) / (g.kind === "pop" ? 3400 : 2200) < 1.05).map(thing)))
          .when(fly > 0, (e2) => e2.child(pic(`toy-${m.pet}`).absolute().left(W - 56 - 200 * Math.sin(fly * Math.PI)).top(FLOOR - 46 - 110 * Math.abs(Math.sin(fly * Math.PI * 2))).size(44)))
          .when(!!this.eating, (e2) => e2.child(pic(`eat-${m.pet}`).id("bite").absolute().left(W / 2 + 14).size(46).loop("top", { from: 118, to: 126, period: 170 })))
          .when(!!said?.happy, (e2) => e2.child(art("heart").id(`love-${this.love ?? 0}`).absolute().left(186).size(28).loop("top", { from: 104, to: 80, period: 900 })))
          .when(!this.mode && !g, (e2) => e2.child(meter(pic(`eat-${m.pet}`), n.food, "left", "#f07a1a")).child(meter(art("heart"), n.fun, "right", "#f0509a")))
          .when(!!this.mode, (e2) => e2.child(this.panel(m)))
          .when(!this.mode && !g, (e2) => e2.child(bar(ICONS.slice(0, 4), 0, 0)).child(bar(ICONS.slice(4), 4, H - BAR))))
        .when(!!said && this.mode !== "dress", (el) => el.child(h_flex().absolute().left(0).right(0).top(BAR + 34).justify_center().child(div().max_w(240).px(13).py(6).rounded(14).bg("#ffffff").shadow_md().text_size(14).font_weight(700).text_color(INK).text_center().child(said.text)))))
      .child(h_flex().absolute().left(127).top(412).w(220).h(28).justify_center().items_center()
        .child(this.naming ? Input.new(this.naming).id("name-it").w(180).h(28).px(10).rounded(14).bg("#0d3f63").text_size(14).text_color("#ffffff") : glass(h_flex().id("name").h(27).w(190).rounded(13.5).items_center().justify_center().shadow_sm(), [190, 27, 13.5], ["#ffffff", "#e4f3fd"]).text_size(14).font_weight(700).text_color(INK).when(!!m.pet, (el) => el.cursor_pointer().tooltip("Rename").hover((s) => s.opacity(0.85)).on_mouse_down("left", stop).on_click((_e, cx) => this.rename(cx))).child(div().relative().child(m.pet ? `${nameOf(m)}, level ${level(m.xp)}` : "tap the egg"))))
      .child(key(0, "Back", "‹")).child(key(1, "Choose", "✓")).child(key(2, "Next", "›"))
      .child(div().absolute().left(384).top(80).child(button("toy-x", "close", "Close", () => closeOverlay(props().overlay), 28)));
  }
}
