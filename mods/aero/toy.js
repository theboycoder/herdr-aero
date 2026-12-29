// The toy the pet lives in: a glass egg with a little screen, eight icons and three buttons. Everything can be clicked, or reached with the buttons.
import { div } from "gpui-kit";
import { Input, InputState, h_flex, v_flex } from "gpui-base";
import { agents, closeOverlay, props } from "herdr";
import { drawn, face as timer, lively, openDesk, openGarden, pic, turns } from "./buddy.js";
import { DECK, GAMES, H, ME, TOP, W, ends, flip, hop, pop, start, step } from "./games.js";
import { GEL, INK, art, button, glass, pill, stop } from "./kit.js";
import { CALLED, CLOTHES, COLORS, KINDS, PETS, PLACES, SHELLS, any, cheer, colorOf, dress, feed, keep, level, me, nameOf, needs, starts, wearing } from "./pet.js";

const BAR = 45, PET = 120, FLOOR = H - BAR - 3, TICKLED = ["hehe", "again!", "that tickles", "best human"]; // the rows of icons, and the pet
const ICONS = [["feed", "Feed"], ["play", "Play"], ["dress", "Closet"], ["friends", "Friends"], ["focus", "Focus"], ["desk", "To do"], ["garden", "Garden"], ["me", "Level"]], TABS = ["color", "hat", "face", "neck", "place", "shell"];
const cap = (t) => t[0].toUpperCase() + t.slice(1), TITLES = { play: "Play", dress: "Closet", friends: "Friends", focus: "Focus timer", me: "Level" };

export class Toy {
  constructor(cx) { this.keys = cx.focus_handle(); this.cracks = 0; this.at = 0; this.mode = null; this.tab = "hat"; this.pick = 0; const beat = (cx) => { cx.notify(); cx.timer.after(this.mode === "focus" ? 1000 : 20000, beat); }; beat(cx); this.soon(cx); }
  /** Pictures show a moment after they're first asked for. */
  soon(cx) { for (const ms of [90, 350, 1000, 2500]) cx.timer.after(ms, (cx) => cx.notify()); }
  say(cx, text, happy = true, ms = 2200) { const said = (this.line = { text, happy }); cx.timer.after(ms, (cx) => { if (this.line === said) { this.line = null; cx.notify(); } }); cx.notify(); }
  /** Begins on what it has on now. */
  begin() { this.hint = null; this.pick = this.mode === "focus" ? (me().focus ? 0 : 1) : this.mode ? Math.max(0, this.options(me()).findIndex((o) => o.on)) : 0; }
  go(cx, mode) { this.mode = mode; this.begin(); this.soon(cx); cx.notify(); if (mode === "focus") cx.timer.after(1000, (cx) => cx.notify()); }

  tap(cx) {
    const m = me(); if (m.pet) { this.love = (this.love ?? 0) + 1; return this.say(cx, any([PETS[m.pet][1], ...TICKLED]), true, 1800); }
    if (++this.cracks < 3) return this.say(cx, ["tap tap", "it moved!"][this.cracks - 1], false, 1500);
    const pet = any(KINDS); keep({ pet, at: Date.now() }); this.soon(cx); this.say(cx, `hi! I'm ${PETS[pet][0]}`, true, 4000);
  }
  feed(cx) { const now = Date.now(), next = feed(me(), now); if (this.eating) return; if (typeof next === "string") return this.say(cx, next, false, 2600); this.eating = true; cx.notify(); cx.timer.after(900, (cx) => { this.eating = false; keep(next); this.say(cx, "yum!"); }); }
  rename(cx) { const s = (this.naming = InputState.new({ value: nameOf(me()) })); s.on("submit", (_e, cx) => { const n = s.value().replace(/\s+/g, " ").trim().slice(0, 14), m = me(); if (n) keep({ names: { ...m.names, [m.pet]: n } }); this.naming = null; cx.notify(); }); cx.timer.after(60, () => s.focus()); cx.notify(); }

  play(cx, kind) {
    const g = (this.game = start(kind)); this.mode = null; this.x = W / 2; this.soon(cx); this.keys.focus(); let was = Date.now();
    const beat = (cx) => { if (this.game !== g || g.over) return; const now = Date.now(); step(g, Math.min(0.05, (now - was) / 1000), this.x); was = now; if (g.over) this.finish(g); cx.notify(); cx.timer.after(kind === "pairs" ? 90 : 16, beat); }; beat(cx);
  }
  finish(g) { if (g.paid) return; g.paid = true; g.ended = Date.now(); const m = me(), end = ends(m, g); g.won = end.won; keep({ ...cheer(m, end.fun, Date.now()), ...end.more }); }
  /** Out of a game, back to the list. What you scored so far counts. */
  /** Once more. Not in the first moment, when a click or a space was still meant for the game. */
  again(cx) { if (Date.now() - (this.game.ended ?? 0) > 500) this.play(cx, this.game.kind); }

  quit(cx) { const g = this.game; if (!g) return; if (g.kind !== "pairs" && g.score) this.finish(g); this.game = null; this.go(cx, "play"); }
  /** The space bar hops, Escape leaves. */
  key(e, cx) { const g = this.game; if (!g) return; if (e.key === "escape") this.quit(cx); else if (e.key === "space" || e.key === "up") { if (g.over) this.again(cx); else if (g.kind === "hop") hop(g); } else return; stop(e, cx); cx.notify(); }

  open(cx, i = this.at) {
    this.at = i; const id = ICONS[i][0]; if (this.game) return;
    if (id === "feed") { this.mode = null; return this.feed(cx); } if (id === "desk") return openDesk(); if (id === "garden") { closeOverlay(props().overlay); return openGarden(); }
    this.go(cx, this.mode === id ? null : id);
  }
  /** The three buttons: back, choose, the next one. */
  press(cx, b) {
    const m = me(); if (!m.pet) return this.tap(cx); const g = this.game; if (g) { if (b === 0) this.quit(cx); else if (g.over) this.again(cx); else if (g.kind === "hop") hop(g); return; } const all = this.mode ? this.options(m) : ICONS;
    if (b === 0) { if (this.mode) this.go(cx, null); else closeOverlay(props().overlay); } else if (b === 2) { if (this.mode) this.pick = (this.pick + 1) % Math.max(1, all.length); else this.at = (this.at + 1) % ICONS.length; } else if (this.mode) all[this.pick]?.act(cx); else this.open(cx); cx.notify();
  }

  /** What can be chosen on the open screen. */
  options(m) {
    const l = level(m.xp), wear = m.wear[m.pet] ?? {}, put = (more) => ({ more, act: (cx) => { keep(more); this.soon(cx); cx.notify(); } }), from = (at, more) => (at > l ? { more, lock: at, act: (cx) => this.say(cx, `at level ${at}`, false, 1600) } : put(more));
    if (this.mode === "play") return Object.keys(GAMES).map((k) => ({ id: k, text: GAMES[k][0], note: m.best?.[k] === undefined ? "new" : k === "pairs" ? `best ${m.best[k]} turns` : `best ${m.best[k]}`, p: k === "hop" ? pic("cactus") : k === "catch" ? pic(`eat-${m.pet}`) : k === "pop" ? div().rounded(17).bg("#54b4ee").child(art("bubble").size(30)) : pic("tulip"), act: (cx) => this.play(cx, k) }));
    if (this.mode === "friends") return KINDS.map((k) => ({ id: k, on: k === m.pet, text: m.names[k] ?? PETS[k][0], p: pic(`pets/${k}-${colorOf(m, k)}-0`), act: (cx) => { keep({ pet: k }); this.go(cx, null); this.say(cx, PETS[k][1], true, 1400); } }));
    if (this.mode === "focus") return turns(m).map((o) => ({ ...o, act: (cx) => { o.act(); if (o.id === "start") this.pick = 0; cx.notify(); } }));
    if (this.mode === "me") return [{ id: "rename", text: "Rename", act: (cx) => { this.go(cx, null); this.rename(cx); } }];
    if (this.tab === "color") return Object.keys(COLORS).map((c) => ({ id: c, on: colorOf(m) === c, text: c === "own" ? "Its own color" : cap(c), fill: COLORS[c], p: c === "own" ? pic(`pets/${m.pet}-own-0`) : null, ...put({ color: { ...m.color, [m.pet]: c } }) }));
    if (this.tab === "shell") return Object.keys(SHELLS).map((s) => ({ id: s, on: m.shell === s, text: cap(s), fill: SHELLS[s], ...put({ shell: s }) }));
    if (this.tab === "place") return Object.keys(PLACES).map((p) => ({ id: p, on: m.place === p, text: cap(p), p: pic(`place-${p}`), wide: true, ...from(PLACES[p], { place: p }) }));
    if (this.tab === "hat" && m.pet === "wizard") return [];
    return [{ id: "none", on: !wear[this.tab], text: "None", ...put(dress(m, this.tab, null)) }, ...Object.keys(CLOTHES).filter((c) => CLOTHES[c][0] === this.tab).map((c) => ({ id: c, on: wear[this.tab] === c, text: cap(CALLED[c]), p: pic(`icon/${c}`), ...from(CLOTHES[c][1], dress(m, this.tab, c)) }))];
  }

  /** One thing to choose, as a tile. Under the pointer, its name shows below. */
  tile(o, i, w, h = w, name = false) {
    const at = this.pick === i, ph = name ? h - 26 : h - 6;
    return v_flex().id(`o-${o.id}`).relative().flex_none().w(w).h(h).rounded(10).border(2).border_color(o.on ? "#3aa51b" : at ? "#1f7fd4" : "#b9d9ec").bg(o.fill ?? (o.on ? "#dff7cf" : "#ffffff")).items_center().justify_center().overflow_hidden().cursor_pointer().accessibility_label(o.text).hover((s) => s.border_color("#1f7fd4").bg(o.fill ?? "#d9efff"))
      .on_hover((on, cx) => { if (on) this.hint = o; else if (this.hint?.id === o.id) this.hint = null; this.soon(cx); cx.notify(); }).on_mouse_down("left", stop).on_click((_e, cx) => { this.pick = i; o.act(cx); cx.notify(); })
      .when(!!o.p, (el) => el.child(o.p.w(o.wide ? w - 4 : ph * (name ? 0.8 : 1)).h(o.wide ? (w - 4) * 0.885 : ph).opacity(o.lock ? 0.4 : 1))).when(o.id === "none", (el) => el.child(div().text_size(11).font_weight(700).text_color(INK).child("none")))
      .when(name, (el) => el.child(div().text_size(12.5).font_weight(700).text_color(INK).child(o.text))).when(!!o.lock, (el) => el.child(div().absolute().right(0).bottom(0).px(4).rounded(6).bg("#0c3454").text_color("#ffffff").text_size(11).font_weight(700).child(String(o.lock))));
  }
  /** One thing to choose, as a button. */
  row(o, i, w = 240, h = 48) { const at = this.pick === i; return h_flex().id(`o-${o.id}`).w(w).h(h).px(o.p ? 12 : 4).gap(12).rounded(14).items_center().border(2).border_color(at ? "#1f7fd4" : "#b9d9ec").bg("#ffffff").text_size(15).font_weight(700).text_color(INK).cursor_pointer().hover((s) => s.bg("#1f7fd4").border_color("#1f7fd4").text_color("#ffffff")).on_mouse_down("left", stop).on_click((_e, cx) => { this.pick = i; o.act(cx); cx.notify(); }).when(!!o.p, (el) => el.child(o.p.w(o.id === "hop" || o.id === "pairs" ? 27 : 30).h(o.id === "hop" || o.id === "pairs" ? 32 : 30))).when(!o.p, (el) => el.justify_center()).child(o.text).when(!!o.note, (el) => el.child(div().flex_1()).child(div().text_size(12.5).child(o.note))); }
  /** The pet in its place, w by h px. What's under the pointer is tried on first. */
  scene(m, w, h) { const tall = h - 8, wide = Math.max(w, h * 1.13), high = wide / 1.13; return div().relative().flex_none().w(w).h(h).overflow_hidden().rounded(4).border(2).border_color("#62b2e8").child(pic(`place-${m.place}`).absolute().left((w - wide) / 2 - 2).top(h - high - 2).w(wide).h(high)).child(div().absolute().left(w / 2 - tall * 0.4 - 2).top(2).child(drawn(m, this.line?.happy ? 1 : 0, tall))); }

  /** How it would look with what's under the pointer. */
  seen(m) { return this.mode === "dress" && this.hint?.more ? { ...m, ...this.hint.more } : m; }

  /** An open menu fills the whole screen, dark on plain light. */
  panel(m) {
    const all = this.options(m), said = (t, size = 14) => div().text_size(size).font_weight(700).text_color(INK).text_center().child(t), l = level(m.xp);
    const box = v_flex().flex_1().min_h(0).w_full().px(9).pb(8).gap(9).items_center().justify_center(), name = this.hint ?? all[this.pick], note = name && (name.lock ? `${name.text}, from level ${name.lock}` : name.text);
    const tab = (t) => div().id(`tab-${t}`).h(26).px(5).rounded(9).flex().items_center().text_size(12.5).font_weight(700).text_color(this.tab === t ? "#ffffff" : INK).bg(this.tab === t ? "#1f7fd4" : "#dcedf8").cursor_pointer().hover((s) => (this.tab === t ? s : s.bg("#b9dcf2"))).on_mouse_down("left", stop).on_click((_e, cx) => { this.tab = t; this.begin(); this.soon(cx); cx.notify(); }).child(cap(t));
    const seen = this.seen(m), inside = {
      play: () => box.gap(6).children(all.map((o, i) => this.row(o, i, 252, 46))),
      friends: () => box.child(h_flex().w(262).flex_wrap().gap(5).justify_center().children(all.map((o, i) => this.tile(o, i, 61, 94, true)))),
      focus: () => box.gap(12).child(timer(m, 148)).child(h_flex().gap(7).children(all.map((o, i) => this.row(o, i, o.text.length < 2 ? 46 : m.focus ? 82 : 110, 42)))),
      me: () => { const a = starts(l), b = starts(l + 1), day = m.today?.day === new Date().toDateString() ? m.today.n : 0, stat = (n, t) => v_flex().w(88).items_center().child(said(String(n), 26)).child(said(t, 13)); return box.child(div().relative().w(244).h(16).rounded(8).bg("#cfe5f3").overflow_hidden().child(div().absolute().left(0).top(0).h(16).w(Math.max(16, (244 * (m.xp - a)) / (b - a))).rounded(8).bg("#4fbb25"))).child(said(`${b - m.xp} more finished agents to level ${l + 1}`)).child(h_flex().child(stat(day, "done today")).child(stat(Object.values(m.found).reduce((x, y) => x + y, 0), "plants")).child(stat(m.focused, "focus min"))).child(this.row(all[0], 0, 120, 36)); },
      dress: () => box.gap(6).justify_start().child(h_flex().gap(2).children(TABS.map(tab))).child(this.tab === "place" ? v_flex().flex_1().gap(6).items_center().justify_center().child(this.scene(seen, 262, 108)).child(h_flex().gap(4).children(all.map((o, i) => this.tile(o, i, 40, 36)))) : h_flex().flex_1().gap(6).items_center().child(this.scene(seen, 94, 128)).child(h_flex().w(168).flex_wrap().gap(4).children(all.map((o, i) => this.tile(o, i, 39))).when(!all.length, (el) => el.child(said("The wizard never takes its own hat off"))))).child(div().h(18).child(said(this.line?.text ?? note ?? ""))),
    };
    return v_flex().absolute().left(0).top(0).w(W).h(H).rounded(12).bg("#f4fbff")
      .child(h_flex().flex_none().h(38).px(7).gap(8).items_center().child(div().id("menu-back").size(26).rounded(13).bg("#dcedf8").text_size(17).font_weight(700).text_color(INK).flex().items_center().justify_center().cursor_pointer().tooltip("Back").hover((s) => s.bg("#1f7fd4").text_color("#ffffff")).on_mouse_down("left", stop).on_click((_e, cx) => this.go(cx, null)).child("‹")).child(div().text_size(16).font_weight(700).text_color(INK).child(this.mode === "me" ? `Level ${l}` : TITLES[this.mode])))
      .child(inside[this.mode]());
  }

  /** A game being played: a bar with lives, points and the way out, and everything that moves under it. */
  stage(el, m, g) {
    const F = 250, blink = g.hurt > 0 && Math.floor(g.t * 9) % 2 ? 0.35 : 1, happy = g.marks.some((k) => !k.bad) ? 1 : 0, text = (t, size) => div().text_size(size).font_weight(700).text_color(INK).child(t), at = (p, x, y, w, h = w) => p.absolute().left(x - w / 2).top(y - h / 2).w(w).h(h), look = (k) => (k === "treat" ? pic(`eat-${m.pet}`) : k === "heart" ? art("heart") : pic(k)), pairs = g.kind === "pairs";
    const pet = (x, y, tall) => div().absolute().left(x - tall * 0.4).top(F - y - tall + 3).opacity(blink).child(drawn(m, happy, tall)), shadow = (x) => div().absolute().left(x - 24).top(F - 4).w(48).h(7).rounded(4).bg("#0a2d3d40");
    const moving = {
      hop: () => el.children([0, 1, 2, 3, 4, 5].map((i) => div().absolute().left(((((i * 58 - g.gone) % 348) + 348) % 348) - 30).top(F + 3).w(20 + (i % 3) * 8).h(3).rounded(2).bg("#ffffff90"))).child(shadow(ME)).children(g.things.map((o) => (o.bad ? (o.k === "pot" ? at(pic("pot"), o.x, F - 20, 42) : pic(o.k).absolute().left(o.x - 33).top(F - 70).w(66).h(78)) : at(look(o.k), o.x, F - o.up, 32)).id(`o-${o.id}`))).child(pet(ME, g.y, 80)),
      catch: () => el.child(shadow(g.x)).child(pet(g.x, 0, 84)).children(g.things.map((o) => at(look(o.k), o.x, o.y, o.bad ? 40 : 34).id(`o-${o.id}`))),
      pop: () => el.children(g.things.map((o) => at(div(), o.x, o.y, o.r * 2).id(`o-${o.id}`).rounded(o.r).bg(o.bad ? "#e0402c80" : "#3aa8f055").cursor_pointer().on_mouse_down("left", (e, cx) => { stop(e, cx); pop(g, o.id); if (g.over) this.finish(g); cx.notify(); }).child(art("bubble").absolute().left(0).top(0).size(o.r * 2)).when(!!o.k, (b) => b.child(look(o.k).absolute().left(o.r * 0.45).top(o.r * 0.45).size(o.r * 1.1))))),
      pairs: () => el.child(div().absolute().left(0).top(0).w(W).h(H).bg("#f4fbff")).child(h_flex().absolute().left(9).top(TOP + 5).w(268).flex_wrap().gap(5).children(g.cards.map((c, i) => div().id(`c-${i}`).w(62).h(68).rounded(10).border(2).border_color(c.done ? "#3aa51b" : c.up ? "#62b2e8" : "#ffffff").bg(c.done ? "#dff7cf" : c.up ? "#ffffff" : "#3a9fe8").flex().items_center().justify_center().when(!c.up, (x) => x.shadow_sm().cursor_pointer().hover((s) => s.bg("#1f7fd4")).child(art("bubble").size(34))).on_mouse_down("left", (e, cx) => { stop(e, cx); flip(g, i); if (g.over) this.finish(g); for (const ms of [0, 120]) cx.timer.after(ms, (cx) => cx.notify()); }).when(c.up, (x) => x.child(pic(c.k).w(49).h(58)))))),
    }; moving[g.kind]();
    const best = me().best?.[g.kind], points = `${g.score} ${pairs ? (g.score === 1 ? "turn" : "turns") : g.score === 1 ? "point" : "points"}`;
    return el.children(g.marks.map((k, i) => div().id(`m-${i}`).absolute().left(k.x - 40).top(k.y - 34 * k.t - 10).w(80).flex().justify_center().text_size(17).font_weight(700).text_color(k.bad ? "#d0230f" : "#1d7a0c").child(div().px(7).rounded(9).bg("#ffffffd9").child(k.text))))
      .when(g.t < 2.4 && !g.over && !pairs, (x) => x.child(h_flex().absolute().left(0).right(0).top(TOP + 14).justify_center().child(div().px(12).py(5).rounded(13).bg("#ffffff").shadow_md().child(text(GAMES[g.kind][1], 13.5)))))
      .child(h_flex().absolute().left(0).top(0).w(W).h(TOP).pl(9).pr(6).items_center().bg("#f4fbff").child(h_flex().w(86).gap(2).children(pairs ? [text("Pairs", 15)] : [0, 1, 2].map((i) => art("heart").size(20).opacity(i < g.hearts ? 1 : 0.2)))).child(div().flex_1().flex().justify_center().child(text(pairs ? points : String(g.score), pairs ? 15 : 20))).child(h_flex().w(86).justify_end().child(div().id("quit").h(24).px(9).rounded(12).flex().items_center().text_size(13).font_weight(700).text_color("#ffffff").bg("#e0402c").cursor_pointer().tooltip("Stop playing (Esc)").hover((s) => s.bg("#a81f0e")).on_mouse_down("left", stop).on_click((_e, cx) => this.quit(cx)).child("Exit"))))
      .when(g.over, (x) => x.child(v_flex().absolute().left(22).top(TOP + 26).w(W - 44).py(14).gap(9).items_center().rounded(16).bg("#ffffff").shadow_lg().on_mouse_down("left", stop).child(text(g.won ? "New best!" : pairs ? "All found!" : "Game over", 21)).child(text(g.won ? `${points}, and 2 treats` : best ? `${points}, best is ${best}` : "Have another go!", 14)).child(h_flex().gap(8).child(pill("again", "Play again", (_e, cx) => this.again(cx), GEL.leaf, 106, 34).text_size(14)).child(pill("others", "More games", (_e, cx) => this.quit(cx), GEL.ice, 110, 34).text_size(13)))));
  }

  draw() {
    const m = me(), n = needs(m), said = this.line, g = this.game, awake = !!said || !!g || !!this.eating || !!m.focus || agents().some((a) => a.status !== "idle"), face = said?.happy || this.eating ? 1 : awake ? 0 : 2, x = (W - PET * 0.8) / 2;
    const show = { feed: () => pic(`eat-${m.pet}`), play: () => pic(`toy-${m.pet}`), dress: () => pic("icon/party"), friends: () => pic(`pets/${m.pet === "cat" ? "duck" : "cat"}-own-0`), focus: () => pic("clock"), desk: () => pic("list"), garden: () => pic("daisy"), me: () => pic("icon/medal") };
    const icon = ([id, tip], i) => v_flex().id(`i-${id}`).relative().w(66).h(BAR - 4).rounded(10).items_center().justify_center().cursor_pointer().bg(this.at === i ? "#bfe4fb" : "#ffffff00").hover((s) => s.bg("#9fd6f8")).on_mouse_down("left", stop).on_click((_e, cx) => { this.open(cx, i); cx.notify(); }).child(show[id]().w(id === "friends" || id === "garden" ? 21 : 25).h(25)).child(div().text_size(12.5).font_weight(700).text_color(INK).child(tip))
      .when(id === "feed" || (id === "desk" && m.todos.some((t) => !t.done)), (el) => el.child(div().absolute().right(12).top(0).min_w(17).h(17).px(4).rounded(9).bg("#e02438").text_color("#ffffff").text_size(11).font_weight(700).flex().items_center().justify_center().child(String(id === "feed" ? m.treats : m.todos.filter((t) => !t.done).length))));
    const bar = (list, from, top) => h_flex().absolute().left(0).right(0).top(top).h(BAR).px(4).justify_between().items_center().bg("#f4fbff").children(list.map((k, i) => icon(k, from + i)));
    const meter = (p, v, side, c) => h_flex().absolute().top(BAR + 6)[side](7).gap(3).items_center().px(7).py(4).rounded(12).bg("#ffffff").child(p.size(17)).children([0, 1, 2, 3, 4].map((i) => div().size(8).rounded(4).bg(v > i + 0.25 ? c : "#cfdfe9")));
    const key = (i, tip, sign) => { const [w, l, t] = i === 1 ? [56, 209, 453] : [48, i ? 285 : 141, 445]; return div().id(`key-${i}`).absolute().left(l).top(t).size(w).rounded(w / 2).shadow_md().flex().items_center().justify_center().cursor_pointer().tooltip(tip).accessibility_label(tip).hover((s) => s.opacity(0.82)).on_mouse_down("left", stop).on_click((_e, cx) => this.press(cx, i)).child(pic("btn").absolute().left(0).top(0).size(w)).child(div().relative().text_size(21).font_weight(700).text_color("#5a3800").child(sign)); };
    return div().id("toy").relative().w(474).h(550).track_focus(this.keys).on_key_down((e, cx) => this.key(e, cx))
      .children(m.pet ? [...Object.keys(PLACES).map((p) => `place-${p}`), ...Object.keys(CLOTHES).map((c) => `icon/${c}`), ...DECK, "cactus", "pot", "weed", `eat-${m.pet}`].map((n) => pic(n).absolute().left(236).top(270).size(1).opacity(0.01)) : []) // asked for early, so nothing opens on empty pictures
      .child(pic(`egg-${this.seen(m).shell}`).absolute().left(0).top(0).w(474).h(550))
      .child(div().id("screen").absolute().left(95).top(137).w(W).h(H).rounded(12).overflow_hidden().on_mouse_down("left", (e, cx) => { stop(e, cx); if (g?.kind === "hop") { hop(g); cx.notify(); } }).on_mouse_move((e) => { if (e.local_position) this.x = e.local_position.x; })
        .child(pic(`place-${m.place}`).absolute().left(-5).top(0).w(294).h(H).rounded(12).opacity(this.mode ? 0 : 1))
        .when(!m.pet, (el) => el.child(div().id("shell").absolute().left(74).size(130).cursor_pointer().loop("top", { from: 70, to: 65, period: 900 }).on_mouse_down("left", stop).on_click((_e, cx) => this.tap(cx)).child(art("egg").size(130))))
        .when(!!g, (el) => this.stage(el, m, g))
        .when(!!m.pet && !g, (el) => el
          .when(!this.mode, (e2) => e2.child(div().absolute().left(x + 12).top(FLOOR - 9).w(PET * 0.8 - 24).h(8).rounded(4).bg("#0a2d3d40")))
          .when(!this.mode, (e2) => e2.child(div().id("its-toy").absolute().left(W - 56).top(FLOOR - 46).size(44).cursor_pointer().tooltip("Play a game").hover((s) => s.opacity(0.8)).on_mouse_down("left", stop).on_click((_e, cx) => this.go(cx, "play")).child(pic(`toy-${m.pet}`).size(44))))
          .when(!this.mode, (e2) => e2.child(lively(div().absolute().left(x).w(PET * 0.8).h(PET), "toy-pet", m, face, FLOOR - PET + 2).cursor_pointer().on_mouse_down("left", stop).on_click((_e, cx) => this.tap(cx)).child(drawn(m, face, PET))))
          .when(!!this.eating, (e2) => e2.child(pic(`eat-${m.pet}`).id("bite").absolute().left(W / 2 + 14).size(46).loop("top", { from: 118, to: 126, period: 170 })))
          .when(!!said?.happy, (e2) => e2.child(art("heart").id(`love-${this.love ?? 0}`).absolute().left(186).size(28).loop("top", { from: 104, to: 80, period: 900 })))
          .when(!this.mode, (e2) => e2.child(meter(pic(`eat-${m.pet}`), n.food, "left", "#f07a1a")).child(meter(art("heart"), n.fun, "right", "#f0509a")))
          .when(!!this.mode, (e2) => e2.child(this.panel(m)))
          .when(!this.mode, (e2) => e2.child(bar(ICONS.slice(0, 4), 0, 0)).child(bar(ICONS.slice(4), 4, H - BAR))))
        .when(!!said && !g && this.mode !== "dress", (el) => el.child(h_flex().absolute().left(0).right(0).top(BAR + 34).justify_center().child(div().max_w(240).px(13).py(6).rounded(14).bg("#ffffff").shadow_md().text_size(14).font_weight(700).text_color(INK).text_center().child(said.text)))))
      .child(h_flex().absolute().left(127).top(412).w(220).h(28).justify_center().items_center()
        .child(this.naming ? Input.new(this.naming).id("name-it").w(180).h(28).px(10).rounded(14).bg("#0d3f63").text_size(14).text_color("#ffffff") : glass(h_flex().id("name").h(27).w(190).rounded(13.5).items_center().justify_center().shadow_sm(), [190, 27, 13.5], ["#ffffff", "#e4f3fd"]).text_size(14).font_weight(700).text_color(INK).when(!!m.pet, (el) => el.cursor_pointer().tooltip("Rename").hover((s) => s.opacity(0.85)).on_mouse_down("left", stop).on_click((_e, cx) => this.rename(cx))).child(div().relative().child(m.pet ? `${nameOf(m)}, level ${level(m.xp)}` : "tap the egg"))))
      .child(key(0, "Back", "‹")).child(key(1, "Choose", "✓")).child(key(2, "Next", "›"))
      .child(div().absolute().left(384).top(80).child(button("toy-x", "close", "Close", () => closeOverlay(props().overlay), 28)));
  }
}
