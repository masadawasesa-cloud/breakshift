# BREAKSHIFT — Test Report (Tahap 7, QA final)

Build under test: the fixed build after the Gate C correction round
(win-screen message cleanup, wave-message sequencing, Bulwark block ring,
CORE LOCKED feedback, slightly larger gunner bolts). All evidence below
comes from this one build; folder `tahap7/`.

## Automated suites (real input via the browser debugging protocol)

- `tools/drive-slice.mjs` — **15/15 PASS**: title, punch poses
  (windup/strike/recover), throw, plate bounce, chain ×2 scoring,
  hitstop, pause, game over at 0 lives, restart resets, mute, and the
  staged runner never hits a passive player. Zero console errors.
- `tools/drive-full.mjs` — **16/16 PASS**: gunner fires and cools down,
  a bolt costs a life, Bulwark blocks a frontal punch and is thrown from
  behind, Volatile primes/explodes and its AoE scores, an empty field
  advances the wave with the +250 clean bonus, both boss pods break to
  thrown runners, the core opens, three core hits bring the boss down,
  boss down + field clear reaches SHIFT COMPLETE, V/F accessibility
  toggles work. Zero console errors.
- Entry program: `node main.ts` run twice offline into two output
  folders — outputs byte-identical (deterministic); dossier written.

## Gate C corrections — verified

- **Win screen**: at the win transition all combat popups/stars are
  cleared and remaining debris ages out behind the results layer
  (`tahap7/win-screen.png` — title, final score, time, max chain only).
- **Message sequencing**: the wave banner and CLEAN WAVE +250 now arrive
  0.6 s after the last KO, so combat feedback finishes first
  (suite timing confirms the bonus lands after the KO score).
- **Bulwark front/back**: a frontal block now also draws a steel ring on
  the shield face, distinct from a successful throw
  (`tahap7/bulwark-blocked.png`: BLOCKED + ring + sparks; compare
  `tahap7/bulwark-back.png`: full throw).
- **FOREMAN phases**: punching the closed core answers **CORE LOCKED**
  with a clang (`tahap7/boss-core-locked.png`); the exposed core pulses
  and core hits count up on screen (`tahap7/boss-core-exposed.png`).
- **Contact star**: re-captured on this build — on the fist face at
  contact, gone once the victim has flown (`tahap7/star-contact.png`,
  `tahap7/star-after.png`). No size increase, per the Gate C ruling.
- **Projectiles**: bolt radius 5.5 → 7 and a longer trail after the
  480 px downscale check showed the old bolts marginal
  (`tahap7/gunner-small-480.png`, `tahap7/gunner-fight.png`).
- **Flash reduction**: same staged hit with flash on vs reduced
  (`tahap7/fx-flash-on.png`, `tahap7/fx-flash-reduced.png`) — the
  reduced frame keeps the star and sparks, drops the white overlay.

## Natural progression (no staging — a bot plays via real input only)

Two driver versions, 12 attempts total, every attempt starting from the
title screen with 3 lives:

- Best: **wave 5 of 6, score 5,300** (kite-and-punish driver).
- Other attempts ended on waves 3–4 (scores 1,100–2,700).
- The boss wave and a natural win were **not** reached by the bot.
  Boss fight and win are proven by the fixture suite above, where the
  start position is staged and every action after it is real input.
- `tahap7/natural-video.mp4` — frames from the second driver's attempts
  (25 s at 18 fps), unedited.

Honest reading: waves 3–5 are the difficulty wall for a purely reactive
player (the mix waves, not the boss). The bot reacts at a fixed rate
with no anticipation, so this does not prove the game is too hard for a
human — but a full natural win is also not proven. Reported as a finding
for the Gate D decision, not silently rebalanced.

## The fixture question from Gate C

The win screenshot with 9 life icons and time 0:01 **is a test fixture**:
the boss test stages wave 6 with `setLives(9)` so the pod/core sequence
can run without the bot dying, and the clock starts at the staging
moment. It is not a natural completion and is never presented as one;
natural-progression evidence is the separate set above.

## Not verified

- Audio: synthesized and code-reviewed, never heard by a human ear.
- Performance on a real desktop (the test VM is far slower than one).
- Human difficulty/balance feel — see the natural-progression finding.
