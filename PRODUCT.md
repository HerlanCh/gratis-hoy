# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Node (v24) server with no dependencies + plain HTML/CSS/JS frontend. Runs with `node server.js`. The server aggregates the data sources (avoids Epic's CORS block) and serves the static frontend. Chosen by the user.

## Users

One person (the owner), a PC/console gamer who opens the page daily to make sure no free game slips by. Personal use; state is stored in the browser (localStorage).

## Product Purpose

Show, at a glance, which games are free **today**, on which platform/store, whether the free offer is to **keep forever** (claim and own) or **temporary** (free weekend / limited play), how long is left, and where to claim it. Success: the user claims every game they care about before it expires, in under a minute a day.

## Positioning

One personal board that merges giveaways from every store (Epic, Steam, GOG, itch.io, IndieGala, Prime, Stove, mobile…) with Epic's own upcoming free game, plus a personal claimed-ledger and a timeline of when each offer ends.

## Operating Context

Daily quick check (morning or evening), mostly desktop, sometimes phone. Action = click through to the store and claim, then mark it claimed.

## Capabilities and Constraints

- Sources: GamerPower API (`/api/giveaways`, type game; CORS open), Epic Games Store `freeGamesPromotions` (current and upcoming free, needs server proxy), FreeToGame API (permanent free-to-play catalogue).
- Content in scope: free-to-keep games, upcoming free games (Epic), permanent free-to-play games. DLC/loot is out of scope.
- Features: platform filters (remembered), "ending soon" alerts (<48h) + browser notification for new games, timeline/calendar view of start→end, "already claimed" mark with money-saved counter.
- Classification keep vs temporary is inferred from source data (title/description keywords like "free weekend", "play for free"); must be labelled honestly when inferred.
- Some giveaways have no end date ("N/A") — show as "sin fecha de fin / hasta agotar".

## Evidence on Hand

Live API data only. No user testimonials, no brand assets, no logo. Store names are referenced as text labels only, not with official logos.

## Product Principles

1. Time left is the most important fact after the game name.
2. Keep vs temporary must never be ambiguous.
3. One click from seeing a game to claiming it.
4. What's already claimed gets out of the way.

## Accessibility & Inclusion

Spanish UI. Status must not rely on color alone (text labels for keep/temporary/ending soon). Respect reduced motion.
