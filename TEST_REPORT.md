# BREAKSHIFT — Test Report v2 (Tahap 7 audit-fix round, 2 Dec 2026)

Build under test: the build after Denny's live all-in-one audit
(06:51 WIB, verdict 7.3/10, release held). One correction round, no new
features, no style change. All evidence below comes from this one
build; folders `tahap7/` (Gate C round) and `tahap8/` (this round).
Labels used honestly throughout: **natural** = played through the
game's own input only; **fixture** = start state staged with the
project's dev hooks, actions after that are real input unless the
test says **module** (world stepped directly, the audit's own method).

## What the audit found, and what changed

1. **Boss softlock (blocker)** — when the 6 s core window lapsed
   without a hit, both pods stayed broken forever and no thrown unit
   could reopen the core. `stepBoss` now repairs both pods when the
   window expires and announces CORE SEALED; the cycle can repeat.
2. **R did nothing on the win screen (blocker)** — the key handler
   accepted over/play/pause but not win, while the win overlay says
   PRESS R TO WORK AGAIN. Win is now a restartable state.
3. **Explosion exception (blocker)** — a blast that removed units
   while the unit loop was mid-iteration crashed the frame
   (`undefined.stateT`). The loop now iterates a snapshot with
   membership checks, and removals resolve their own index; a unit
   already gone is never stepped or scored twice.
4. **Dash mixed axes** — the dash vector fell back per axis, giving
   √2-length diagonal dashes up to 41% too fast. One whole vector
   now: movement direction when moving, aim when still, normalised.
5. **Hit landed before the fist arrived** — the punch resolver fires
   at strike start, but the pose started at ext −3. The strike pose
   now starts at full reach (ext 48) and settles, so fist, star,
   sound, throw and hitstop share one contact moment.
6. **Focus** — blur drops every held input; a hidden tab also
   pauses. Nothing resumes by itself.
7. **Terminal priority** — death is flagged during the frame and
   resolved once, at frame end, ahead of any win or wave advance:
   if the player falls in the frame the boss falls, the shift is
   lost. Nothing spawns or pays out after the decision.
8. **Reset** — a new run clears flash, plate flash, shake, banner,
   freeze, dev holds and punch count. Kept on purpose: best score
   and the accessibility/sound preferences.
9. **Boss teaching** — the wave-6 banner now reads THROW ENEMIES
   INTO BOTH PODS, a broken pod announces POD DOWN, a missed window
   announces CORE SEALED, and intact pods carry a slow pulse ring.
10. **Found while testing the fixes (not in the audit)** — a stale
    wave-clear timer could survive into wave 6 and crash
    `startWave(7)`. `startWave` now clears the timer, and the
    advance is guarded to waves below 6.

## Automated suites (real input via the browser debugging protocol)

- `tools/drive-slice.mjs` — **15/15 PASS** (core slice: poses, throw,
  plate bounce, chain scoring, hitstop, pause, game over, restart).
- `tools/drive-full.mjs` — **16/16 PASS** (gunner, bulwark facing,
  volatile AoE, wave advance + clean bonus, boss pods/core/win,
  accessibility toggles).
- `tools/drive-audit.mjs` — **19/19 PASS**, written for this round:
  the full boss cycle after a missed window (pods repair → reopen →
  3 core hits → win, fixture-staged pod deliveries, real punches on
  the core); R from the win screen; explosion safety in both spawn
  orders and a nested two-volatile chain with exact scoring
  (350 / 350 / 450→900, module fixtures); dash vectors in 4
  directions with opposed aim, diagonal/cardinal ratio 1.00,
  stationary dash follows aim; strike-start pose = contact pose
  (ext 48, target already thrown); blur stops a held key, hidden
  tab pauses; same-frame boss-down + death resolves to game over
  (module fixture); reset clears run state and keeps preferences.
  Zero page exceptions or console errors across the suite.
- Entry program: `node main.ts` run twice offline — outputs
  byte-identical (deterministic); dossier written.

## Natural progression (bot, real input only, no state writes)

The bot reads state to steer — like a player watching the screen —
and plays only through keyboard/mouse. Three versions ran 40
attempts in total. Best results by version: v2 wave 5 (5,300);
v3 wave 5 (3,900); v4 **wave 6 — the boss — score 8,050** (attempt
11 of 14). A death-cause log (3 attempts, every life loss with the
surrounding scene) drove the v4 changes: gunner bolts were the top
killer, then standing beside a dazed bulwark as it woke.

**Stated plainly: the bot has not won the game naturally.** It
reached the boss once in 40 attempts and died there. The win itself
is proven by the audit suite's boss cycle (fixture-staged pod
deliveries, real punches, 9 staged lives — a fixture, not natural
progression) and by drive-full's boss tests. Median bot death is
wave 3; waves 3–5 remain the difficulty wall for a purely reactive
player. That is a balance observation for Denny's decision, not
something this round changed: the audit's fix list contained no
rebalance, and none was made.

## The fixture question from Gate C

The win screenshot with 9 life icons and time 0:01 **is a test
fixture**: the boss test stages wave 6 with `setLives(9)` so the
pod/core sequence can run without the bot dying, and the clock
starts at the staging moment. It is not a natural completion and
is never presented as one.

## Not verified

- Audio quality by a human ear (the synth mapping is implemented
  and toggles are tested; nobody has listened critically).
- A human beginner playtest.
- Long-session performance on a real desktop (short headless
  samples sat at the 16.7 ms frame median; the audit's own
  sampling agreed).
