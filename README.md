# A Day in Bengaluru: live scorecard

Players use their phones as a scorecard. The facilitator's laptop or projector shows the City card, timer, vote and debrief. No app to install and no player sign-in.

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

Everything is in `data.js`: starting meters, task costs, cards, actions per round, loans, scoring and the typical score for each persona. Refresh the page after a change. Don't change it during a game.

After a few playtests, replace the `typical` scores with the real average for each persona. The current ones come from a simulation.

## Data kept

Each game stores the first names players type, their moves and their votes. The facilitator's "Copy results" button leaves names out. To clear old games, delete `rooms` in the database's Data tab.

## Files

`data.js` numbers and cards, `engine.js` rules, `bots.js` practice players, `net.js` live sync, `app.js` screens, `style.css` look, `qr.js` QR codes (qrcode-generator, MIT licence), `test/test.js` rule checks (run `node test/test.js`).
