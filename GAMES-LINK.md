# The games' link: Domeworlds and Sealwatch

The link is opt-in. It stays off unless the player turns it on, and it needs a signed-in account. Players who don't link play each game on its own, exactly as before. Unlinking never takes away anything already earned.

## The worker (stats worker, `POST /acct`, shared cookie)

All three ops answer `{error:'signed out'}` when no one is signed in.

| Op | Body | Answer |
|---|---|---|
| `linkget` | none | `{ on, links: { dw:{…, at}, sw:{…, at} } }` |
| `linkset` | `on: true\|false` | `{ on }`. One switch per account, shared by both games |
| `linkput` | `game: 'dw'\|'sw'`, `link: {…}` | `{ at }` |

`linkput` checks two things:
- The `link` block must be an object of at most 4000 chars, or the answer is `{error:'size'}`.
- `game` must be `dw` or `sw`, or the answer is `{error:'game'}`.

Deleting an account deletes its link rows too.

## Each game's block

A game sends its block when signed in and whenever the block changes, whether linked or not. The other game needs the block to know that the player plays both.

| Game | Block |
|---|---|
| Domeworlds (`dw`) | `{ v:1, heroes:[ids freed by the story], worlds:[freed world ids] }` |
| Sealwatch (`sw`) | `{ v:1, heroes:[ids freed by the story], chapters:['Y','P','S' for each chapter trial won: YT, PT, ST] }` |

Story-freed means a stage won or a goal met. Bought heroes stay in their own game. Hero ids are the same in both games.

## What linked means

In Domeworlds (`src/link.js`):
- Sealwatch's heroes join the roster.
- Each chapter won leaves the Watch's mark on its world, worth +25 rubies:

  | Chapter | World |
  |---|---|
  | Y | orion |
  | P | pleiades |
  | S | sirius |

- All three marks unlock the Watch Insignia look for every hero.
- Orion, the Pleiades and Sirius each get a row on the world card that links to `https://thelightworkers.co.uk/sealwatch/?chapter=Y|P|S`.

In Sealwatch (its own half, to build):
1. Push its block with `linkput` (game `sw`).
2. Add a "Link with Domeworlds" switch in Settings, for signed-in players only. It calls `linkset` and reads the state with `linkget`.
3. Show the invitation once:
   - When: the player is signed in, `links.dw` exists, `on` is false, and they have never answered (a local flag).
   - Buttons: "Link them" and "No thanks".
4. When linked:
   - Add the heroes in `links.dw.heroes` that its roster has, with a toast.
   - `links.dw.worlds` may open chapters, for example orion freed opens chapter Y.
5. On load, `?chapter=Y|P|S` opens that chapter's card or briefing, never straight into a match. Then strip it from the URL.

## Local test

1. In `lightworkers-site/stats-worker`, run `npx wrangler@4 dev --local --port 8788 --ip 127.0.0.1 --var DEV:1`. Port 8787 is used by the rooms worker.
2. Email sign-in codes print in the worker's log as `[dev] sign-in code ……`.
3. The game on localhost calls `127.0.0.1:8787` when the page has `?stats=1`. In a test tab, point the `/acct` calls at 8788.

Deploying the stats worker needs the user's OK.
