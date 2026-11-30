-- Reuse existing storage. The date is a compatibility value, not a match expiry.
-- No voucher expiry appears on the challenge screen. Preserve bids and closure.
INSERT INTO "Lot" ("id", "golfClub", "location", "expiry", "format", "startingBidPence", "minimumIncrementPence", "displayOrder", "active", "createdAt", "updatedAt")
VALUES ('captain-pro-challenge', 'Captain & Pro Challenge — Tim and Shane', 'The Essex', '2099-12-31T12:00:00Z', 'Take on Tim as Captain and Shane as the Pro together', 0, 500, -1, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT ("id") DO NOTHING;
