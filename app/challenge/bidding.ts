type BidRules = { startingBidPence: number; minimumIncrementPence: number };
export function minimumBidPence(lot: BidRules, current: number | null) {
  return current === null
    ? Math.max(lot.startingBidPence, lot.minimumIncrementPence, 1)
    : current + Math.max(lot.minimumIncrementPence, 1);
}
export function parseBid(body: unknown) {
  if (!body || typeof body !== "object") throw new Error("Please enter your name and bid amount.");
  const { lotId, bidderName, amount } = body as Record<string, unknown>;
  if (typeof lotId !== "string" || !lotId || typeof bidderName !== "string" || !bidderName.trim()) {
    throw new Error("Please enter your name and bid amount.");
  }
  if (bidderName.trim().length > 100) throw new Error("Please keep names to 100 characters or fewer.");
  if ((typeof amount !== "number" && typeof amount !== "string") || !/^\d+(\.\d{1,2})?$/.test(String(amount))) {
    throw new Error("Enter a valid bid in pounds, using no more than two decimal places.");
  }
  const amountPence = Math.round(Number(amount) * 100);
  if (!Number.isSafeInteger(amountPence) || amountPence <= 0 || amountPence > 2147483647) {
    throw new Error("Please enter a valid bid greater than £0.");
  }
  return { lotId, bidderName: bidderName.trim(), amountPence };
}
