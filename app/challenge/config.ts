export const CHALLENGE_LOT_ID = "captain-pro-challenge";
export type ChallengeLot = {
  id: string;
  active: boolean;
  startingBidPence: number;
  minimumIncrementPence: number;
  currentBidPence: number | null;
  bidderName: string | null;
};
