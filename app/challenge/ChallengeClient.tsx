"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { minimumBidPence } from "./bidding";
import type { ChallengeLot } from "./config";
function money(pence: number) {
  return new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP", maximumFractionDigits: pence % 100 ? 2 : 0 }).format(pence / 100);
}
export default function ChallengeClient({ lot }: { lot: ChallengeLot | null }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const submitting = useRef(false);
  const minimum = lot ? minimumBidPence(lot, lot.currentBidPence) : 0;
  useEffect(() => {
    const refresh = () => { if (!document.hidden && !submitting.current) router.refresh(); };
    const timer = window.setInterval(refresh, 10000);
    window.addEventListener("focus", refresh);
    return () => { window.clearInterval(timer); window.removeEventListener("focus", refresh); };
  }, [router]);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!lot?.active || submitting.current) return;
    submitting.current = true;
    setBusy(true); setError(""); setSuccess("");
    try {
      const response = await fetch("/api/bids", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ lotId: lot.id, bidderName: name, amount }),
      });
      const data = await response.json();
      if (!response.ok) { setError(data.error || "Unable to place your bid."); router.refresh(); return; }
      setSuccess(`Your bid of ${money(Math.round(Number(amount) * 100))} has been recorded. Thank you!`);
      setAmount(""); router.refresh();
    } catch {
      setError("Unable to confirm your bid. Check the current highest bid before trying again.");
      router.refresh();
    } finally { submitting.current = false; setBusy(false); }
  }
  return <section className="challengeBidding" aria-label="Captain and Pro auction">
    <div className="challengeStanding">
      <span className="challengeStatus">{!lot ? "Coming soon" : lot.active ? "Bidding open" : "Bidding closed"}</span>
      <p>{!lot?.active && lot?.currentBidPence ? "Winning bid" : "Current highest bid"}</p>
      <strong className="challengeAmount">{lot?.currentBidPence ? money(lot.currentBidPence) : "No bids yet"}</strong>
      <p className="challengeBidder">{lot?.bidderName || "Be the first to take them on"}</p>
      {lot?.active && <p className="challengeMinimum">Next bid: {money(minimum)} or more<br />Minimum increase: {money(lot.minimumIncrementPence)}</p>}
      <small>Highest bid refreshes automatically.</small>
    </div>
    <div className="challengeFormPanel">
      <h2>{lot?.active ? "Put your names forward" : lot ? "Bidding has closed" : "Getting ready for the challenge"}</h2>
      {lot?.active ? <form onSubmit={submit} className="challengeForm">
        <label htmlFor="challenge-name">Your names / team<input id="challenge-name" value={name} onChange={e => { setName(e.target.value); setSuccess(""); }} maxLength={100} required autoComplete="name" placeholder="Who’s taking them on?" disabled={busy} /></label>
        <label htmlFor="challenge-amount">Your bid (£)<input id="challenge-amount" type="number" min={minimum / 100} step="0.01" value={amount} onChange={e => { setAmount(e.target.value); setSuccess(""); }} required inputMode="decimal" placeholder={(minimum / 100).toFixed(2)} disabled={busy} /></label>
        <p className="challengePrivacy">Your names and bid will be shown publicly if you lead the auction.</p>
        <button className="challengeBidButton" type="submit" disabled={busy}>{busy ? "Placing your bid…" : "Place bid"}</button>
      </form> : <p>{lot ? "Thank you to everyone who bid in support of Spread a Smile." : "Bidding will be available here shortly."}</p>}
      {error && <p className="error" role="alert">{error}</p>}
      {success && <p className="success" role="status">{success}</p>}
    </div>
  </section>;
}
