import { test } from "node:test";
import assert from "node:assert/strict";
import { parseBid, minimumBidPence } from "../app/challenge/bidding";
import { CHALLENGE_LOT_ID } from "../app/challenge/config";

test("challenge has independent bidding and respects starting prices and increments", () => {
  assert.equal(CHALLENGE_LOT_ID, "captain-pro-challenge");
  assert.equal(minimumBidPence({ startingBidPence: 0, minimumIncrementPence: 500 }, null), 500);
  assert.equal(minimumBidPence({ startingBidPence: 2000, minimumIncrementPence: 500 }, null), 2000);
  assert.equal(minimumBidPence({ startingBidPence: 0, minimumIncrementPence: 500 }, 2500), 3000);
});
test("bid input accepts names and exact pence; invalid or oversized bids cannot be saved", () => {
  assert.deepEqual(parseBid({ lotId: CHALLENGE_LOT_ID, bidderName: "  Craig & Paul  ", amount: "25.50" }), {
    lotId: CHALLENGE_LOT_ID, bidderName: "Craig & Paul", amountPence: 2550,
  });
  for (const amount of [null, true, {}, "", "-1", "0", "1.001", "1e3", "NaN", Infinity, "21474836.48"]) {
    assert.throws(() => parseBid({ lotId: CHALLENGE_LOT_ID, bidderName: "Craig", amount }));
  }
  for (const bidderName of [" ", "x".repeat(101), null, {}]) {
    assert.throws(() => parseBid({ lotId: CHALLENGE_LOT_ID, bidderName, amount: 25 }));
  }
});

test("bid API rejects stale prices and closed lots before saving, and accepts a valid bid", async t => {
  const { prisma } = await import("../app/lib");
  const { POST } = await import("../app/api/bids/route");
  let active = true;
  let highest: number | null = null;
  const saved: Array<{ amountPence: number; lotId: string; bidderName: string }> = [];
  let locked = false;
  const tx = {
    $queryRaw: async () => { locked = true; return [{ id: CHALLENGE_LOT_ID }]; },
    lot: { findUnique: async () => {
      assert.ok(locked, "check eligibility only after taking the lot row lock");
      return { active, startingBidPence: 0, minimumIncrementPence: 500 };
    } },
    bid: {
      findFirst: async () => highest === null ? null : { amountPence: highest },
      create: async ({ data }: { data: typeof saved[number] }) => { saved.push(data); highest = data.amountPence; return { id: "test-bid" }; },
    },
  };
  const original = prisma.$transaction;
  prisma.$transaction = (async (callback: (client: typeof tx) => Promise<unknown>) => { locked = false; return callback(tx); }) as unknown as typeof original;
  t.after(() => { prisma.$transaction = original; });
  const send = (amount: number) => POST(new Request("https://example.test/api/bids", {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ lotId: CHALLENGE_LOT_ID, bidderName: "Craig & Paul", amount }),
  }));
  assert.equal((await send(4)).status, 409);
  assert.equal(saved.length, 0);
  assert.equal((await send(10)).status, 200);
  assert.equal(saved.length, 1);
  assert.equal(saved[0].lotId, CHALLENGE_LOT_ID);
  const stale = await send(12);
  assert.equal(stale.status, 409);
  assert.match((await stale.json()).error, /15\.00/);
  active = false;
  assert.equal((await send(20)).status, 409);
  assert.equal(saved.length, 1);
  assert.equal((await POST(new Request("https://example.test/api/bids", { method: "POST", body: "not json" }))).status, 400);
});
