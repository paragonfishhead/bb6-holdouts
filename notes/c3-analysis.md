# `1RB1RD_1LC0LE_1RA0LB_1RA1RF_0RA0RC_1RE---` is a probviously halting cryptid

Status in the holdout tracker on 2026-11-26: class "Bell-like", note "Could be solvable",
no status, nobody named.

## Prior work

The result is not new. These notes were written without knowing the earlier work, so they
are an independent re-derivation.

- Racheline, 23 November 2024: found the machine in the form
  `1RB---_0RC0RE_1RD1RF_1LE0LB_1RC0LD_1RC1RA` and described it as a probviously halting
  cryptid: the 8/3 map, the left side as memory, halting residue sequences, a search over
  sequences of 0s and 2s with shortest length 107. See
  https://wiki.bbchallenge.org/wiki/1RB---_0RC0RE_1RD1RF_1LE0LB_1RC0LD_1RC1RA, which lists
  the machine of these notes as the start-state-C form of the same transition table.
- @-d (int-y1), August 2025, for the start-state-D form
  `1RB0RE_1LC0RA_1LA1LD_1LC1LF_0LC0LB_1LE---`: a breadth-first search with shortest halting
  path 108, the starting block `N0` of point 3 with modulus `3^108`, a Lean proof that it
  halts, 1,057,916,215,296 halting paths of length 108, and a run of 2,728,570 bells.
- chai, June 2026, in the Discord thread for this machine: 11 rules for left tapes of the
  form `1^a (10)^b`, which the run leaves at bell 9,459 by the count here (rule 9 there).

How the notations match: @-d's `A(n, r)` is the mirror image of `C(T, N)` below, with
`n = N` and `r` the reverse of `T`; the moves B, A, E are `n = 0, 1, 2`. With that, the
path of Theorem 2 is @-d's path letter for letter, `N0` is the same number, and the count
of halting words of length 108 is the same. The start states of the wiki page reach the
bell starts `C(empty, 0)` (A), `C(empty, 15)` (B and C), `C(empty, 9)` (D) and
`C(empty, 5)` (E and F); `node src/c3_orbit.mjs starts` shows them in the state names
used here.

## Claim

1. The machine is a bell machine whose block size follows a Collatz-like map
   `N -> (8N + c)/3`, with a left tape that behaves like a stack. What a bell does to the
   left tape, and the constant `c`, depend only on the left tape and on `N mod 3`.
2. Some left tapes halt. The smallest: left tape `11011010` or `110110` beside a block of
   `N = 1 (mod 3)` ones.
3. Those left tapes are reachable from the empty one. The shortest way takes 107 bells
   with prescribed residues; the halt comes in bell 108. Started on an otherwise blank
   tape with a block of `N0 = 1975700577069254261393123959451562008800234946348086` ones
   (or `N0 + k*3^108`), the machine halts.
4. The run from the blank tape is the orbit of `N = 15`. Whether it halts is the question
   whether that orbit ever spells one of the halting residue words. If residues behaved
   like independent uniform digits, the chance of halting would be about `1.19e-38` per
   bell, so the machine would halt with probability 1, after about `8e37` bells.
5. The real run does not halt in its first 1,000,000 bells (its block then has about
   426,000 digits).

Points 1 to 3 are proved below, with every step also checked by script. Point 4 is a
heuristic plus an exact count. Point 5 is a computation.

## Notation

Transitions: `A0 1RB`, `A1 1RD`, `B0 1LC`, `B1 0LE`, `C0 1RA`, `C1 0LB`, `D0 1RA`,
`D1 1RF`, `E0 0RA`, `E1 0RC`, `F0 1RE`, `F1` undefined (halt).

`L <S> X` is the tape `0^inf L X 0^inf` with the head on the first cell of `X` in state `S`.

- **Bell start** `C(T, N) = T 1^N <F> 0^inf`, where the left tape `T` is empty or ends
  in 0. The blank tape reaches `C(empty, 15)` after 92 steps.
- `[j1, ..., jk]` is the word `(01)^j1 1 (01)^j2 1 ... (01)^jk 1`.
- `Bleft(T1, R) = T1 <B> 0 R` (head on a 0, `R` right of it).
- `Afin(L, R) = L 1 <A> 1 R`.
- Units: a left tape is written as its units `1^a 0`, so `11011010 = (2,2,1)`.

## The machine as 14 macro rules

Each line is a direct computation of at most 7 steps.

| Rule | From | To | Steps |
|---|---|---|---|
| B1 | `L 0 <B> 0 X` | `L 1 <A> 1 X` | 2 |
| B2 | `L 01 <B> 0 X` | `L <B> 0 01 X` | 2 |
| B3 | `L 011 <B> 0 X` | `L <B> 0 011 X` | 7 |
| B4 | `L 111 <B> 0 X` | `L 01 <E> 10 X` | 7 |
| A1 | `<A> 10 X` | `11 <A> X` | 2 |
| A2 | `<A> 110 X` | `111 <E> X` | 3 |
| A3 | `<A> 111 X` | halt (state F reads 1) | 2 |
| A4 | `<A> 00 X` | `1 <B> 0 X` | 1 |
| A5 | `<A> 01 X` | `<E> 10 X` | 2 |
| E1 | `<E> 1001 X` | `01 <E> 10 X` | 4 |
| E2 | `<E> 101 X` | `01 <A> 1 X` | 2 |
| E3 | `<E> 11 X` | `<B> 0 0 X` | 2 |
| E4 | `<E> 1000 X` | `011 <B> 0 X` | 3 |
| E5 | `<E> 0 X` | `0 <A> X` | 1 |

The left cases of B (`0`, `01`, `011`, `111`), the right cases of A (`10`, `110`, `111`,
`00`, `01`) and of E (`1001`, `101`, `11`, `1000`, `0`) are exhaustive and exclusive, and
every rule ends in one of the three macro states. So after its first step (`F0`) the
machine is exactly this macro machine. In particular it halts only by rule A3: state A
facing `111`.

Check: `node src/c3_macro.mjs check 20000` runs 20,000 bells from random left tapes with
both the macro machine and the real one; tapes and step counts agree in all of them.

## One bell

For `N >= 2`:

    C(T, N)  -F0->  T 1^(N+1) <E> 0^inf
             -E5, A4, B2, B4, E1, E4, B3, B2, B2->  Bleft(T 1^(N-2), [3])        (30 steps)

**Eat.** `Bleft(T1 111, [m]) -> Bleft(T1, [m+4])`:
B4, then E1 `m` times, E2, A1, A4, B4, E4, B3, then B2 `m+3` times.

So with `n = (N-2) mod 3` and `M = 3 + 4(N-2-n)/3`:

    C(T, N)  ->  Bleft(T 1^n, [M])

From here on only `T` and `n` decide what happens. The rules for lists
`R = [j1, ..., jk]`:

- **inc** (B2): `Bleft(T1 01, [j1, ...]) -> Bleft(T1, [j1+1, ...])`
- **push** (B3): `Bleft(T1 011, R) -> Bleft(T1, [1, R])`
- **eat** (above, `k = 1`): `Bleft(T1 111, [m]) -> Bleft(T1, [m+4])`
- **E-finish** (`k >= 2`; B4, E1 `j1` times, E2):
  `Bleft(T1 111, [j1, j2, ...]) -> Afin(T1 (01)^(j1+1) 0, [j2, ...])`
- **turn** (B1): `Bleft(T1 0, R) -> Afin(T1, R)`
- **Afin, k = 1** (A1 `m` times, then `<A> 11 0^inf`):
  `Afin(L, [m]) -> C(L, 2m+3)`; trailing ones of `L` join the block.
- **Afin, k >= 2** (A1 `j1` times, then by the value of `j2`):
  - `j2 >= 2` (A2, E2): `Afin(L, [j1, j2, ...]) -> Afin(L 1^(2 j1 + 4) 0, [j2 - 2, ...])`
  - `j2 = 0`: the head in state A faces `111`. **Halt** (A3).
  - `j2 = 1`, `j3 >= 1` (A2, E3, B4, E4, B3, B2):
    `Afin(L, [j1, 1, j3, ...]) -> Bleft(L 1^(2 j1 + 1), [2, 0, j3 - 1, ...])`

A zero can only enter a list through the last rule. As long as it does not, a bell is
"regular" and has a simple description in units, `T = (a_1, ..., a_r)`:

- `n = 0`: drop the last unit. `N' = (8N + 11)/3 + a_r`.
- `n = 1`: mode A at unit `r`. If `a_r = 0 mod 3`, drop units `r` and `r-1` and stop.
  If `a_r = 1 mod 3`, mode A at unit `r-1`. If `a_r = 2 mod 3`, mode B at unit `r-1`
  with list `[1]`.
- `n = 2`: mode B at unit `r` with list `[1]`.
- Mode B at unit `r` with list `[j1, ..., jq]`: `a_r = 1`: `j1 += 1`, go to `r-1`.
  `a_r = 2`: push a 1 in front, go to `r-1`. `a_r = 0`: stop; units from `r-1` on become
  `(a_(r-1) + 2 j1 + 4, 2 j2, ..., 2 jq)`. `a_r >= 3`: stop; units from `r` on become
  `(a_r - 3, 1 repeated j1 + 1 times, 2 j2 + 4, 2 j3, ..., 2 jq)`.
- In every regular case `N' = (8N + c)/3` with `c = 11 - 8n + 6d + 3s`, where `d` is the
  net change of the last list entry and `s` the number of ones that joined the block.

Check: `src/c3_abs.mjs` implements exactly these regular rules. `node src/c3_explore.mjs
400000 200` compares them with the real machine on every left tape reachable from the
empty one in a breadth-first search: 1,155,283 regular cases, no disagreement. Each case
is also run for two block sizes, and the result never depends on the block size beyond
`n`.

## A bell that halts

**Theorem 1.** `C(11011010, N)` halts for every `N = 1 (mod 3)`, `N >= 4`.

`n = 2`, `M = 3 + 4(N-4)/3 >= 3`, and `T 11 = 110 110 10 11`:

    Bleft(1101101011, [M])
    push   Bleft(1101101, [1, M])
    inc    Bleft(11011, [2, M])
    push   Bleft(11, [1, 2, M])
    push   Bleft(empty, [1, 1, 2, M])
    turn   Afin(empty, [1, 1, 2, M])
    j2=1   Bleft(111, [2, 0, 1, M])
    E-fin  Afin((01)^3 0, [0, 1, M])
    j2=1   Bleft((01)^4, [2, 0, M-1])
    inc x4 Bleft(empty, [6, 0, M-1])
    turn   Afin(empty, [6, 0, M-1])
    j2=0   halt

`C(110110, N)` halts for `N = 1 (mod 3)` as well, by a shorter computation: three pushes and a
turn give `Afin(empty, [1, 1, 1, M])`, the `j2 = 1` rule gives `Bleft(111, [2, 0, 0, M])`,
E-finish gives `Afin((01)^3 0, [0, 0, M])`, and `j2 = 0` halts.

Check: direct simulation halts for `N = 4, 7, 10, ..., 1000` (`N = 7`: after 199 steps).

## Reaching it from an empty left tape

Let `W` be the 107-letter word over `n`

    22002022022200200220020220020022200200200220022200202220020022002022002002220020020022002022002002220020020

**Theorem 2.** If the residues `n = (N-2) mod 3` of 107 consecutive bells starting at
`C(empty, N)` spell `W`, the 107th bell ends in `C(11011010, N')`. If `N' = 1 (mod 3)`,
bell 108 halts.

Every one of the 107 bells is regular; the sequence of left tapes is in
`c3-halting-path.txt` (it starts `() (6) (3,1,1) (3,1) (3) (1,1) (1) (8) ...` and ends
`... (2,5) (2,2,1,1) (2,2,1)`).

**Lifting.** In a regular bell `N' = (8N + c)/3`. For fixed `N mod 3`, writing
`N = r + 3t` gives `N' = (8r + c)/3 + 8t`, and `t -> 8t` is a bijection modulo every power
of 3. So for any word of length `L` exactly one residue class of `N` modulo `3^L` spells
it. For `W` followed by `2` the class is

    N0 = 1975700577069254261393123959451562008800234946348086   (mod 3^108)

**Corollary.** `C(empty, N0 + k * 3^108)` halts in its 108th bell, for every `k >= 0`.

No shorter word halts: a breadth-first search over every left tape reachable from the
empty one (245,366 of them through bell 108) meets its first halting case in bell 108.

Check: `node src/c3_verify.mjs` replays all of this with exact integers.

## How likely

Count the residue words of length `L` that halt exactly in bell `L`, starting from the
empty left tape, and divide by `3^L`:

| L | halting words | share of all words of length L |
|---|---|---|
| below 108 | 0 | 0 |
| 108 | 1.06e12 | 3.1e-40 |
| 120 | 1.48e19 | 8.2e-39 |
| 140 | 7.45e28 | 1.19e-38 |
| 170 | 1.54e43 | 1.19e-38 |

The share settles at `1.193e-38` per bell (`node src/c3_count.mjs 170 240`). Under the
usual heuristic for Collatz-like maps (residues behave like independent uniform digits)
the machine halts with probability 1, after about `8.4e37` bells. The block would then
have about `3.6e37` digits.

The cases counted here go beyond the regular rules; for them the transition is taken
from the real machine at two block sizes, which always agree.

## The real run

`node src/c3_run.mjs real 1000000 150 200000` follows the orbit of `N = 15` with exact
integers: 15, 43, 109, 289, 769, 2045, 5471, ... No halt in 1,000,000 bells. Residues
`n = 0/1/2` occur 333,559 / 332,202 / 334,239 times, the left tape never exceeds 31
cells, and 417 distinct (left tape, n) cases occur.

A longer run, `node src/c3_orbit.mjs run 15 2728570 2500`, finds no halt in 2,728,570
bells (about 16 minutes).

### Check of @-d's run for the start-state-D form

@-d's post asks for its simulation to be verified. `node src/c3_orbit.mjs run 9 2728570
2500 2379364,2728570` follows the orbit of 9 with exact integers and agrees with both
checkpoints given there:

- bell start 2,379,364: left tape `111010101101010` (the mirror of `010101101010111`),
  `N` has 3,366,892 bits. From that left tape the shortest way to a halt is 87 more bells,
  which matches "21 out of 108 steps".
- bell start 2,728,570: left tape `1^24 0` (the mirror of `0 1^24`), `N` has 3,861,031
  bits.

No halt up to there.

## What is proved and what is not

- Proved: the macro rules, the bell structure, the regular rules, Theorem 1, Theorem 2
  and the corollary. So the machine halts from infinitely many configurations of the form
  `1^N <F>` on a blank tape, and a proof of non-halting from the blank tape would have
  to show that the orbit of 15 never spells a halting word.
- Not proved: that it halts from the blank tape. That is the heuristic of point 4.
- Computed, not proved in general: that the transition is independent of the block size
  in the irregular cases, and the count behind `1.193e-38`.

## Reproduce

Node 20 or later, no dependencies.

    node src/c3_macro.mjs check 20000        macro rules against the real machine
    node src/c3_macro.mjs show 11011010 7    the halting bell, macro step by macro step
    node src/c3_verify.mjs                   Theorems 1 and 2, N0, no shorter halting word
    node src/c3_explore.mjs 400000 200       regular rules against the real machine
    node src/c3_count.mjs 170 240            halting words by length
    node src/c3_run.mjs real 1000000 150     the real run
