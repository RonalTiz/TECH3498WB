# Leaderboard and Supabase Schema Review

Prepared as a handoff for a follow-up chat. Scope: the current `leaderboard/` pages and the schema/RLS policy text supplied in the conversation. This is a code and schema review; no database or application changes were made.

## Executive summary

The largest risks are relational integrity and scaling. The current schema cannot correctly enforce that a game winner participated in that game, and its deck/player foreign keys do not enforce that a participant uses a deck owned by that player. On the application side, public leaderboards load broad sets of games and participants, then calculate totals in browser code using repeated ID-batched requests. The admin page also loads complete tables without pagination. These approaches will become slow and can silently omit rows at Supabase/PostgREST response limits.

The supplied RLS list includes multiple permissive `SELECT true` policies for the same tables. PostgreSQL combines permissive policies with OR, so one broad policy makes narrower read policies ineffective. Review whether every selected column is intended to be public, because RLS filters rows and does not hide columns.

## Code reviewed

- `leaderboard/index.html` — commander/deck leaderboard and aggregate calculations
- `leaderboard/players.html` — player leaderboard
- `leaderboard/profile.html` — public profile, rank, game record and deck stats
- `leaderboard/user.html` — signed-in profile and game history
- `leaderboard/games-admin.html` — admin data loading, game management and CSV import
- Schema and RLS policy text pasted by the project owner

## High priority findings

### 1. Fix the game winner relationship

The pasted `games` DDL declares two constraints with the same name and separately links `games.id` to `game_players.game_id` and `games.winner_player_id` to `game_players.player_id`. A foreign key on each column separately cannot establish that the winner is a participant in that same game. The second reference is also not backed by a unique key on `game_players.player_id`.

Recommended design:

- Keep `game_players.game_id -> games.id` and the participant primary key `(game_id, player_id)`.
- Make the winner relationship a single composite FK: `games (id, winner_player_id) -> game_players (game_id, player_id)`. The nullable winner permits pending games to be created before participants are inserted.
- Add a check constraint that matches the app's result lifecycle, such as requiring a winner for `result = 'win'` and no winner for `pending` or `draw`, if this matches intended rules.
- Give every constraint a distinct, descriptive name.

`games-admin.html` currently creates a pending game, inserts participants, and updates the result/winner afterward. This sequence can satisfy the composite FK. A database RPC can make the full workflow atomic (see below).

### 2. Enforce deck ownership for each participant

The pasted `game_players` constraints separately reference `decks(id)` and `decks(player_id)`. `decks.player_id` is not unique, so it cannot be the target of a normal FK. Even if it were, two separate FKs would not prove that the selected deck belongs to the selected player.

Recommended design:

- Add a unique key on `decks (id, player_id)` (the `id` PK already makes pairs unique, but PostgreSQL needs a matching unique key for this composite FK).
- Replace the separate deck/owner references with `game_players (deck_id, player_id) -> decks (id, player_id)`.
- Keep `game_players.player_id -> players.id` and `game_players.game_id -> games.id`.

This prevents mismatched ownership at the database boundary, regardless of which client inserts a participant.

### 3. Replace broad repeated read policies with a deliberate public surface

The attached policy listing has several duplicate permissive `SELECT true` policies on `commanders`, `decks`, `game_players`, `games`, and `profiles`. Since permissive policies are ORed, a `true` policy grants every row to its role and makes any more restrictive SELECT policy on that table ineffective. Duplicates also make policy intent harder to audit.

Recommendations:

- Remove duplicate policies after verifying which roles and reads each page needs.
- Decide which fields are public. RLS is row-level, not column-level. If profile email/private fields must stay hidden, do not expose the full `profiles` table to anonymous users; use explicit column grants and/or a safe public view/RPC containing only approved fields such as display name and avatar.
- Recheck `profile_decklists`: the supplied insert policy appears to have a NULL `WITH CHECK`. Set `WITH CHECK (user_id = auth.uid())`. Add an UPDATE policy only if the UI needs to edit existing rows, and constrain both `USING` and `WITH CHECK` to the owner.
- Consolidate duplicate avatar storage policies. Keep public avatar reads only if that is intended; retain owner-scoped upload/update/delete checks based on the first storage path segment.
- Verify `is_current_user_admin()` is not client-writable, uses a hardened `search_path` if `SECURITY DEFINER`, and does not recurse through RLS in a way that breaks authorization.

### 4. Move all-time leaderboard aggregation out of the browser

`leaderboard/index.html` loads completed games, batches their IDs to load `game_players`, then fetches decks and commanders and computes usage/score in JavaScript. `leaderboard/players.html` loads all players and completed games, then batches participants and aggregates stats in the browser. `leaderboard/profile.html` loads a player's participation rows, related games and all participants for those games to compute points, W/L/D and deck totals.

This causes growing payloads and multiple network round trips as history grows. The helper batching avoids a single oversized `IN` expression but does not make the full-history design scalable. It also depends on complete pagination; a missed batch or row cap can produce incorrect totals.

Recommended design:

- Implement aggregate queries as SQL views or RPCs (for example, player and commander/deck leaderboard summaries with game counts, wins, draws, points and rank).
- Return only the fields and ranked rows required by each page, and paginate the displayed results.
- Keep detailed game history paginated and fetch participant details for the selected page only.
- Centralize the points formula in one database function/view so `players.html`, `profile.html`, and the commander/deck page cannot drift.

The current profile calculation awards a win `1 + number_of_participants` points and a draw `1`; inspect the product rules and make the same formula authoritative everywhere. The player page has a separate score display/sort path, while profile rank uses the stored `players.player_score`; ensure these values are maintained by the same rule.

### 5. Paginate or target admin queries

`games-admin.html` `loadData()` concurrently fetches players, decks, commanders, games and game participants without range pagination. Supabase/PostgREST commonly applies a configured maximum response size. Once a table exceeds that cap, the page can appear to load successfully while omitting records. The page also retains large complete datasets in the browser for filtering/rendering.

Recommended design:

- Paginate games and other unbounded lists with stable ordering and range/cursor pagination.
- Load players/decks/commanders as targeted autocomplete/search results rather than whole tables where possible.
- Fetch participants only for the games currently displayed/edited.
- Make CSV import validate rows and report rejected/duplicate rows clearly.

### 6. Make game creation/import transactional

The admin create-game flow inserts a game, inserts participants, updates result/winner, and attempts a delete if an intermediate request fails. These are separate HTTP transactions. Cleanup can fail or leave incomplete data, and CSV import has similar multi-step database operations.

Recommended design: a Postgres RPC that validates the request and inserts the game plus participants and final result in one transaction. Have the browser send one structured payload and show a useful validation error if the RPC rejects it. Apply the same approach to multi-row imports or use a staging table followed by a transactional import function.

## Index recommendations

Confirm existing indexes first; avoid adding duplicates. PostgreSQL automatically indexes primary/unique keys, but it does not automatically index referencing FK columns.

Likely useful based on observed filters/joins:

- `game_players (player_id, game_id)` for profile histories and player-centered queries; optionally include `deck_id, turn_order` if plans show a benefit.
- `game_players (deck_id, player_id)` if ownership checks or deck-centered joins need it; the composite FK's referenced unique key belongs on `decks`, not here.
- `games (played_at DESC, id)` for recent-game pages, or an index aligned to the actual result/date filters. A partial index for completed results may help if the query predicates use it consistently.
- `players (player_score DESC, id)` for score-ordered leaderboards and rank queries using `player_score > ...`.
- `players (user_id)`; make it a unique partial index `WHERE user_id IS NOT NULL` only if the product guarantees at most one player row per account. `user.html` uses `.maybeSingle()` on `players.user_id`, so duplicates currently cause ambiguity/error.
- `decks (player_id, id)` for account/player deck lookups and `game_players` deck-owner joins.
- `profile_decklists (user_id, created_at DESC)` for owner profile lists.
- A unique partial index on `commanders (scryfall_id) WHERE scryfall_id IS NOT NULL` if duplicate Scryfall records are not allowed.

Use `EXPLAIN (ANALYZE, BUFFERS)` against representative queries on realistic data before keeping optional indexes. Indexes speed reads but add write/storage cost.

## Other schema improvements to consider

- `profiles.display_name` only checks maximum length; decide whether blank/whitespace-only names are valid and align it with the UI's trimmed input behavior.
- Add range checks for counters such as `final_life`, `poison`, `energy`, `experience`, `rad`, `treasure`, and `starting_life` if negative values are invalid in the product.
- `commander_damage_received text` is hard to validate and aggregate. If it stores per-commander values, use a normalized child table keyed by `(game_id, player_id, commander_id)` or a validated JSONB structure. Choose based on query needs; normalized rows are better for reporting and referential integrity.
- `numeric` for scores and duration is flexible but may be unnecessarily broad. Use bounded precision (such as `numeric(12,2)`) if fractional values are required; use integer minutes if they are not.
- Decide explicit `ON DELETE` behavior. Historical game records often should restrict deletion of referenced players/decks, while profile/account cleanup may need cascades. Do not cascade historical data accidentally.
- `players.user_id` is nullable. Keep multiple/unlinked player rows possible if they represent guests; enforce uniqueness only for linked accounts if that is the intended model.

## Suggested implementation order

1. Confirm score/result rules and whether one auth account maps to one player.
2. Repair the composite winner and deck-owner constraints, and add data checks after auditing existing rows for violations.
3. Simplify RLS policies and inspect table/column grants plus storage policies.
4. Add/verify measured indexes for player, date, and owner access patterns.
5. Add SQL aggregate views/RPCs and switch public leaderboard pages to them.
6. Add pagination/targeted fetching to `games-admin.html` and game history.
7. Move multi-step game creation/import into transactional RPCs.

## Validation checklist for a follow-up implementation

- Existing rows pass checks for winner participation and deck ownership before constraints are validated/enforced.
- Anonymous and authenticated users see only intended rows and columns; test both roles explicitly.
- Owner profile edits and decklist insert/update/delete behave as intended; another user cannot write them.
- Leaderboard totals and rank match known hand-calculated fixtures for wins, losses, draws, pending games, and multiplayer participant counts.
- Pages with more rows than the REST cap still show complete/paginated results.
- Failed game/import RPCs leave no partial records.
- Query plans show the intended indexes are used on production-shaped data.

## Limitations

This review is based on the checked-in HTML/JavaScript and the schema/RLS text supplied in chat. I did not connect to the live Supabase project, inspect production table sizes/query plans, or execute database migrations. Treat SQL changes as recommendations until existing data and product rules are checked.
