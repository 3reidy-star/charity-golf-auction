# Charity 4 Ball Auction

Standalone single-page charity golf auction built with Next.js, Prisma and PostgreSQL.

## Features
- One public auction page only — no page per golf club
- Responsive desktop table / mobile cards
- Live current bid and bidder
- Bid modal on the same page
- Minimum bid increment enforcement on the server
- Seed data based on the supplied auction sheet
- Simple admin API foundation for closing/editing lots

## Local setup
1. Copy `.env.example` to `.env` and add a PostgreSQL/Neon `DATABASE_URL`.
2. Run `npm install`.
3. Run `npx prisma db push`.
4. Run `npm run db:seed`.
5. Run `npm run dev`.

## Deploy
Create a brand-new GitHub repository and Vercel project (do not add this to any Pastorfrigor repository). Add `DATABASE_URL` and `ADMIN_SECRET` to Vercel environment variables, then deploy.

## Captain’s Drive-In boards

`/squares` has two independent 11 × 13 boards (A1–K13): £2 and £10 per
square. Both start empty; the PowerPoint names are not imported. `/admin/squares`
uses the existing `ADMIN_PASSWORD` sign-in, shows purchases and verified totals,
closes boards, and announces a winning square. The supplied hole image is used
on both boards. Buyer names are public; card details stay with SumUp.

### Deployment

1. Production Vercel builds run `scripts/prepare-drive-in.cjs`, which applies
   the repeatable, additive SQL in `scripts/drive-in-tables.sql` using the
   existing `DATABASE_URL`. It creates only the new Drive-In tables and indexes.
   An advisory lock serializes concurrent deployments. Preview/local builds skip
   this step. For local setup, review and apply `npx prisma db push`.
   Do not reset or reseed the live auction database.
2. Configure server-only Vercel variables:
   - `SUMUP_API_KEY`: API key with checkout read/write permissions.
   - `SUMUP_MERCHANT_CODE`: the club’s merchant code.
   - `APP_URL`: `https://charity-golf-auction.vercel.app` (no trailing slash).
3. SumUp Hosted Checkout must be available on the merchant account. Confirm
   the event type is accepted by SumUp for the club’s account. Test with a
   SumUp sandbox merchant before adding live credentials.
4. Deploy and test checkout, return, callback, abandonment, simultaneous
   selection of the same square and admin closure. Also test completing an
   existing checkout after the board is closed.

Payments remain disabled until all three variables exist. Server prices are
fixed, independent of client input. Reservations use a board-level PostgreSQL
transaction lock and a unique `(boardId, code)` claim. Checkouts expire after
15 minutes. A claim is released only when SumUp confirms `EXPIRED`, or when
no checkout exists after the reservation deadline. A failed API call never
blindly releases a potentially paid square. `FAILED` is treated as pending
because another payment attempt may still be possible.

Payment callbacks re-fetch the checkout from SumUp and verify the reference,
amount, GBP currency and merchant before marking paid. Duplicate callbacks
are idempotent. If checkout creation times out, the reservation can recover the
remote checkout by its reference. Expired reservations reconcile on board reads;
payment return pages and the admin “Check payment” action also reconcile.
During a SumUp outage claims remain reserved rather than risking double sales.
Closing a board prevents new reservations; existing checkouts can still settle.

Run `npm run test:squares` for the selection and payment-verification tests.


## Breakfast guest checklist and draw

Open `/admin`, sign in with the existing admin password, then choose **Breakfast
guest checklist & draw 1 winner**. Add everyone's names (one per line); new guests start with Receipt received unticked. Each person receives
one entry; add an initial or other detail for people with the same name.

Tick **Receipt received** when the guest hands in their breakfast receipt. This
confirms payment and enters them into the draw. There is only one checkbox.
Ticks save automatically; untick it to remove that guest from the draw. The
winner is selected server-side only from guests whose receipt is confirmed,
and at least one eligible guest is required. No receipt upload is required.
Existing receipt ticks are preserved. The old separate payment flag is no longer
used to determine eligibility.

**Draw 1 winner** uses server-side cryptographic randomness and saves the result
until an administrator explicitly resets it.
The guest list locks once drawn; refreshing or clicking twice cannot redraw it.
Admins can reset the winner while keeping names and checklist ticks, or clear all breakfast names
and winners after testing. Both require typing RESET and confirming. Resetting
does not alter auction lots, bids, square reservations or payments.
One animated name reel reveals the saved winner; the animation
does not choose the winners. Reduced-motion preferences are respected.
Names and receipt confirmations are managed only on `/admin/breakfast`. Click
**View entrants full screen** to open `/admin/breakfast/entrants`. The page
automatically scrolls through only the names with receipts ticked, with pause/resume
controls and a **Continue to draw** button leading to `/admin/breakfast/draw`.
The names loop after a short pause, and scrolling starts paused for reduced-motion
preferences. Entry changes are refreshed automatically. These navigation buttons request
browser fullscreen from the click and show a screen-filling 16:9 layout with large winner names,
no admin entry forms and a full-screen toggle. Starting the draw has no confirmation popup, so fullscreen is retained. The animation runs for 15 seconds from starting the draw; server response time
is included, and a late response never reveals an unconfirmed result. A countdown
and progress bar show time to the reveal. Legacy `?tv=1` links redirect to the draw page.
The TV view checks for updates
every three seconds when idle, so another admin window can control the draw.
The list and results are admin-only. No breakfast payments are collected online.

The existing production table setup also creates the two breakfast tables and
seeds the draw state and adds payment/receipt flags with false defaults. Existing
names and saved results are preserved; confirmation ticks are not inferred from
the old guest list. It is additive and does not change auction bids or SumUp
payments. Preview/local builds skip database setup as before.

Run `npm run test:breakfast` to check name validation and winner selection.


## Committee voting

The banner at the top of `/squares` (and the auction home page) links to `/voting`,
so the existing pinned WhatsApp link remains useful. The ballot has New Members
Role (Jose Cubides, Joe Andrews, Adrian Baines) and Media (Joe Andrews). One selection per role is required, with an abstain option; at least
one candidate must be chosen. Joe Andrews may be selected for either or both
roles. No name, member number or login is requested.

The browser is identified by a random, signed HttpOnly cookie. The database
uniquely stores one ballot per election and browser-token hash; repeat submits
return the already-recorded state, without changing votes. This is a browser
limit, not proof of membership: another browser/device or cleared cookies can
allow another ballot. The signing key uses the existing ADMIN_PASSWORD. Keep
it unchanged during the election to preserve browser recognition. No IP address
or fingerprint is stored. Individual choices are not published.

Admin → Committee voting (`/admin/voting`) requires the existing admin password.
It shows candidate totals and abstentions, and opens/closes voting without
deleting ballots. Voting starts closed. Both ballot submissions and closing
lock the same election row, so no new ballot can pass the closure transaction.

`committee-voting.sql` creates only the two election tables and the initial
closed election. The existing production schema preparation runs this additive
SQL after Drive-In setup; preview/local builds still skip database changes.

Run `npm run test:voting` for candidate validation and browser-token checks.


## Captain & Pro Challenge

The home page `/` now runs one auction to take on Tim (Captain) and Shane (Pro)
together. Name/team entry and bids use the existing Lot/Bid storage, with a
separate fixed lot ID `captain-pro-challenge`. The default first bid and minimum
increase are £5. No closing date or voucher expiry is displayed; admin closes
bidding using **Close bidding** on the challenge lot. Existing admin bid history,
winner correction and reopen controls apply. The public highest bid refreshes
every 10 seconds; name and amount inputs survive refreshes.

The course auction is preserved at `/courses`, including its bid history and
admin controls. It is not linked from the public home page. Its query excludes
the challenge, and its totals never include challenge bids. To feature it again,
move that page's content back to `/` (keep the challenge's separate lot ID).

Production setup inserts only the new challenge lot on first deployment, using
`scripts/captain-pro-lot.sql`. Repeated deployment never reopens it, resets bids,
or overwrites admin edits. The stored expiry is a compatibility value for the
existing voucher schema, not a match deadline. No existing lots are reseeded.

The bid endpoint locks the selected lot while checking its open state and highest
bid, then enforces that lot's starting bid/minimum increment. Simultaneous bids
cannot both pass using a stale price; closure and bids use the same lot row lock.
Run `node --import tsx --test tests/challenge.test.ts` for bidding checks.
