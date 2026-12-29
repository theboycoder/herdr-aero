// Talk to your pet: one box that does what you say. Speak into it with your dictation key, or type. It shows what it understood, and Enter does it.
import { div } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { agents, closeOverlay, hc, knownAgents, openOverlay, props, run } from "herdr";
import { drawn, openDesk, openGarden, pic, speak } from "./buddy.js";
import { asks, crown, field, join, line, newName, openAgent, press, sheet, small, tell } from "./crew.js";
import { GEL, INK, art, button, crewOf, everyone, leads, names, pill } from "./kit.js";
import { addTodo, begin, keep, me, pause, resume } from "./pet.js";
import { MOST, folderOf, here, launch, openStart, plan } from "./start.js";

export const openTalk = () => openOverlay({ mod: "aero", kind: "dialog", frame: "none", width: 600, height: 312, props: { role: "talk" } });
const WORDS = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, ten: 10, fifteen: 15, twenty: 20, "twenty five": 25, "twenty-five": 25, thirty: 30, "forty five": 45, "forty-five": 45, fifty: 50, sixty: 60 }, count = (w) => WORDS[w] ?? (Number(w) || 0), flat = (t) => t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const cap = (t) => t && t[0].toUpperCase() + t.slice(1);

/** The name a sentence starts with, and what's left after it. The longest name wins, so "Pond 2" isn't taken for "Pond". */
export function whose(text, all) { const said = flat(text); let best = null; for (const x of all) { const n = flat(x.name); if (n && (said === n || said.startsWith(n + " ")) && n.length > (best?.n.length ?? 0)) best = { x, n }; } if (!best) return null; let i = 0; for (const w of best.n.split(" ")) i = text.toLowerCase().indexOf(w, i) + w.length; return { who: best.x, rest: text.slice(i).replace(/^[\s,:;.!?]+/, "") }; }

/** Turns a sentence into one thing to do. who: agents and groups by name. asking: the question an agent has on its screen. Null when there's nothing to go on. */
export function understand(text, { who = [], kinds = [], asking = null, inView = null } = {}) {
  const t = text.trim().replace(/^(hey|ok|okay|hi)[\s,]+(?=\w+[\s,])/i, (m) => (/^ok/i.test(m) ? m : "")).replace(/^(please|can you|could you|i want you to|i need you to|let's|lets)\s+/i, "").replace(/\s+/g, " ").replace(/[.!?]+$/, "").trim(); if (!t) return null; let m;
  if (asking) { // answers first, but only words that can't mean anything else
    const at = /^(yes|yeah|yep|yup|sure|go ahead|approve|allow( it)?|do it|ok|okay)$/i.test(t) ? asking.q.options.findIndex((o) => /^(yes|allow|approve|ok)/i.test(o)) : /^(no|nope|deny|don't|reject|stop)$/i.test(t) ? asking.q.options.findIndex((o) => /^(no|deny|reject|don't)/i.test(o)) : (m = /^(?:option|number|answer|pick|choose)?\s*(?:the )?(first|second|third|fourth|one|two|three|four|[1-4])( one)?$/i.exec(t)) ? ({ first: 1, second: 2, third: 3, fourth: 4 }[m[1].toLowerCase()] ?? count(m[1].toLowerCase())) - 1 : -1;
    if (at >= 0 && asking.q.options[at]) return { do: "answer", at, say: `Answer ${asking.name}: ${asking.q.options[at]}`, more: asking.q.question };
  }
  if ((m = /^(?:remind me (?:to|about)|remember to|(?:add|new|make|create)(?: an?| the)? (?:to-?do|to do|task|reminder)(?: to| for| about)?:?|to-?do:?|to do:|add to (?:my )?(?:to-?do|to do)s?(?: list)?:?)\s+(.+)$/i.exec(t))) return { do: "todo", text: cap(m[1]), say: "Add to your to-dos", more: cap(m[1]) };
  if (/^(stop|end|cancel)( the| my)? (focus|timer|focusing|break)/i.test(t)) return { do: "unfocus", say: "Stop the timer" };
  if ((m = /^(pause|resume|continue)( the| my)? (focus|timer)/i.exec(t))) return /^pause/i.test(m[1]) ? { do: "pause", say: "Pause the timer" } : { do: "resume", say: "Carry on with the timer" };
  if ((m = /^(?:take|start|have)?\s*a? ?(?:(\d+)[ -]?min(?:ute)?s? )?break(?: time)?$/i.exec(t))) return { do: "focus", rest: true, n: Math.min(60, Math.max(1, +(m[1] ?? 5))), say: `Take a ${m[1] ?? 5} minute break` };
  if ((m = /^(?:start )?(?:an? )?(?:(\d+|[a-z]+(?:[ -]five)?)(?: |-)?(?:min|minutes?) )?(?:focus|timer|pomodoro)(?: timer| time| session| mode)?(?: (?:for|of)?\s*(\d+|[a-z]+(?:[ -]five)?)(?: ?min(?:ute)?s?)?)?$/i.exec(t))) { const n = count((m[1] ?? m[2] ?? "").toLowerCase()) || 25; if (n >= 5 && n <= 180) return { do: "focus", n, say: `Focus for ${n} minutes` }; }
  if ((m = /^(?:start|launch|spin up|run|open|create|get me|give me|new)\s+(.+?)(?:\s+(?:to|on|that|who|for|and have (?:it|them))\s+(.+))?$/i.exec(t))) {
    const counts = {}; for (const part of m[1].toLowerCase().split(/\s*(?:,|\band\b|\bplus\b)\s*/)) { const p = /^(?:(\d+|a|an|one|two|three|four|five|six)(?: new| more)?\s+)?(.+?)$/.exec(part), w = p?.[2].replace(/\s*(agents?|instances?|codes?|clis?)$/i, "").trim(), forms = w && [w, w.replace(/s$/, ""), w.replace(/es$/, "")], k = !p ? null : kinds.find((k) => w && [flat(k.name).split(" ")[0], flat(k.name), k.key].some((n) => forms.includes(n))) ?? (/^(new )?(agents?|helpers?)$/.test(p[2]) ? kinds[0] : null); if (!k) { counts.no = 1; break; } counts[k.key] = (counts[k.key] ?? 0) + (count(p[1] ?? "one") || 1); }
    const n = Object.values(counts).reduce((a, b) => a + b, 0); if (!counts.no && n && n <= MOST) return { do: "start", counts, n, text: cap(m[2] ?? ""), say: `Start ${kinds.filter((k) => counts[k.key]).map((k) => `${counts[k.key]} ${k.name}`).join(" and ")}${n > 1 ? " as a group" : ""}`, more: cap(m[2] ?? "") };
  }
  if (/^(next|who('s| is)? (needs|waiting|stuck|blocked).*|what needs me|does any(one|body) need me)$/i.test(t)) return { do: "next", say: "Open whoever needs you" };
  if (/^(status|what's (up|going on|happening)|whats (up|going on)|how('s| is|'re| are) (it|everyone|everybody|they|things|my agents) (going|doing)|what('s| is| are) (everyone|everybody|they|my agents) (doing|up to)|give me an update|update me|report)$/i.test(t)) return { do: "status", say: "Tell you how everyone's doing" };
  if ((m = /^(?:go to|open|show(?: me)?|switch to|take me to|jump to)\s+(?:the |my )?(.+)$/i.exec(t))) { const place = flat(m[1]), it = whose(m[1], who); if (/^garden|plants?$/.test(place)) return { do: "garden", say: "Open your garden" }; if (/^(to ?dos?|to do list|tasks|list|timer)$/.test(place)) return { do: "desk", say: "Open your to-dos" }; if (it && !it.rest) return { do: "go", who: it.who, say: `Go to ${it.who.name}` }; }
  if ((m = /^(?:make|crown)\s+(.+)$/i.exec(t))) { const it = whose(m[1], who.filter((w) => w.a)); if (it && /^(the |our )?(new )?(lead|leader|boss)/i.test(it.rest)) return { do: "lead", who: it.who, say: `Make ${it.who.name} the leader` }; }
  if ((m = /^group\s+(.+)$/i.exec(t))) { const one = whose(m[1], who.filter((w) => w.a)), two = one && whose(one.rest.replace(/^(and|with)\s+/i, ""), who.filter((w) => w.a && w !== one.who)); if (two) return { do: "group", who: one.who, with: two.who, say: `Group ${one.who.name} with ${two.who.name}` }; }
  if ((m = /^(?:tell|ask|message|have|get|send)\s+(?:to )?(.+)$/i.exec(t))) {
    const all = /^(everyone|everybody|all of them|all agents|all)\s+(?:to |that )?(.+)$/i.exec(m[1]); if (all) return { do: "all", text: cap(all[2]), say: "Send to everyone", more: cap(all[2]) };
    const it = whose(m[1].replace(/^(the )/i, ""), who); if (it?.rest) { const what = cap(it.rest.replace(/^(to|that)\s+/i, "")); return { do: it.who.a ? "send" : "tell", who: it.who, text: what, say: it.who.a ? `Send to ${it.who.name}` : it.who.lead ? `Give ${it.who.name}'s leader a goal` : `Send to everyone in ${it.who.name}`, more: what }; }
  }
  const it = whose(t, who); if (it?.rest && /[,:]/.test(t.slice(0, t.length - it.rest.length))) return { do: it.who.a ? "send" : "tell", who: it.who, text: cap(it.rest), say: it.who.a ? `Send to ${it.who.name}` : it.who.lead ? `Give ${it.who.name}'s leader a goal` : `Send to everyone in ${it.who.name}`, more: cap(it.rest) }; // "Pond, fix the tests"
  return inView ? { do: "send", who: inView, text: text.trim(), say: `Send to ${inView.name}, the one you're looking at`, more: text.trim() } : null;
}

const TRY = ["Start two Claudes to fix the failing tests", "Remind me to update the docs", "Who needs me?", "Focus for 25 minutes"];

export class Talk {
  constructor(cx) {
    this.kinds = []; this.asking = null; this.text = field(this, "", (_t, cx) => this.act(cx)); for (const ms of [40, 250]) cx.timer.after(ms, (cx) => { this.text.focus(); cx.notify(); });
    knownAgents({ on: here()?.machine ?? null }).then((all) => { this.kinds = all.filter((k) => k.installed); cx.notify(); }, () => null);
    const all = everyone(); (async () => { for (const a of all.filter((x) => x.status === "blocked").slice(0, 6)) { const r = await hc(["read", a.address]).catch(() => null), q = asks(r?.stdout ?? ""); if (q) { this.asking = { a, q, name: names(all)(a) }; return cx.notify(); } } })(); // the first question it can read
  }
  context() { const all = everyone(), call = names(all), crews = [...new Set(all.map((a) => crewOf(a.address)).filter(Boolean))], seen = agents().find((a) => a.focused); return { kinds: this.kinds, asking: this.asking, inView: seen ? { a: seen, name: call(seen) } : null, who: [...crews.map((name) => ({ name, lead: all.filter((a) => crewOf(a.address) === name).length > 1 && all.some((a) => crewOf(a.address) === name && leads(a.address)) })), ...all.map((a) => ({ a, name: call(a) }))] }; }

  async act(cx) {
    const it = understand(this.text.value(), this.context()); if (!it || this.busy) return; this.busy = true; const all = agents(), send = (a) => hc(["send", "--json", a.address, "--", it.text]).then((r) => r.code === 0, () => false), close = () => closeOverlay(props().overlay); let said = "Done", ok = true, stay = false;
    if (it.do === "answer") { ok = await press(this.asking.a.address, it.at, this.asking.q); said = ok ? `Answered ${this.asking.name}` : "It moved on, so I didn't press anything"; }
    else if (it.do === "todo") keep({ ...addTodo(me(), it.text) }), (said = "On your list"); else if (it.do === "focus") keep({ ...begin(it.n, Date.now(), it.rest && { rest: true }), ...(!it.rest && { len: it.n }) }), (said = `${it.n} minutes, go!`); else if (it.do === "pause" || it.do === "resume") { const f = me().focus; ok = !!f && (f.left === undefined) === (it.do === "pause"); if (ok) keep((it.do === "pause" ? pause : resume)(me(), Date.now())); said = ok ? (it.do === "pause" ? "Paused" : "Carrying on") : "There's no timer to do that to"; } else if (it.do === "unfocus") keep({ focus: null }), (said = "Timer stopped");
    else if (it.do === "start") { const s = here(), name = s ? newName({ space: s.id, space_name: s.name }, { space: s.id }, all.map((a) => crewOf(a.address))) : "Group 1"; const why = await launch({ all: plan(this.kinds, it.counts, name), name, space: s, folder: folderOf(s), task: it.text, lead: it.n > 1 && !!it.text }); ok = !why; said = why ?? (it.n > 1 ? `Starting ${name}` : "Starting it"); }
    else if (it.do === "next") { const a = everyone().find((x) => x.status === "blocked"); if (a) { close(); return openAgent(a); } said = "Nobody needs you right now"; } else if (it.do === "garden") { close(); return openGarden(); } else if (it.do === "desk") { close(); return openDesk(); }
    else if (it.do === "status") { const list = everyone(), n = (s) => list.filter((a) => a.status === s).length, part = (k, one, many = one) => (k ? [`${k} ${k > 1 ? many : one}`] : []); said = list.length ? `${[...part(n("blocked"), "needs you", "need you"), ...part(n("working"), "working"), ...part(n("done"), "done"), ...part(n("idle"), "idle")].join(", ")}` : "No agents are running."; stay = true; }
    else if (it.do === "go") { close(); return run("agent.focus", { terminal: (it.who.a ?? all.find((a) => crewOf(a.address) === it.who.name)).address }); }
    else if (it.do === "lead") { const crew = crewOf(it.who.a.address); if (!crew) { ok = false; said = "It isn't in a group yet"; } else { if (!leads(it.who.a.address)) await crown(it.who.a.address, all.filter((a) => crewOf(a.address) === crew)); said = `${it.who.name} leads ${crew} now`; } }
    else if (it.do === "group") { const name = crewOf(it.with.a.address) ?? newName(it.who.a, it.with.a, all.map((a) => crewOf(a.address))); await Promise.all([join(it.who.a.address, name), join(it.with.a.address, name)]); said = `They're ${name} now`; }
    else { const got = it.do === "tell" ? await tell(it.who.name, it.text) : it.do === "all" ? await Promise.all(all.map(send)) : [await send(it.who.a)]; ok = got.length > 0 && got.every(Boolean); said = ok ? (it.do === "all" ? "Told everyone" : `Told ${it.who.name}`) : got.some(Boolean) ? "Some are waiting for an answer first and didn't get it" : `${it.who?.name ?? "It"} is waiting for an answer first`; }
    this.busy = false; this.said = said; this.happy = ok; speak(said, false); if (ok) this.text.set_value(""); cx.notify(); if (ok && !stay) cx.timer.after(1300, () => { if (this.said === said) close(); });
  }

  draw() {
    const m = me(), text = this.text.value(), it = text.trim() ? understand(text, this.context()) : null, q = this.asking, tryIt = (t) => div().id(`try-${flat(t)}`).h(30).px(12).rounded(15).bg("#dcedf8").text_size(13).font_weight(700).text_color(INK).flex().items_center().cursor_pointer().hover((s) => s.bg("#b9dcf2")).on_click((_e, cx) => { this.text.set_value(t); this.said = null; this.text.focus(); cx.notify(); }).child(t);
    return sheet("talk").p(18).gap(12)
      .child(h_flex().gap(14).items_center().child(m.pet ? div().flex_none().w(72).h(90).child(drawn(m, this.said && this.happy ? 1 : 0, 90)) : art("egg").size(76)).child(v_flex().flex_1().min_w(0).gap(3).child(div().text_size(18).font_weight(700).child(this.said ?? (q ? `${q.name} asks: ${q.q.question || "a question"}` : "What should we do?"))).child(small(q && !this.said ? `Say yes, no, or a number. ${q.q.options.map((o, i) => `${i + 1}. ${o}`).join("  ")}` : "Press your dictation key and talk, or type."))).child(button("talk-x", "close", "Close", () => closeOverlay(props().overlay), 24)))
      .child(h_flex().flex_none().child(line(this.text, "talk-text", "Say it or type it")))
      .child(it ? h_flex().flex_none().min_h(58).px(14).py(8).gap(12).rounded(14).items_center().bg("#e2f8d3").border(2).border_color("#8fd45e").child(v_flex().flex_1().min_w(0).child(div().text_size(14).font_weight(700).child(it.say)).when(!!it.more, (el) => el.child(div().truncate().text_size(13).child(it.more)))).child(pill("talk-go", this.busy ? "On it" : "Do it", (_e, cx) => this.act(cx), GEL.leaf, 84, 34))
        : text.trim() ? small("I'm not sure what you mean. Try \"tell\" and a name, or \"start two Claudes to\" and a task.") : h_flex().flex_wrap().gap(7).children(TRY.map(tryIt)))
      .child(div().flex_1()).child(h_flex().id("loud").flex_none().gap(9).items_center().cursor_pointer().on_click((_e, cx) => { const loud = !me().loud; keep({ loud }); if (loud) speak("Okay, I'll talk", true); cx.notify(); }).child(div().w(40).h(22).rounded(11).bg(m.loud ? "#4fbb25" : "#9db8c9").relative().child(div().absolute().top(2).left(m.loud ? 20 : 2).size(18).rounded(9).bg("#ffffff"))).child(div().text_size(13).font_weight(700).child("Answer me out loud")).child(small("when an agent finishes or needs you")));
  }
}
