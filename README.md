# VibeArcher Prelude

A browser archery defence game for desktop and mobile. Hold the tower, choose a bow, pick your arrows and keep five invading kingdoms off your walls. Inspired by the feel of BowMaster Prelude, with original code, art and sound.

## Modes

- **Campaign**: 25 waves across five kingdoms. Earn gold, then buy bows, arrows and upgrades between waves. Losing a wave keeps your gold. After wave 25 you can keep going.
- **Free Fire**: everything unlocked, no limits. Choose who attacks and how many, call in extra hordes and bosses, or make the walls unbreakable.

## Army

Deploy six kinds of troops from your gate: Footman, Guard, Ranger, Cleric, Knight and Champion. In the campaign they cost gold, either recruited ahead of time in the armory or bought mid-battle, and survivors come home after each wave. In Free Fire they are free. Order them to hold the line or charge.

## War

Army against army, with you giving the orders. **Conquest** starts you with 14 soldiers: win battles, recruit, upgrade and take five kingdoms, each ending in a siege. Part of your fallen recover after every battle. **Skirmish** lets you build both armies freely and send in more mid-battle. Pick a formation, then tell infantry, ranged and cavalry to advance, hold or fall back.

## Controls

Pick one under Controls, at any time:

| Scheme | How it works |
| --- | --- |
| Aim and Shoot | Point at a target and hold. The arc is worked out for you. |
| Straight Point | Arrows leave towards your pointer and drop with gravity. |
| Pull the String | Drag back from the ring on the tower and let go. |
| Drag Anywhere | The same pull, started anywhere on the screen. |

Fast bows keep firing for as long as you hold.

Hover over anything in the action bar (or press and hold on a touch screen) to see what it does.

Keyboard: `1`–`9` arrows, `Q`/`E` or mouse wheel to change bow, `Z` `X` `C` powers, `A` `S` `D` `F` `G` `H` deploy troops, `R` hold or charge, `Space` fire (pointing schemes), `P` pause, `M` mute.

## Running it

There is no build step and there are no dependencies. Open `index.html`, or serve the folder:

```
python -m http.server 8765
```

## Code

- `js/data.js`: bows, arrows, enemies, kingdoms, waves, upgrades and saving. Balance changes go here.
- `js/art.js`: all artwork, drawn in code
- `js/audio.js`: synthesised sound effects
- `js/game.js`: simulation and rendering
- `js/ui.js`: menus, HUD and input

Progress and stats are saved in your browser only.
