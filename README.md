# ACRION OS

A life dashboard: tasks, repeating habits, goals, a calendar, fitness, wellbeing and money. No AI, no subscription, works offline. Google sign-in is optional.

- **Glass Ember and Glass Tide** keep it plain and clean.
- **RPG mode** turns the same data into a game with XP, bosses, a character and rewards. Pick a world: ENMA Corp, a black and red megacorp, or Sol Coast, a sunset beach city.
- **Fitness** has live workout logging, routines, a weekly plan, training blocks, records, a muscle map, progress photos and a coach that works from fixed rules.

- **Quick add** files a typed line like "gym tomorrow 6pm" or "spent 12.50 on lunch". On Windows, press Ctrl + Shift + Space from anywhere.
- **Calendars** from Google, Apple or Outlook appear by link in the Windows app, or from a file anywhere.
- **Reminders** keep working on Windows with the window closed. For phones, Settings can make a file your phone's calendar opens.
- **Projects** hold your apps, businesses and team work: tasks, milestones, links and notes, plus money and contacts for a business. Add `#name` in Quick add to file something under one.
- **Habits** each get their own colour and a GitHub-style heatmap. Open one for its streak, longest run, usual time, goal and records, or to correct a past day.
- **Weekly review, bills, subscriptions and savings goals** are built in.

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
3. **Authentication > Settings > Authorized domains:** make sure `localhost` is listed (the Windows app needs it). Add `eymensaiem66-lgtm.github.io` for the phone version. `acrionos.web.app` is there already.
4. **Firestore Database:** create a database in production mode. Pick a location near you.
5. **Firestore Database > Rules:** replace what's there with the contents of `firestore.rules`, then publish. This is what keeps each person's data private from other users.
6. **Project settings > General > Your apps:** add a **Web** app and copy the `firebaseConfig` block.
7. Put its values in `src/firebase-config.js`, so every copy of the app has sync built in. **This is already done for the `acrionos` project.**

Use **Firestore Database**, not Realtime Database. They look alike, and the rules only work in the first.

The settings in that block identify your project. They are not passwords.

## Get it on your phone

**While this repo is public:** set **Settings > Pages > Source** to **GitHub Actions**. Every push to `main` then updates `https://eymensaiem66-lgtm.github.io/lifedashboard/`. Open it in Safari, then **Share > Add to Home Screen**. Making the repo private turns this off.

**To make the repo private,** use Firebase Hosting instead, at `https://acrionos.web.app`:

1. Firebase console: open **Hosting** and press **Get started**. Skip through its steps.
2. Firebase console: **Project settings > Service accounts > Generate new private key**. This file is a real secret. Never commit it or share it.
3. This repo: **Settings > Secrets and variables > Actions > New repository secret**. Name it `FIREBASE_SERVICE_ACCOUNT`, paste the whole file as the value, then delete the file from your computer.
4. Run **Actions > Phone and web version**, check the new address works, sign in there, then make the repo private.

## The waitlist page

It lives in `public/waitlist` and is published with the web version at `/waitlist/`. Before you share it:

1. Set up Firebase (above) and publish `firestore.rules`, which lets the page add emails but never read them.
2. Fill in `contact` in `public/waitlist/config.js`. Signups stay off until you do.
3. Signups appear in the Firebase console under **Firestore Database > waitlist**.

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
| `src/projects.js` | Projects, milestones, business money and contacts |
| `src/capture.js`, `src/review.js`, `src/bills.js`, `src/ics.js`, `src/reminders.js` | Quick add, weekly review, bills, calendar files, reminders |
| `src/fitness/` | Exercise list, workout maths, coach rules, Forge import |
| `electron/` | The Windows app shell |
| `installer/` | The installer, its ASCII animation, and the check GitHub runs on it |

## How saving works

Data is saved on the device first. When you're signed in, each change is also sent to your own area in Firestore, and the newest edit of each item wins. Scores are worked out from your history rather than stored, so two devices can't disagree. Use **Settings > Backup** to keep your own copy.

Backgrounds you add and progress photos stay on the device and never sync.

## Credits

Body map: [react-body-highlighter](https://github.com/giavinh79/react-body-highlighter) (MIT). Calendar reading: [ical.js](https://github.com/kewisch/ical.js) (MPL 2.0). Fonts: Archivo, Plus Jakarta Sans, Geist, Instrument Serif, Chakra Petch, Michroma and Noto Sans JP (SIL Open Font License).
