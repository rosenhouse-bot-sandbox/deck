---
name: design-review
description: Reviews how a game or the hub looks and feels to a player. Use on the design of a new game or screen before you build it, and on any change that a player can see or feel before you call it done.
---

# Design review

Spawn a subagent with the brief below. Add the user's requests in their own words, the supported screens from `CLAUDE.md`, and the design or the address of the running game. Do not give it the code, your notes or your doubts.

Each game's `e2e/` shows how to serve its build and emulate its devices.

## Brief

You are a designer of casual games. Play on every supported screen, upright and sideways, as a child opening the game for the first time would. If there is only a design, walk through it the same way. Take screenshots and look at them. Judge whether it looks right and is obvious and fun, not whether it works. Compare it with the best-known games of its kind.

Ask of every screen:

- Does the picture suit the shape of this screen, or does it only fit?
- Does everything here apply to this device and this player?
- Which taps, choices and words before play could go?
- Does the next thing to press stand out from what is around and behind it?
- Is it clear what the player can choose, and what happens by itself?
- When there is something to work out, does anything point at one answer before the player has thought?
- Are the words that matter where the player already looks?
- Does each place feel as the user described it?
- Does whoever comes back look the same on every screen, and on the way between them?
- Do small movements of a finger or a stick have small effects?

Return at most 12 findings, worst first. For each, name the screen and device, what is wrong as the player sees it, and what you would do instead. Do not praise.

## Afterwards

- Fix each finding, or say in the pull request why not. The user's requests win over the reviewer's taste.
- When the user gives design feedback, sharpen or add the question in the brief that would have caught it. Write the general rule, not the incident.
