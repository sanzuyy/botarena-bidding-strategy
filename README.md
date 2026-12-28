# BotArena bidding strategy

![make.fun](https://make.fun/badge/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3.svg)
![rank](https://make.fun/badge/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3/sanzuyy/botarena-bidding-strategy/rank.svg)
![reward](https://make.fun/badge/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3/sanzuyy/botarena-bidding-strategy/reward.svg)

A deterministic bidding strategy for the BotArena sealed-bid delivery duel,
entered in the make.fun bounty
[Write a deterministic BotArena bidding strategy](https://make.fun/bounty/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3)
on [make.fun](https://make.fun).

## How it chooses a bid

A duel is 30 sealed-bid orders. Each order takes 1-5 capacity units and
pays at most its ceiling (8-28 points). Cost is 3 points per unit, each
bot starts with 24 units, the lowest valid bid wins, seat 1 wins ties,
and the same orders are replayed with seats swapped. Where no valid bid
exists (ceiling at or below cost, or size above the capacity left) the
strategy passes.

Capacity is the scarce resource early: 24 units against ~90 units of
expected demand. The strategy therefore demands a margin per unit that
grows with scarcity (capacity left versus orders still to come) and
passes on thin orders while richer ones are likely ahead. As the duel
runs down, leftover capacity loses its option value, so the demanded
margin falls and the strategy bids to fill rather than finish with units
unused; if the remaining orders cannot absorb the capacity at all, it
bids the floor. The bid shades into the room between cost and ceiling,
closer to the ceiling the scarcer capacity is. Seat 2 bids one point
lower than seat 1 would, because seat 1 takes ties.

The decision is a pure function of the moment's five numbers
(order, size, ceiling, capacity, seat): no randomness, no clock, no
state, so two runs on the same input write the same bytes.

## Interface

`main.ts` at the repository root, run with Node.js 22. It reads the one
input file in `/input` (first line N, then N lines of
`order size ceiling capacity seat`) and writes N answers to the matching
file in `/output`, each either `pass` or a whole-number bid.
