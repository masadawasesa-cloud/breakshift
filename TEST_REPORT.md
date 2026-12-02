# BREAKSHIFT — Test Report v3 (Gate D re-audit round, 2 Dec 2026)

Build under test: the build after Denny's Gate D re-audit
(`Analisis-Gerbang-D.html`, provisional 7.8/10, Gate D held). The
re-audit verified most of the previous round closed — boss
expiry/reopen/3 core hits, restart from win and game over, dash
vector, strike-start contact pose, focus clear/hidden pause,
terminal priority, reset residue, stale wave timer — and held the
gate on ONE remaining logic blocker plus screenshot packaging. This
round fixes exactly those. No redesign, no new features, no
rebalance. Labels: **natural** = played through the game's own
input only; **fixture** = start state staged with the project's dev
hooks, actions after that real input unless the test says **module**
(world stepped directly, the audit's own method).

## The blocker: nested explosion (reproduced, then fixed)

The re-audit's repro, run verbatim against the previous build
(`tools/repro-nested.mjs`, Node, module level): wave 5 prepared,
player at (100,550), a Runner and two primed Volatiles (fuse .001
and .1) on one spot at (480,350), one world step of dt .016. Orders
[Runner, V_A, V_B] and [V_A, Runner, V_B] threw
`TypeError: Cannot read properties of undefined (reading 'x')`
inside `explode()` at score 750; [V_A, V_B, Runner] survived at
800. Reproduced exactly — same exception, same scores.

Root cause: the main unit loop had been made snapshot-safe in the
previous round, but `explode()` still walked `w.runners` by index
while a victim Volatile detonated through a recursive `explode()`
call; the inner blast removed units, the outer loop's next index
pointed past the end of the shortened list, and the score a chain
paid depended on the order units sat in the array.

The fix (`game/src/world.js`): detonations are processed as a
**queue of generations**, never recursively. The victim set of each
blast is fixed at the blast's instant, as references, and a `seen`
set gives every unit at most one fate per event. The chain rule is
now stated in the code and is deliberately order-independent:

- each generation is ONE chain step — the detonating unit scores
  at the multiplier standing when its generation starts, the chain
  then advances once (mult = min(1 + chain, 8)), and every unit
  that blast destroys scores at that stepped multiplier;
- a primed Volatile caught with fuse > 0.15 is fuse-cut to 0.15 and
  survives the event (it detonates later, on its own fuse, as a new
  event at the standing multiplier); with fuse <= 0.15 it joins the
  queue as the next generation;
- an unprimed Volatile caught in a blast is destroyed like any
  victim and does not detonate;
- every unit is scored exactly once per event.

Under this rule the re-audit fixture totals **650 in every order**
(150×1 detonator + 100×2 runner + 150×2 queued generation), field
empty, no exception. The old 750/800 figures were artefacts of the
bug, not targets.

## Regression for the blocker (`tools/test-blast-matrix.mjs`, 19/19)

Expected scores are derived from the rule above, not copied from
any earlier output:

- all 6 permutations of Runner + two primed Volatiles → 650 each;
- fuse boundary for the caught Volatile: .10 and .15 queue into the
  same event (650 at once); .20 is fuse-cut (event 350, survivor at
  fuse ≤ .15) and its later detonation pays at the standing
  multiplier (650 in all);
- a third victim inside the 115px radius dies (550), outside it
  survives (350);
- mixed types in one blast: gunner + bulwark pay 150×2 + 200×2 on
  top of the detonator (850);
- the player inside the blast loses exactly one life across two
  generations (invulnerability covers the second); outside, none;
- an unprimed Volatile is a plain victim (450, no detonation);
- three primed Volatiles chain in one event: 150×1 + 150×2 + 150×3
  = 900, chain depth 3, in any order.

The browser audit suite's nested-chain check was updated to the
same rule (fuse-cut event 350, later detonation 650 total); its
comment states the rule instead of the old per-victim arithmetic.

## Boss status popups

POD DOWN and CORE EXPOSED could be on screen together when the
second pod broke within the first popup's life. When the second
pod break exposes the core, any live POD DOWN popup is now removed
and replaced by CORE EXPOSED — one boss status at a time. No other
popup behaviour changed.

## Automated suites (re-run on this build, after the fix)

- `tools/drive-slice.mjs` — **15/15 PASS**.
- `tools/drive-full.mjs` — **16/16 PASS**.
- `tools/drive-audit.mjs` — **19/19 PASS** (boss cycle, R from win,
  explosion safety, dash vectors, contact pose, focus, terminal
  priority, reset — the re-audit's own verified list, re-run so the
  patch is proven not to have broken what was already closed).
- `tools/test-blast-matrix.mjs` — **19/19 PASS** (above).
- Zero page exceptions or console errors across all browser suites.

## Natural progression (bot, real input only, no state writes)

One run this round, as requested: **game over at wave 5, score
3,450 — no win.** This matches the established picture (40 attempts
in the previous round: best wave 6, score 8,050, no natural win;
median death wave 3). The win remains proven by the audit suite's
boss cycle (fixture). No rebalance was made — the re-audit asked
for none without a human playtest first.

## Screenshots (all renders of this build's real game code)

Retaken in the re-audit's recommended order; no pixel editing —
framing was fixed through staging and code, then re-captured.

1. `01-wave5-mix.jpg` — **fixture-staged cast, live play frame:**
   wave 5 staged with all four enemy types; the frame itself is a
   real moment — a thrown runner colliding with the gunner
   (CHAIN ×2 live), the second gunner mid-burst, the player figure
   fully opaque and clear of every unit (invulnerability timer 0,
   nearest unit >150px at capture).
2. `02-punch-chain.jpg` — **fixture-staged scene, real input:** the
   player punches a Volatile upward (real click); it wall-KOs at
   the top and detonates, its blast killing the gunner beside it
   (+150/+300, CHAIN ×2). The runner below the blast survives —
   it stood outside the ring.
3. `03-foreman-core.jpg` — **fixture-staged boss state, normal
   rules:** wave 6 staged, lives untouched at the normal 3, score
   200 earned by two real punch KOs on trickle runners first, both
   pods then broken by thrown-runner deliveries. The frame shows
   exactly one boss status: CORE EXPOSED. (The previous version of
   this shot came from the boss test fixture with 9 staged lives
   and score 0; that staging is not used for screenshots anymore.)
4. `04-game-over.jpg` — **fixture:** field staged, three real KOs
   banked (350), the final life staged to 1 and lost to a real
   charging runner: SHIFT OVER, FINAL SCORE 600.

## First submission refused — packaging defect, fixed

The first submission of this build (2 Dec, 10:02 WIB) passed every
check except `run_completes`: the server's grade run of `main.ts`
exited 1. Root cause, found by reproducing the grader's run
locally: `screenshots/` still held the four superseded PNG captures
alongside the four current JPGs — eight files against the
dossier's cap of four, so `buildDossier` refused and the program
exited 1. The stale PNGs are removed; the entry now ships exactly
the four screenshots listed above, and the grader-style run
(read-only repository copy, empty output directory) completes
with exit 0 and a written dossier.

## Not verified (unchanged, stated plainly)

- Audio quality by a human ear (synth mapping implemented, toggles
  tested; nobody has listened critically — the agent cannot hear).
- A human beginner playtest (none available this round; the
  re-audit's suggested next step stands: watch a first-time player
  for Bulwark-back, Gunner avoidance, dash use, and pod knowledge
  before any rebalance).
- Long-session performance on a real desktop (short headless
  samples at the 16.7 ms frame median).
