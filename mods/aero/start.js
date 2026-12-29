// Starting agents: one, or a whole group on the same task. And the guide, which opens by itself once.
import { div, image, svg } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { agents, closeOverlay, exec, hc, home, knownAgents, openOverlay, panes, pickFolder, props, run, setShared, shared, spaces } from "herdr";
import { brief, clean, crown, field, join, line, newName, sheet, small } from "./crew.js";
import { GEL, INK, art, button, crewOf, leads, names, pill, program, tiny } from "./kit.js";

export const MOST = 6, here = () => spaces().find((s) => s.active), folderOf = (s) => { const tabs = new Set((s?.tabs ?? []).map((t) => t.id)); return panes().find((p) => tabs.has(p.tab) && p.cwd)?.cwd || s?.folder || ""; };
export const openStart = (task, folder) => openOverlay({ mod: "aero", kind: "popup", frame: "none", width: 400, height: 510, props: { role: "start", task: typeof task === "string" ? task : "", folder: typeof folder === "string" ? folder : "" } });
export const openGuide = () => openOverlay({ mod: "aero", kind: "dialog", frame: "none", width: 560, height: 540, props: { role: "guide" } });

/** What to run for a choice like { claude: 2, codex: 1 }: one entry an agent, each in a tab of its own. */
export function plan(kinds, count, name) { const all = kinds.flatMap((k) => Array.from({ length: count[k.key] ?? 0 }, () => k)); return all.map((k, i) => ({ argv: k.run, name: all.length > 1 ? `${name} ${i + 1}` : undefined })); }
/** Agents show up a moment after their tabs do. Any that belong to a group just started join it, once. */
export function gather(list, now = Date.now()) { const t = shared("aero-team"); if (!t || now > t.until) return; const mine = list.filter((a) => t.tabs.includes(a.tab_name) && (!t.space || a.space === t.space)); if (!mine.length) return; setShared("aero-team", { ...t, tabs: t.tabs.filter((n) => !mine.some((a) => a.tab_name === n)) }); for (const a of mine) if (!crewOf(a.address)) join(a.address, t.name); }
/** Once a new group is all there and its first agent is ready, that one gets the crown and the goal. */
export async function appoint(list, now = Date.now()) {
  const t = shared("aero-team"); if (!t?.first || t.tabs.length || now > t.until) return; const team = list.filter((a) => crewOf(a.address) === t.name), boss = team.find((a) => a.tab_name === t.first); if (!["idle", "done"].includes(boss?.status) || team.length < t.size) return;
  setShared("aero-team", { ...t, first: null }); if (!leads(boss.address)) await crown(boss.address, team).catch(() => null); if (!t.goal) return;
  const r = await hc(["send", "--json", boss.address, "--", brief(t.goal, t.name, team.filter((a) => a !== boss), names(list))]).catch(() => null); if (r?.code !== 0 && !(t.tries > 1)) setShared("aero-team", { ...t, tries: (t.tries ?? 0) + 1 }); // not ready after all: twice more, then it's yours to send
}
/** Its own copy of the repo for each agent: a git worktree on a new branch, where Herdr keeps them. Gives back the folders, or why not. */
export async function copies(folder, name, count) {
  const git = (...a) => exec("git", ["-C", folder, ...a]).then((r) => ({ ok: r.code === 0, out: (r.stdout ?? "").trim(), err: (r.stderr ?? "").trim() }), (e) => ({ ok: false, out: "", err: String(e?.message ?? e) }));
  const top = await git("rev-parse", "--show-toplevel"); if (!top.ok) return { why: "This folder isn't a git repo, so there's nothing to copy." };
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "group", repo = top.out.split("/").pop(), out = [];
  for (let i = 1; i <= count; i++) { const branch = `${slug}-${i}`, path = `${home()}/.herdr/worktrees/${repo}/${branch}`, r = await git("worktree", "add", "-b", branch, path); if (!r.ok) { for (const [j, made] of out.entries()) { await git("worktree", "remove", made); await git("branch", "-d", `${slug}-${j + 1}`); } return { why: /already exists/.test(r.err) ? `This repo already has a branch called ${branch}. Try another group name.` : r.err.split("\n").pop().slice(0, 90) || "Git couldn't make the copies." }; } out.push(path); }
  return { folders: out };
}

/** Starts them: one, or a group with a tab each. Gives back what went wrong, if anything did. */
export async function launch({ all, name, space, folder, task, lead, apart }) {
  const group = all.length > 1; let own = null; if (group && agents().some((a) => crewOf(a.address) === name)) return "There's already a group with that name."; if (group && apart) { own = await copies(folder, name, all.length); if (own.why) return own.why; }
  if (group) setShared("aero-team", { name, space: space?.id, tabs: all.map((a) => a.name), until: Date.now() + 180000, ...(lead && { first: all[0].name, size: all.length, goal: task }) });
  all.forEach((a, i) => { const at = own?.folders[i] ?? folder; run("tab.new", { argv: a.argv, ...(a.name && { name: a.name }), ...(space && { space: space.id }), ...(at && { folder: at }), ...(task && !(group && lead) && { task }), focus: !group }); });
}

export class StartCard {
  constructor(_view, cx) {
    const s = here(); this.space = s; this.lead = true; this.apart = false; this.folder = props().folder || folderOf(s); this.count = {}; this.task = field(this, props().task ?? "", (_t, cx) => this.go(cx));
    this.name = field(this, s ? newName({ space: s.id, space_name: s.name }, { space: s.id }, agents().map((a) => crewOf(a.address))) : "Group 1", (_t, cx) => this.go(cx));
    knownAgents({ on: s?.machine ?? null }).then((all) => { this.kinds = all.filter((k) => k.installed).slice(0, 5); if (this.kinds[0]) this.count[this.kinds[0].key] = 1; cx.notify(); }, () => { this.kinds = []; cx.notify(); });
  }
  total() { return Object.values(this.count).reduce((a, b) => a + b, 0); }
  more(key, by, cx) { if (by > 0 && this.total() >= MOST) return; this.count[key] = Math.max(0, (this.count[key] ?? 0) + by); cx.notify(); }

  async go(cx) {
    const name = clean(this.name.value()) || "Group 1", all = plan(this.kinds ?? [], this.count, name); if (this.busy || !all.length) return; this.busy = true; this.said = this.apart && all.length > 1 ? "Copying the repo" : null; cx.notify();
    const why = await launch({ all, name, space: this.space, folder: this.folder, task: this.task.value().trim(), lead: this.lead, apart: this.apart }); this.busy = false; if (why) { this.said = why; return cx.notify(); } closeOverlay(props().overlay);
  }

  draw() {
    const n = this.total(), one = (this.kinds ?? []).find((k) => this.count[k.key]), tick = (id, title, text, on, act) => h_flex().id(id).flex_none().gap(10).px(6).py(4).rounded(9).items_center().cursor_pointer().hover((s) => s.bg("#dff1fc")).on_click((_e, cx) => { act(); this.said = null; cx.notify(); }).child(div().flex_none().size(20).rounded(6).border(2).border_color(on ? "#3aa51b" : "#62b2e8").bg(on ? "#5cc92f" : "#ffffff").text_color("#ffffff").text_size(12).font_weight(700).flex().items_center().justify_center().child(on ? "✓" : "")).child(v_flex().child(div().text_size(13).font_weight(700).child(title)).child(small(text))), step = (id, text, act) => div().id(id).size(24).rounded(12).bg("#dff1fc").text_size(15).font_weight(700).flex().items_center().justify_center().cursor_pointer().hover((s) => s.bg("#c5e6f9")).on_click(act).child(text);
    return sheet("start")
      .child(h_flex().items_center().child(div().flex_1().text_size(15).font_weight(700).child("Start agents")).child(button("start-x", "close", "Close this card", () => closeOverlay(props().overlay), 22)))
      .child(v_flex().id("kinds").flex_1().min_h(0).gap(2).overflow_y_scroll()
        .when(!this.kinds, (el) => el.child(small("Looking for agents on this computer")))
        .when(this.kinds?.length === 0, (el) => el.child(small("No agents found. Install one, such as Claude Code or Codex, then open this again.")))
        .children((this.kinds ?? []).map((k) => h_flex().id(`kind-${k.key}`).flex_none().h(36).px(6).gap(9).items_center().child(program(k, 18)).child(div().flex_1().font_weight(700).child(k.name))
          .child(step(`less-${k.key}`, "−", (_e, cx) => this.more(k.key, -1, cx))).child(div().w(14).flex().justify_center().font_weight(700).child(String(this.count[k.key] ?? 0))).child(step(`more-${k.key}`, "+", (_e, cx) => this.more(k.key, 1, cx))))))
      .child(h_flex().child(line(this.task, "task", n < 2 ? "What should it do?" : this.lead ? "What's the goal?" : "What should they all do?")))
      .when(n > 1, (el) => el.child(h_flex().gap(8).items_center().child(small("Group")).child(line(this.name, "team", "Name"))).child(tick("lead", "The first one leads", "It splits up the goal, hands it out and reports back", this.lead, () => { this.lead = !this.lead; })).child(tick("apart", "Each in its own copy of the repo", "A git worktree each, so nobody collides", this.apart, () => { this.apart = !this.apart; })))
      .child(h_flex().gap(8).items_center().child(svg("mods/workspace-chrome/folder.svg").size(14).text_color("#2f566f")).child(div().flex_1().min_w(0).truncate().text_size(12.5).text_color("#2f566f").child(this.folder.split("/").pop() || "Home folder"))
        .when(!this.space?.machine, (el) => el.child(tiny("folder", "Change", async (_e, cx) => { const f = await pickFolder({ prompt: "Work here" }).catch(() => null); if (f) { this.folder = f; cx.notify(); } }))))
      .when(!!this.said, (el) => el.child(small(this.said)))
      .child(pill("start-go", n > 1 ? `Start ${n} agents` : one ? `Start ${one.name}` : "Pick an agent", (_e, cx) => this.go(cx), n ? GEL.leaf : GEL.ice, 368, 34));
  }
}

const figure = (c) => art(`fig-${c}`).w(27).h(39), icon = (n) => div().size(26).rounded(13).bg("#d6effc").flex().items_center().justify_center().child(svg(`mods/workspace-chrome/${n}.svg`).size(14).text_color(INK));
export function guide() {
  const row = (pics, title, text) => h_flex().flex_none().gap(14).items_center().child(h_flex().w(92).h(46).gap(3).flex_none().items_center().justify_center().children(pics)).child(v_flex().flex_1().min_w(0).gap(1).child(div().text_size(13).font_weight(700).child(title)).child(div().text_size(12).text_color("#2f566f").child(text)));
  const close = () => closeOverlay(props().overlay);
  return sheet("guide").p(22).gap(9)
    .child(h_flex().items_center().child(div().flex_1().text_size(20).font_weight(700).child("Welcome to the garden")).child(button("guide-x", "close", "Close", close, 24)))
    .child(v_flex().flex_1().min_h(0).justify_between()
      .child(row([figure("lime")], "Your agents stand on the grass", "Click one to go to it. Hover to see what it's doing."))
      .child(row([figure("aqua"), figure("pink")], "Drag one onto another to group them", "Click the group's name to pick a leader and give it a goal."))
      .child(row([art("ask").size(34)], "The ? means an agent needs you", "Click the orange button at the top to read its question and answer it."))
      .child(row([figure("violet"), art("new").size(24)], "Start one, or a whole group", "The see-through figure starts up to six on one task."))
      .child(row([image("mods/aero/art/mic.webp").size(44)], "Say what you want", "Press cmd-J, then your dictation key, or type. Try \"start two Claudes to fix the tests\"."))
      .child(row([icon("search"), icon("files"), icon("settings")], "Tools are at the top right", "Find, files, changes and settings. Right-click anything for more."))
      .child(row([art("egg").size(44), image("mods/aero/art/daisy.webp").size(40)], "Tap the egg, and pick the plant", "Your pet tells you when agents finish. The plant grows while they work.")))
    .child(h_flex().justify_end().child(pill("guide-ok", "Got it", close, GEL.leaf, 130, 34)));
}
/** Shows the guide the first time this layout opens. */
export const welcome = () => { if (!shared("aero-welcomed")) { setShared("aero-welcomed", true); openGuide(); } };
