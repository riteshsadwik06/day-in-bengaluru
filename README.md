# A Day in Bengaluru

**Live the day** is for one person, with no facilitator: pick someone, live their day a moment at a time, and see what the same moments cost other people. The scenes are in `storydata.js`.

**Play in a room** is the group game. Players use their phones as a scorecard. The facilitator's laptop or projector shows the City card, timer, vote and debrief. No app to install and no player sign-in.

## In the room

The big screen carries the news, the four lives side by side and a question to talk about. Phones hold your own numbers and confirm deals. The bell rings by itself. The facilitator reads the news aloud, presses the button at the bottom and lets people talk.

During a round the big screen is a live board: the clock, who is doing what, who is looking for help and what just happened. It never shows scores or anyone's numbers until the end. To show it on a second screen, open the game there, type the code and choose "Just show me the big screen".

## If something goes wrong

- **Someone changes phone or loses their place:** open the link, type the code and tap their name under "Already playing?".
- **Someone runs out of something:** the big screen names them and their phone offers a rest or a loan. The game warns you if you start the round before they choose.
- **A price feels too low:** the helper taps a higher number instead of "Say no". The counter-offer shows on the big screen.
- **Someone stops early:** they tap "I'm done for this round", and the bell rings by itself once everyone is finished.
- **Two players on one browser:** open a second tab and type a new name. Each tab is its own player.
- **You want another round of the whole game:** on the last results screen choose "Play again, same people". Nobody rejoins, and everyone becomes a different persona.
- **Someone leaves for good:** open "People" on the host's screen and remove them.
- **The host's laptop stops:** on another laptop open the game, type the same code and tap "Host from here". There is only ever one code.

## Where it lives

| Part | Where |
|---|---|
| The page | GitHub Pages: https://riteshsadwik06.github.io/day-in-bengaluru/ |
| The live sync | Firebase project `day-in-bengaluru`, Realtime Database in Singapore, free Spark plan |

## Moving it to the hub's accounts

1. Sign in to console.firebase.google.com with the hub's Google account and create a project. Analytics isn't needed.
2. Open **Realtime Database**, choose **Create database**, pick the Singapore region and start in **locked mode**.
3. On the **Rules** tab, paste everything in `database.rules.json` and publish.
4. Copy the database address from the **Data** tab into `config.js`.
5. Transfer or copy this repository to the hub's GitHub account, and turn on Pages under Settings.

The database address is not a secret. The rules let anyone with a game's four-letter code read that game and add moves to it. Nobody can edit or delete a move.

## Change the numbers

Everything is in `data.js`: starting meters, task costs, cards, actions per round, loans, scoring and the typical score for each persona. Raise `build` in `data.js` and the `?v=` numbers in `index.html` together, so nobody keeps an old copy. Refresh the page after a change. Don't change it during a game.

After a few playtests, replace the `typical` scores with the real average for each persona. The current ones come from a simulation.

## Still to check

Shantha's and Kavya's scenes were written for the game. Check them with domestic workers and first-generation students before a public launch. Manju's and Tanya's draw on the team's research, but the scenes themselves are new.

## Data kept

Live the day stores nothing online.

Each game stores the first names players type, their moves and their votes. The facilitator's "Copy results" button leaves names out. To clear old games, delete `rooms` in the database's Data tab.

## Files

`data.js` numbers and cards, `storydata.js` story scenes, `story.js` story rules, `storyui.js` story screens, `engine.js` rules, `bots.js` practice players, `net.js` live sync, `app.js` screens, `style.css` look, `qr.js` QR codes (qrcode-generator, MIT licence), `test/test.js` rule checks (run `node test/test.js` and `node test/story.test.js`).
