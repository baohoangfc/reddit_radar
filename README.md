# Reddit Radar

Reddit Radar is a Chrome Extension MV3 MVP that monitors configured subreddits for user-defined keywords and notifies you when new matching posts appear.

## Setup

```bash
npm install
npm run generate-icons
npm run build
```

The production extension is generated in `dist/`.

## Privacy

Reddit Radar has no backend and does not require login. Monitor rules, settings, and matched posts are stored locally in your browser with `chrome.storage.local`. See `PRIVACY.md` for the full privacy note.

## Load in Chrome

1. Open `chrome://extensions`.
2. Enable Developer mode.
3. Click Load unpacked.
4. Select the `dist/` folder from this project.

## Test With Example Keywords

1. Open the Reddit Radar extension popup.
2. Add a rule with keyword `vite` and subreddits `webdev, javascript`.
3. Click Check to run a manual check, or wait for the 15-minute alarm interval.
4. Try broader keywords such as `react`, `typescript`, or `chrome` in active subreddits if no matches appear.

Matching is case-insensitive and checks each Reddit post title plus selftext. Duplicate notifications are skipped by Reddit post ID.

## Important Files

- `manifest.json`: Chrome Extension MV3 configuration, permissions, host permissions, popup, options page, icons, and background worker.
- `src/background.ts`: Alarm setup, periodic Reddit checks, deduplication flow, match persistence, notifications, and notification click handling.
- `src/services/reddit.ts`: Fetches `https://www.reddit.com/r/{subreddit}/new.json?limit=25` and maps Reddit JSON into typed posts.
- `src/services/matcher.ts`: Case-insensitive keyword matching and match object creation.
- `src/services/storage.ts`: `chrome.storage.local` access for rules, settings, subreddit normalization, and recent matches capped at 200.
- `src/services/notification.ts`: Browser notification creation and notification ID helpers.
- `src/popup/*`: Popup UI for adding rules, deleting rules, manually checking, and viewing recent matches.
- `src/options/*`: Options UI for enabling/disabling rules, deleting rules, and setting polling interval with a 15-minute minimum.
- `scripts/generate-icons.mjs`: Reproducible PNG icon generator using only Node standard library.
- `vite.config.ts`: Multi-entry Vite build for popup, options, and background, plus manifest/icon copying into `dist/`.

## Release Notes

See `CHANGELOG.md`.
