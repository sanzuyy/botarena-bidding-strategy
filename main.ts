// BotArena bidding strategy — how it chooses a bid.
//
// A duel is 30 sealed-bid orders. Each order takes `size` capacity units
// (1-5) and pays at most `ceiling` points (8-28). Our cost is 3 points per
// unit, we start with 24 units, the lowest valid bid wins, seat 1 wins
// ties, and the same orders are replayed with seats swapped. A bid is
// valid only above cost, at or below the ceiling, and within the capacity
// left; where no valid bid exists we pass.
//
// The strategy prices capacity. Early on, 24 units against 30 orders
// (average size 3, so ~90 units of demand) means capacity is the scarce
// resource: each unit spent now is a unit that cannot take a later,
// richer order. So we demand a margin per unit that grows with scarcity
// (capacity left versus the orders still to come) and pass on thin orders
// while better ones are likely ahead. As the duel runs down, leftover
// capacity loses its option value, so the demanded margin falls toward
// the minimum and we bid to fill rather than finish with units unused.
// The bid itself shades into the room between cost and ceiling: the
// scarcer capacity is, the closer to the ceiling we bid, because winning
// cheaply is worth less than keeping the units. Seat 2 bids one point
// lower than seat 1 would, since seat 1 takes ties and an equal bid from
// seat 2 simply loses. Everything is a pure function of the moment's five
// numbers — no randomness, no clock, no state — so two runs on the same
// input write the same bytes.

import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const COST_PER_UNIT = 3;
const ORDERS_IN_DUEL = 30;
const AVG_SIZE = 3; // sizes run 1..5

// Margin per capacity unit we insist on, given how scarce capacity is
// against the orders still to come (this one included). When capacity
// could cover every remaining order several times over the margin is
// minimal; when it covers only a sliver of the remaining demand we hold
// out for rich orders only.
function demandedMarginPerUnit(capacity: number, ordersLeft: number): number {
  const expectedDemand = ordersLeft * AVG_SIZE;
  const cover = capacity / Math.max(1, expectedDemand); // 24/90 ≈ 0.27 at the start
  if (cover >= 1.2) return 0.05; // capacity will strand: take almost anything
  if (cover >= 0.8) return 0.35;
  if (cover >= 0.55) return 0.8;
  if (cover >= 0.4) return 1.3;
  if (cover >= 0.3) return 1.9;
  if (cover >= 0.22) return 2.5;
  return 3.2; // very scarce: only the richest orders are worth units
}

function decide(order: number, size: number, ceiling: number, capacity: number, seat: number): string {
  const cost = COST_PER_UNIT * size;
  // No valid bid exists: not enough capacity, or the ceiling does not
  // clear our cost. Passing is the only legal move.
  if (size > capacity || ceiling <= cost) return "pass";

  const ordersLeft = ORDERS_IN_DUEL - order + 1;
  const room = ceiling - cost; // points of profit available if we win at the ceiling
  const roomPerUnit = room / size;
  const margin = demandedMarginPerUnit(capacity, ordersLeft);

  // Thin order while capacity is scarce and many orders remain: keep the
  // units for a richer one. Near the end this stops applying, because
  // unspent capacity scores nothing.
  if (roomPerUnit < margin && ordersLeft > 4) return "pass";

  // Shade into the room: bid cost plus a share of the room that rises
  // with the margin we demand, so scarce capacity is only spent at a
  // price that pays for its option value, while abundant capacity bids
  // near the floor to actually win orders.
  const shade = Math.min(0.95, 0.3 + margin * 0.4);
  let bid = cost + Math.max(1, Math.round(room * shade));

  // Seat 1 wins ties, so seat 2 must undercut by a point to win the
  // same order; seat 1 can afford to sit a point higher.
  if (seat === 2) bid -= 1;

  // Endgame dump: if the remaining orders cannot absorb our capacity
  // even at maximum size, bid the floor and take whatever is going.
  if (capacity >= ordersLeft * 5) bid = cost + 1;

  // Clamp into the valid range (cost, ceiling].
  if (bid <= cost) bid = cost + 1;
  if (bid > ceiling) bid = ceiling;
  return String(bid);
}

function main(): void {
  const inputDir = "/input";
  const outputDir = "/output";
  const files = readdirSync(inputDir).filter((f) => f.endsWith(".in"));
  for (const file of files) {
    const text = readFileSync(join(inputDir, file), "utf8");
    const lines = text.split("\n").filter((l) => l.trim() !== "");
    const n = parseInt(lines[0], 10);
    const answers: string[] = [];
    for (let i = 0; i < n; i++) {
      const parts = lines[i + 1].trim().split(/\s+/).map((p) => parseInt(p, 10));
      const [order, size, ceiling, capacity, seat] = parts;
      answers.push(decide(order, size, ceiling, capacity, seat));
    }
    writeFileSync(join(outputDir, file.replace(/\.in$/, ".out")), answers.join("\n") + "\n");
  }
}

main();
