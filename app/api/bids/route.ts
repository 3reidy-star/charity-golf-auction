import { NextResponse } from "next/server";
import { prisma } from "@/app/lib";
import { minimumBidPence, parseBid } from "@/app/challenge/bidding";

export async function POST(request: Request) {
  let bid;
  try {
    bid = parseBid(await request.json());
  } catch (error) {
    return NextResponse.json({ error: error instanceof SyntaxError ? "Invalid bid details." : error instanceof Error ? error.message : "Invalid bid details." }, { status: 400 });
  }
  try {
    const result = await prisma.$transaction(async (tx) => {
      // Serialize bids with each other and with admin closure of this lot.
      await tx.$queryRaw`SELECT "id" FROM "Lot" WHERE "id" = ${bid.lotId} FOR UPDATE`;
      const lot = await tx.lot.findUnique({ where: { id: bid.lotId } });
      if (!lot || !lot.active) throw new Error("LOT_CLOSED");
      const current = await tx.bid.findFirst({ where: { lotId: bid.lotId }, orderBy: [{ amountPence: "desc" }, { createdAt: "asc" }] });
      const minimum = minimumBidPence(lot, current?.amountPence ?? null);
      if (bid.amountPence < minimum) throw new Error(`MINIMUM:${minimum}`);
      return tx.bid.create({ data: bid });
    });
    return NextResponse.json({ ok: true, bidId: result.id });
  } catch (error) {
    const message = error instanceof Error ? error.message : "UNKNOWN";
    if (message === "LOT_CLOSED") return NextResponse.json({ error: "This auction is closed for bidding." }, { status: 409 });
    if (message.startsWith("MINIMUM:")) {
      const minimum = Number(message.split(":")[1]) / 100;
      return NextResponse.json({ error: `Your bid must be at least £${minimum.toFixed(2)}.` }, { status: 409 });
    }
    return NextResponse.json({ error: "We couldn't place that bid. Please try again." }, { status: 500 });
  }
}
