# ACRION OS

A life dashboard: tasks, repeating habits, goals, a calendar, fitness, wellbeing and money. No AI, no subscription, works offline. Google sign-in is optional.

- **Glass Ember and Glass Tide** keep it plain and clean.
- **RPG mode** turns the same data into a game with XP, bosses, a character and rewards, in the style of a fictional megacorp called ENMA.
- **Fitness** has live workout logging, routines, a weekly plan, training blocks, records, a muscle map, progress photos and a coach that works from fixed rules.

It used to be called LifeDeck. Saved data moves across by itself.

## Get the Windows app

Every push to `main` builds it. Open **Actions > Windows app**, pick the latest run and download **ACRION-OS-Windows**. Inside are:

- `ACRION-OS-Setup-x.x.x.exe`, the installer
- `ACRION-OS-Portable-x.x.x.exe`, which runs without installing

Windows may say "unknown publisher" because the app isn't signed. Choose **More info > Run anyway**.

To publish a version under **Releases**, change `version` in `package.json`, then push a matching tag such as `v2.0.1`.

## Bring your workouts over from Forge

In Forge, open **Export**, choose **JSON** and download it. In ACRION OS, go to **Settings > Fitness > Import from Forge**. Importing the same file twice doesn't make duplicates.

## Turn on Google sign-in and sync

1. Go to https://console.firebase.google.com and create a project. You can say no to Analytics.
2. **Authentication > Sign-in method:** turn on **Google**.
3. **Authentication > Settings > Authorized domains:** make sure `localhost` is listed (the Windows app needs it). Add `eymensaiem66-lgtm.github.io` if you use the phone version.
4. **Firestore Database:** create a database in production mode. Pick a location near you.
5. **Firestore Database > Rules:** replace what's there with the contents of `firestore.rules`, then publish. This is what keeps each person's data private from other users.
6. **Project settings > General > Your apps:** add a **Web** app and copy the `firebaseConfig` block.
7. Paste it into ACRION OS under **Settings > Account and sync**, or put it in `src/firebase-config.js` so every copy of the app has it built in. Do the second one for the phone version.

The settings in that block identify your project. They are not passwords.

## Get it on your phone

1. In this repo: **Settings > Pages > Source > GitHub Actions**. Pages on a private repo needs a paid GitHub plan. A public repo is free; it shows the code, never your data.
2. Run **Actions > Phone and web version**.
3. Open `https://eymensaiem66-lgtm.github.io/lifedashboard/` on your phone, then **Add to Home Screen**.

## Work on it

Needs Node 22.

```
npm install
npm run dev        # in the browser
npm run desktop    # as a desktop app
npm test
npm run dist:win   # build the .exe files (on Windows)
```

| Where | What |
|---|---|
| `src/game.js` | XP, coins, energy, health, streaks and boss rules |
| `src/words.js` | Theme list, and the wording each theme uses |
| `src/styles/` | One file per theme family, plus the shared layout |
| `src/art.jsx` | Backgrounds, portraits and bosses, all drawn in code |
| `src/store.js`, `src/sync.js`, `src/cloud.js` | Saving, merging devices, Firebase |
| `src/fitness/` | Exercise list, workout maths, coach rules, Forge import |
| `electron/` | The Windows app shell |
| `installer/` | The installer, its ASCII animation, and the check GitHub runs on it |

## How saving works

Data is saved on the device first. When you're signed in, each change is also sent to your own area in Firestore, and the newest edit of each item wins. Scores are worked out from your history rather than stored, so two devices can't disagree. Use **Settings > Backup** to keep your own copy.

Backgrounds you add and progress photos stay on the device and never sync.

## Credits

Body map: [react-body-highlighter](https://github.com/giavinh79/react-body-highlighter) (MIT). Fonts: Geist, Instrument Serif, Chakra Petch, Michroma and Noto Sans JP (SIL Open Font License).
