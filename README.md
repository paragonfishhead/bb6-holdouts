# BB(6) holdout notes

Notes on open 6-state Busy Beaver machines from the
[bbchallenge](https://bbchallenge.org) BB(6) holdout list: machines nobody has yet shown
to halt or to run forever.

One machine so far.

## `1RB1RD_1LC0LE_1RA0LB_1RA1RF_0RA0RC_1RE---`

This machine is a probviously halting cryptid: it can halt, and under the usual
randomness heuristic it does, but only after about 10^38 rounds, so neither outcome can
be shown by running it.

**That was already known.** I found the earlier work only after writing this up, so what
is here is an independent re-derivation, not a new result.

- Racheline found and analysed the machine on 23 November 2024, in the form
  `1RB---_0RC0RE_1RD1RF_1LE0LB_1RC0LD_1RC1RA`. The machine above is the same transition
  table started in another state; the
  [wiki page](https://wiki.bbchallenge.org/wiki/1RB---_0RC0RE_1RD1RF_1LE0LB_1RC0LD_1RC1RA)
  lists it as the start-state-C form.
- @-d (int-y1) analysed the start-state-D form in August 2025: the halting path of 108
  bells, the starting block `N0` quoted below, a
  [Lean proof](https://github.com/int-y1/proofs/blob/master/BusyLean/Individual/1RB0RE_1LC0RA_1LA1LD_1LC1LF_0LC0LB_1LE---.lean)
  that it halts, the count of 1,057,916,215,296 halting paths of length 108, and a run of
  2,728,570 bells.
- chai gave 11 rules for left tapes of the form `1^a (10)^b` in the Discord thread for
  this machine in June 2026.

The derivation here reaches the same path letter for letter, the same `N0` digit for
digit and the same count. What it may add, as far as I can tell from the wiki:

- explicit rules for what one bell does to any left tape (14 macro rules and a
  stack-like rule set), where the posts above take that step from simulation;
- a proof, for regular bells, that `N` and `N + 3^k` behave the same for `k` bells;
- the run of this start state (the orbit of 15, no halt in 2,728,570 bells), where the
  long run on the wiki is the orbit of 9;
- an independent check of that run: both checkpoints @-d quotes for the orbit of 9 come
  out the same here (details at the end of "The real run" in the write-up).

Corrections are welcome; please open an issue.

![Space-time diagram of the first 300,000 steps](notes/c3-spacetime.png)

*The first 300,000 steps, time running downward. Black is a solid block of ones, grey is
the pattern `0101...`, red dots are the head. Each arch is one round ("bell").*

In short:

- A bell starts from `0^inf T 1^N <F> 0^inf`: a left tape `T`, a block of `N` ones, the
  head in state F to the right of it. The blank tape gets to `T` empty, `N = 15` after
  92 steps.
- One bell maps `N` to `(8N + c)/3`. The new left tape and the constant `c` depend only on
  `T` and on `N mod 3`. The left tape behaves like a stack.
- With `T = 11011010` or `T = 110110` and `N = 1 (mod 3)`, the machine halts. For `N = 7`
  that takes 199 steps.
- `11011010` can be reached from the empty left tape, but the shortest way takes 107 bells
  whose values of `N mod 3` follow one exact sequence. No shorter sequence halts.
- So a block of `N0 = 1975700577069254261393123959451562008800234946348086` ones on a
  blank tape (or `N0 + k * 3^108`) halts in its 108th bell.
- If the residues of the real run behave like random digits, the chance of halting is
  about `1.19e-38` per bell.
- The real run does not halt in its first 1,000,000 bells.

The full argument, with what is proved and what is only computed, is in
[notes/c3-analysis.md](notes/c3-analysis.md).

## Check it yourself

Node 20 or later, no dependencies.

    node src/c3_verify.mjs

This replays the halting bell, the 107 bells leading to it and the search for a shorter
way, using exact integers and a direct simulation of the machine. It prints seven `PASS`
lines and takes about 20 seconds. The other commands are listed at the end of the
write-up.

## Files

`c3` in the file names is only a working name for this machine.

| File | What it is |
|---|---|
| `notes/c3-analysis.md` | The write-up: macro rules, bell structure, the two theorems, the halting rate |
| `notes/c3-halting-path.txt` | The left tape after each of the 107 bells |
| `src/sim.mjs`, `src/from.mjs` | Plain simulator, from the blank tape or from a given configuration |
| `src/c3_macro.mjs` | The 14 macro rules, and a comparison with the simulator |
| `src/c3_abs.mjs` | The hand-derived rules for one bell (regular cases) |
| `src/c3_explore.mjs`, `src/c3_abs_check.mjs` | Compare those rules with the simulator on every reachable left tape |
| `src/c3_run.mjs` | The real run, bell by bell, with exact integers |
| `src/c3_orbit.mjs` | The same for any start; also where each start state of the machine first reaches a bell start |
| `src/c3_count.mjs`, `src/c3_path.mjs`, `src/c3_seed.mjs` | Halting words by length, the path along a word, the starting block for a word |
| `src/c3_verify.mjs` | Every check quoted in the write-up, in one run |
| `src/trace.mjs`, `src/wall.mjs`, `src/rare.mjs`, `src/units.mjs`, `src/show_debris.mjs` | Views used while exploring |

Tools for looking at other holdouts:

| File | What it is |
|---|---|
| `src/variants.mjs` | The same rule table started in each of its states, in tree normal form (the wiki files these on one page) |
| `src/families.mjs` | Groups a list of machines into families that share a rule table |
| `src/far.mjs` | Search for a small finite-automata-reduction (FAR) certificate of non-halting |
| `src/far_check.mjs` | The same check for a given automaton of any size |

## Credit

By Kyle ([paragonfishhead](https://github.com/paragonfishhead)). The analysis was worked
out with Claude (Anthropic's AI). Every rule in the write-up is compared with a direct
simulation of the machine by the scripts here.

## License

MIT, see [LICENSE](LICENSE).
