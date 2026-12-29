# Aero

A bright blue sky over green hills, with your terminals in glass windows and your agents standing on the grass below them. Every agent is a small glossy figure in its own color. Drag one onto another and they become a group with a leader you can give one goal to. The helpers an agent starts stand small beside it. Press a key and say what you want, and Aero does it. When one needs you, its question comes up on a card with the answers as buttons. In the corner lives a pet that hatches from an egg, tells you when an agent is done, and keeps your focus timer, your to-dos and your gardens.

![Aero](preview.png)

## What you see

- **The sky** (`sky.jpg`, 2560 x 1600) fills the window behind everything: sun top left, soft clouds, ribbons of light, bubbles, two hills and near grass at the bottom. Type is Lucida Grande in ink `#0c3454`. All glass is a top to bottom gradient with a white shine over its upper 46%.
- **Top bar, 54 px.** Tabs as glossy pills, 32 px high, 150 px wide, narrowing to 92 before the row scrolls. The shown tab is green (`#c4f46a` to `#2f9f17`) with white text, the others are ice. A tab with an agent has its status dot. A green + follows them. At the right end, only when someone is waiting: an orange pill, "1 needs you" or "3 need you".
- **Left, 218 px.** Two white glass panels. *Spaces*: status dot, name and small figures of who's in it, the shown one a glossy blue row (`#8fdcff` to `#1b83dd`). *Agents*: everyone, helpers too, under Needs you, Done, Working and Idle, each with its figure, name, what it's on, and how long.
- **Middle.** The tab's terminals on `#052338`, 12 px apart, corners 10 px, each under a 32 px glass bar: blue on the focused one, pale on the rest. The bar has the program's icon, name, folder and branch, the status, and three round buttons: split, bigger, close.
- **The grass, 136 px.** Agents as figures 46 x 66 px, a small white badge with the program's icon, and a name pill with a status dot. A group stands on one glass plate under a pill with its name and size. A folded group stands shoulder to shoulder. The leader stands first and wears a crown. Helpers are 27 x 39 px beside their agent, over one pill that counts them. A see-through figure at the end starts more. On the far right: the plant that's growing, in its pot over a bar with the minutes left, the pet with its name and level, and three round buttons for talking, the timer and to-dos, and the garden.
- **The toy, 474 x 550 px.** A round egg on a chain in one of six colors. Its screen shows the pet in its place, food and fun as five dots each, and eight icons with words: Feed, Play, Closet, Friends, Focus, To do, Garden, Level. Three keys below: back, choose, next. An open menu fills the screen with big dark text on plain light.
- **A garden, 760 x 520 px.** A bed edged with pebbles, in one of six settings, with twelve places in three rows, the middle one half a step over. On top: how many kinds you've grown, the garden's name between two arrows, close. Below: a watering can, one line that says what the garden needs, and the pet.
- **The timer.** A round glass clock face with a ring that empties, green for focus, blue for a break, grey when paused, and the time in large digits. While it runs, the round button beside the pet turns into a small one with the minutes left.
- **Talk, 600 x 312 px.** The pet, one text box, and a green card that says what it understood with a "Do it" button.

## How it behaves

| Status | On the grass |
| --- | --- |
| working | sways slowly, green dot |
| blocked | hops under an orange "?", orange name pill, and the pill in the top bar counts it |
| done | stands still, blue dot |
| idle | stands still, grey dot |

- **Agents.** Click one to go to it. Right-click for its card. Hover for a red x, which asks "Close it?" and closes on the second click. Drag it more than 8 px and drop it on another: they become a group, or it joins that one's group. Drop it on empty grass to take it out.
- **An agent's card** shows the last lines on its screen, refreshed every 2 seconds. If it's blocked on a numbered list, each choice is a button. Pressing one reads the screen again and presses the number only if the same question is still there. Otherwise there's a message box. Below that: eight colors, the groups, Open, and Close agent (asks once more).
- **A group's card** opens from its name. Rename it (Enter), pick the leader, give the leader a goal or message everyone, take someone out, fold it, ungroup it, close them all (asks once more), or see them side by side: a window with up to six live terminals you can type in. A message isn't typed into an agent that's waiting for an answer, and the card says who missed it.
- **The leader** is told the goal, who is on its team with each one's address, and the four steps: split it into parts that don't touch the same files, `hc send` each part, `hc wait` and `hc read`, then check it and report back.
- **Starting.** The see-through figure opens a card: how many of each agent (six at most), the task, the folder. With two or more: the group's name, "The first one leads" (on), and "Each in its own copy of the repo" (off), which makes a git worktree and a branch each under `~/.herdr/worktrees`. If one can't be made, the others are undone.
- **Get a review**, on the card of an agent that's done or idle, starts another agent that reads what the first one changed and says what's wrong, without changing anything.
- **Talk** opens from the mic or cmd-J (`keys.json`). Nothing in it listens: the box is focused, so your own dictation types into it. Understood: tell or ask someone, a name and a comma, everyone, start agents, remind me, focus, take a break, pause or stop the timer, who needs me, what's everyone doing, go to, open the garden or to-dos, make someone the leader, group two. While an agent is asking, "yes", "no" or a number answers it. Anything else goes to the agent you're looking at. It never closes an agent.
- **The pet.** Three taps hatch the egg into a cat, clownfish, duck, frog, ladybug, sun or wizard. It says when an agent finishes or needs you; click what it says to go there or to answer. During a focus it keeps finished agents to itself. "Answer me out loud" says the same through macOS `say`. Hover for an x that sends it inside its toy; then Herdr's usual pop-ups tell you instead.
- **Looking after it.** Each agent that finishes brings one treat (20 at most) and one point; a level takes one more point than the last. Food drops one dot every 3 hours, fun one every 4; at zero it's peckish and nothing worse. Three games: pop, catch and throw. Sixteen things to wear, each made for each pet, ten colors besides its own, six places and six shells open up from level 1 to 15.
- **The plant** grows a minute for every minute an agent works, twice that while you focus. It has three pictures: leaves, buds, bloom. Pick it when it's ripe and it goes in the last garden, beside one of its own kind if there's room. Fourteen kinds, from a daisy (20 minutes) to a rainbow tree (90).
- **The garden.** Drag a plant and it snaps to the nearest place; if something is there, they change places. A plant is thirsty after 5 hours, and a weed comes up every 8, three at most. Drag the can over the thirsty ones, click them, or click the can to water all; click a weed to pull it. The last chore brings a treat and five minutes for the plant that's growing. Nothing ever dies. Three of a kind side by side bring a butterfly. When all twelve places are planted you pick where the next garden grows; the arrows go back to the old ones.
- **Focus and to-dos.** 15, 25 or 50 minutes, or any length in steps of 5. Pause it, carry on, or add 5 minutes. At the end the pet says so and offers a 5 minute break. The card counts today's sessions. A to-do can be ticked (a treat the first time), focused on, or handed to an agent, which opens the start card with it filled in.

## Built from

- `layouts/aero.json`: a column of the top bar, a row (spaces, then the active tab), and the grass. Its `toast` is also the `aero` mod.
- One mod, `mods/aero`, drawn by `props().role`: `tabs`, `spaces`, `pane` (the bar over a terminal), `hill` (the grass), `agent`, `crew` and `start` (the cards), `talk`, `toy`, `garden`, `desk`, `guide`, `together` and `tag` (the side by side window). With no role it draws a notification.
  - `kit.js`: glass, pills, buttons, names, colors. `crew.js`: groups, leaders and cards. `start.js`: starting agents, worktrees, the guide. `talk.js`: what a sentence means and doing it. `pet.js`: the rules of the pet, plants, timer and to-dos, with no drawing. `buddy.js`: the pet on the grass, the gardens, the timer card. `toy.js`: the egg and its games. `main.js`: the rest.
- Shipped mods used: `new-menu`, `menu`, `files`, `changes` and icons from `workspace-chrome`.
- `mods/aero/keys.json` binds cmd-J to `aero.talk`. Merge it into the person's `keys.json`; if cmd-J is taken, ask for another.
- From `herdr`: `agents`, `panes`, `spaces`, `terminals`, `knownAgents`, `props`, `settings`, `run`, `hc`, `exec`, `home`, `pickFolder`, `nextCommand`, `layout`, `openOverlay`, `closeOverlay`, `setAgentOrder`, `shared`, `setShared`.
- Commands: `tab.new`, `tab.select`, `space.new`, `space.select`, `pane.split`, `pane.zoom`, `pane.close`, `agent.focus`, `terminal.peek`, `terminal.kill`, `layout.show`, `layout.hide`, `layout.select`, `app.palette`, `app.settings`.
- It runs `hc read`, `hc send`, `hc keys` and `hc label` on your own agents: `read` while a card is open, when you hover, or when one needs you; the rest when you press something. `git worktree` and `git branch` run only when you tick the copies box, and `say` only when you turn the voice on. It never touches the network.
- Labels on the terminal: `aero.crew` (its group), `aero.lead` (the leader), `aero.color`. They last as long as the terminal. The pet, gardens, timer and to-dos are in `shared("aero-buddy")`, folded groups in `shared("aero-folded")`, a group that's still starting in `shared("aero-team")`.
- Art: the pets, clothes, plants, toy and figures were modelled with distance fields and rendered to PNG and WebP. The sky and buttons were drawn on a canvas.

## Watch out

- `.bg()` takes one flat color. Gradients are painted with `window.paint_path` and need the box's size in px, so anything glossy has a fixed width or measures itself with `on_size_change`.
- Pictures arrive a moment after they're first asked for and nothing redraws for them. The top bar asks for all of them at 1 px, and every view draws again after 150, 600 and 2000 ms.
- A mod can't import from another mod's folder.
- `on_hover` reports nothing while a mouse button is held. A dragged agent finds what it's over from `on_mouse_move` on each figure, matched to the same move on the grass.
- `agents()` lists only terminals with a pane. Helpers started with `hc run` are in `terminals()` with a `parent`.
- `terminals()` copies the whole list on every call. Ask once per drawing: with a call per label, 14 agents were enough for Herdr to cut the drawing off.
- `agents()` returns new objects each time. Compare `address`, not the object.
- Choices are read off the screen, so only a numbered list ("1. Yes") becomes buttons. For anything else, open the agent.
- Lucida Grande comes with macOS. Elsewhere the system font takes over and long names cut off sooner. Built and tried on macOS only.
- The places in a garden (`SPOTS` in `pet.js`) are measured from its picture. A new picture needs the same bed.
- The side by side window shows the first six of a group.

## Done when

- `herdr-app check mods/aero` passes and `herdr-app status` lists no errors.
- Eight agents started one after another have eight different colors.
- Dropping one agent on another gives both the same `aero.crew` label, and a group name appears over them.
- Messaging a group of three puts the text in all three terminals.
- An agent blocked on "1. Yes 2. No" shows two buttons, and pressing the second sends `2`.
- A group of three started with a goal and a leader: the first one has `aero.lead=1` and the goal with the other two's addresses on its screen, and the other two have nothing typed in them.
- `hc run --bg` from an agent's terminal puts a small figure beside that agent and a "helps" row in the list.
- "Tell Pond to run the tests" in Talk reaches Pond, and "yes" answers an agent only while it's asking.
- A ripe plant that's picked shows up in the garden; dropping it on another plant swaps the two, and dropping it far away puts it back.
- A paused timer has the same time left a minute later.
- When a working agent finishes, the pet says so and its treats go up by one.
