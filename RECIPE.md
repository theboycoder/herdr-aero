# Aero

A bright blue sky over green hills, with your terminals in glass windows and your agents standing on the grass below them. Every agent is a small glossy figure in its own color. Drag one onto another and they become a group you can message all at once or watch side by side. When one needs you, its question comes up on a card with the answers as buttons. In the corner lives a buddy: a pet that hatches from an egg, tells you when an agent is done, and eats the treats your agents earn.

![Aero](preview.png)

## What you see

- **The sky** (`sky.jpg`, 2560 x 1600) fills the window behind everything: sun top left, soft clouds, ribbons of light, bubbles, two hills and near grass at the bottom. Type is Lucida Grande in ink `#0c3454`. All glass is a top to bottom gradient with a white shine over its upper 46%.
- **Top bar, 54 px.** Tabs as glossy pills, 32 px high, 150 px wide, narrowing to 92 before the row scrolls. The shown tab is green (`#c4f46a` to `#2f9f17`) with white text, the others are ice. A tab with an agent has its status dot. A green + follows them. At the right end, only when someone is waiting: an orange pill, "1 needs you" or "3 need you".
- **Left, 218 px.** A white glass list of spaces: status dot, name, branch. The shown one is a glossy blue row (`#8fdcff` to `#1b83dd`).
- **Middle.** The tab's terminals on `#052338`, 12 px apart, corners 10 px, each under a 32 px glass bar: blue on the focused one, pale on the rest. The bar has the program's icon, name, folder and branch, the status, and three round buttons: split, bigger, close.
- **The grass, 136 px.** Agents as figures 46 x 66 px, a small white badge with the program's icon, and a name pill with a status dot. A group stands on one glass plate under a pill with its name and size. A folded group stands shoulder to shoulder. The buddy is on the far right with its name and level.
- **The toy, 340 x 370 px.** A round aqua plastic toy with a small garden on its screen where the buddy lives, food and fun as five dots each, arrows to meet the others, its name, and three buttons: feed, play, hats.

## How it behaves

| Status | On the grass |
| --- | --- |
| working | sways slowly, green dot |
| blocked | hops under an orange "?", orange name pill, and the pill in the top bar counts it |
| done | stands still, blue dot |
| idle | stands still, grey dot |

- **Agents.** Click one to go to it. Right-click for its card. Hover for a red x, which asks "Close it?" and closes on the second click. Drag it more than 8 px and drop it on another: they become a group, or it joins that one's group. Drop it on empty grass to take it out.
- **An agent's card** shows the last lines on its screen, refreshed every 2 seconds. If it's blocked on a numbered list, each choice is a button. Pressing one reads the screen again and presses the number only if the same question is still there. Otherwise there's a message box. Below that: eight colors, the groups, Open, and Close agent (asks once more).
- **A group's card** opens from its name. Rename it (Enter), message everyone, take someone out, fold it, ungroup it, close them all (asks once more), or see them side by side: a window with up to six live terminals you can type in. A message isn't typed into an agent that's waiting for an answer, and the card says who missed it.
- **The buddy.** Three taps hatch the egg into a duck, clownfish, frog, ladybug, smiley, wizard or cat. It says when an agent finishes or needs you; click what it says to go there or to answer. It naps when every agent is idle. Hover for an x that sends it inside its toy; then Herdr's usual pop-ups tell you instead.
- **The toy.** Each agent that finishes brings one treat (20 at most) and one point. Feeding uses a treat and gives a point. Food drops one dot every 3 hours, fun one every 4; at zero it's peckish and nothing worse. Play sends up ten bubbles to pop. Levels need 1, 3, 6, 10 points and so on. Hats unlock at level 2 (bow), 3 (party hat), 5 (propeller cap) and 8 (crown). Click the name to change it.

## Built from

- `layouts/aero.json`: a column of the top bar, a row (spaces, then the active tab), and the grass. Its `toast` is also the `aero` mod.
- One mod, `mods/aero`, drawn by `props().role`: `tabs`, `spaces`, `pane` (the bar over a terminal), `hill` (the grass), `agent` and `crew` (the cards), `toy`, `together` and `tag` (the side by side window). With no role it draws a notification.
  - `kit.js`: glass, pills, buttons, names, colors. `crew.js`: groups and cards. `buddy.js`: the pet and its toy. `main.js`: the rest.
- Shipped mod used: `new-menu`, from the + buttons.
- From `herdr`: `agents`, `panes`, `spaces`, `terminals`, `props`, `settings`, `run`, `hc`, `openOverlay`, `closeOverlay`, `setAgentOrder`, `shared`, `setShared`.
- Commands: `tab.select`, `space.new`, `space.select`, `pane.split`, `pane.zoom`, `pane.close`, `agent.focus`, `terminal.kill`.
- It runs `hc read`, `hc send`, `hc keys` and `hc label`, always on one of your own agents: `read` while its card is open, the rest when you press something. It never touches the network or files outside Herdr's own storage.
- A group is the label `aero.crew` on the terminal and a color is `aero.color`, so both last as long as the terminal. The buddy is in `shared("aero-buddy")`, folded groups in `shared("aero-folded")`.
- Art: the pets, hats, treat, toy and figures were modelled with distance fields and rendered to PNG. The sky and buttons were drawn on a canvas.

## Watch out

- `.bg()` takes one flat color. Gradients are painted with `window.paint_path` and need the box's size in px, so anything glossy has a fixed width or measures itself with `on_size_change`.
- Pictures arrive a moment after they're first asked for and nothing redraws for them. The top bar asks for all of them at 1 px, and every view draws again after 150, 600 and 2000 ms.
- A mod can't import from another mod's folder.
- `on_hover` reports nothing while a mouse button is held. A dragged agent finds what it's over from `on_mouse_move` on each figure, matched to the same move on the grass.
- `agents()` returns new objects each time. Compare `address`, not the object.
- Choices are read off the screen, so only a numbered list ("1. Yes") becomes buttons. For anything else, open the agent.
- Lucida Grande comes with macOS. Elsewhere the system font takes over and long names cut off sooner. Built and tried on macOS only.
- The side by side window shows the first six of a group.

## Done when

- `herdr-app check mods/aero` passes and `herdr-app status` lists no errors.
- Eight agents started one after another have eight different colors.
- Dropping one agent on another gives both the same `aero.crew` label, and a group name appears over them.
- Messaging a group of three puts the text in all three terminals.
- An agent blocked on "1. Yes 2. No" shows two buttons, and pressing the second sends `2`.
- When a working agent finishes, the buddy says so and its treats go up by one.
