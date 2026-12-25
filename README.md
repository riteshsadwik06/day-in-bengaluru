# A Day in Bengaluru

**Play in a room** (v3: Goals, Tasks and Trades) is the group game. Players use their phones to track meters, pick between two ways of doing each task, trade, ask for help, preview policy options privately, and write a day's diary. The host's laptop or projector shows the City card, live board, corner vote, and gallery-walk end screen, with no points or leaderboard during play. No app to install and no player sign-in.

**Play alone as a story** is for one player (about 10 minutes), with no host. It uses the same tasks, costs, trades and cards as the room game, read from `data.js`. Only its words live in `storydata.js`.

## How v3 works

- **4 rounds × 2 actions**: Morning, Midday, Evening, and Night.
- **8 tasks per persona**: 3 goals (4 goal tasks for Shantha and Manju), 1 stretch goal (something for yourself, tie-break only), and 4 everyday tasks. Each task has **two ways** of doing it, and each way writes a line to your diary.
- **Duties**: Kavya's exam fee (`S−2` if undone) and Manju's battery swap (`S−1`) and blocked ID (`₹−2`). Checked at the end of Night.
- **2 fixed trades per persona**: usable any time, taking **no action**.
- **Helping**: `delivery` (Manju, default ₹1 / E1), `household` (Shantha, default ₹2 / E1), `form` (Kavya, default ₹1 / T1), `referral` (Tanya, favour / T1), `chip` (anyone, ₹1), and `sign2` (two different personas, free). Helping never uses an action.
- **Meters**: Time, Energy and Safety run from `0` to `10`. **Money has no cap.** There are no automatic top-ups between rounds.
- **Late calls**: Tanya loses 1 Energy after Midday and after Evening.
- **Policy vote**: after Midday. Votes are weighted: Tanya 3, Kavya 2, Shantha and Manju 1. Each player privately sees what each of the 3 options does for them before voting.
- **Life cards about your own tasks**: Kavya's exam fee, Tanya's daycare and Manju's blocked ID are the same thing as the task on their list. Settling the card settles the task, and the card isn't dealt once the task is done (`sameThing` in `data.js`).
- **Contradictions**: a City card that contradicts the policy the room voted in isn't drawn afterwards (`notAfter` in `data.js`).
- **Swapping personas**: before the game starts, a player can swap with another player under "Change persona".
- **Loan-app advance**: once per game if a meter hits `0` (rounds 1–3): `+3` to that meter now, `−₹1` after every later round.
- **Winning**: finish all your goals with no meter at `0` at night. Everyone who finishes wins together. Tie-break (if wanted): stretch goal first, then help given.

## In the room (hybrid)

- **Printed / physical**: A5 persona cards, A4 day sheets (one handwritten diary line per round), corner vote signs (Tanya holds "3 votes", Kavya "2", Shantha and Manju "1"), and a gallery walk before debrief.
- **Optional QR station signs**: in the lobby, the host can check **Require QR station scans** to unlock tasks only after players scan the sign at that station (`Home`, `Tech Park`, `College`, `Market`, `Ward Office`, `Clinic`). Scanning with the phone camera opens a new tab and the game carries on there. Leave it off for rooms with spotty Wi-Fi or solo practice.
- **Live board**: shows the clock, who is choosing, who is looking for help, and diary moments, never scores or meter numbers.

## Words used on screen

Keep to these, so one thing has one name: **round** (Morning, Midday, Evening, Night), **action**, **goal**, **stretch goal**, **everyday task**, **duty**, **trade**, **request** (asking for help), **loan**, **City card**, **Life card**, **Policy vote**, **persona**, **host**. Money amounts are always written as ₹.

## If something goes wrong

- **Someone changes phone or loses their place:** open the link, type the code and tap their name under "Already playing?".
- **A price feels too low:** the helper taps a higher number instead of "Say no". The counter-offer shows on the asker's phone and the big screen.
- **Someone stops early:** they tap "I'm done for this round". The round ends by itself once everyone is done.
- **Two players on one browser:** open a second tab and type a new name. Each tab is its own player.
- **Another game with the same people:** on the last results screen choose "Play again, same people". Everyone rotates to a new persona.
- **Someone leaves for good:** open "People" on the host's screen and remove them.
- **The host's laptop stops:** open the game on another laptop, type the same code and tap "Host from here".

## Where it lives

| Part | Where |
|---|---|
| The page | GitHub Pages: https://riteshsadwik06.github.io/day-in-bengaluru/ |
| The live sync | Firebase project `day-in-bengaluru`, Realtime Database in Singapore, free Spark plan |

## Change the numbers or simulate

- Game data lives in `data.js` (generated from `sim/day-in-bengaluru-v3.json` and `sim/cards.json`). Raise `rules.build` in `data.js` and every `?v=` in `index.html` together so browsers load the new files.
- Run the Python balance simulator: `python3 sim/sim3.py` (data in `sim/v3data.py`, decks in `sim/cards.json`).
- Run rule tests: `node test/test.js` and `node test/story.test.js`.

## Data kept

The solo story stores nothing online. Each room stores first names, moves, diaries, and votes in Firebase. The host's "Copy results for the team" CSV omits names.

## Files

`data.js` v3 numbers/tasks/decks, `engine.js` v3 rules, `bots.js` v3 practice players, `app.js` room/phone/big-screen UI, `style.css` styles, `net.js` live sync, `qr.js` QR codes (qrcode-generator, MIT licence), `storydata.js` / `story.js` / `storyui.js` standalone solo story, `sim/` Python balance simulator & v3 JSON spec, `test/test.js` & `test/story.test.js` automated tests.
