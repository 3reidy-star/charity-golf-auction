import Link from "next/link";
import VotingBanner from "@/app/voting/VotingBanner";
import { prisma } from "@/app/lib";
import { CHALLENGE_LOT_ID } from "@/app/challenge/config";
import ChallengeClient from "@/app/challenge/ChallengeClient";
export const dynamic = "force-dynamic";
export default async function Home() {
  const lot = await prisma.lot.findUnique({
    where: { id: CHALLENGE_LOT_ID },
    include: { bids: { orderBy: [{ amountPence: "desc" }, { createdAt: "asc" }], take: 1 } },
  });
  const challenge = lot ? {
    id: lot.id, active: lot.active, startingBidPence: lot.startingBidPence,
    minimumIncrementPence: lot.minimumIncrementPence,
    currentBidPence: lot.bids[0]?.amountPence ?? null,
    bidderName: lot.bids[0]?.bidderName ?? null,
  } : null;
  return <main className="challengePage">
    <VotingBanner />
    <header className="challengeHero">
      <p className="eyebrow">THE ESSEX · SUPPORTING SPREAD A SMILE</p>
      <h1>Take on the<br /><span>Captain &amp; Pro</span></h1>
      <p className="challengeIntro">Think you can beat Tim and Shane? Bid for the chance to take them on together.</p>
      <div className="challengeOpponents" aria-label="Your opponents">
        <div><span className="challengeInitial" aria-hidden="true">T</span><p><strong>Tim</strong><span>The Captain</span></p></div>
        <span className="challengePlus" aria-hidden="true">&amp;</span>
        <div><span className="challengeInitial" aria-hidden="true">S</span><p><strong>Shane</strong><span>The Pro</span></p></div>
      </div>
    </header>
    <ChallengeClient lot={challenge} />
    <section className="challengeHow"><h2>One match. A great cause.</h2><p>Enter your names and place your bid. The highest bidder when the auction closes wins the chance to take on Tim and Shane. Match arrangements will be confirmed with the winner.</p></section>
    <nav className="squaresNav"><Link href="/squares">Captain’s Drive-In squares</Link></nav>
    <section className="charityInfo"><p className="eyebrow">PLAY FOR A SMILE</p><h2>Supporting Spread a Smile</h2><p>Your bids support seriously ill children and young people through hospital visits, family events and creative activities.</p><a href="https://spreadasmile.org/" target="_blank" rel="noopener noreferrer">About Spread a Smile</a></section>
    <footer>Thank you for supporting Spread a Smile.</footer>
  </main>;
}
