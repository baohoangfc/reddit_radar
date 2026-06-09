# Privacy Policy

Reddit Radar is a local-first Chrome extension.

## Data Stored

The extension stores the following data in `chrome.storage.local`:

- Monitor rules you create, including keywords and subreddit names.
- Extension settings, including the polling interval.
- Recent matching Reddit posts, capped at the latest 200 matches.
- Last check status, including last checked time and non-sensitive fetch errors.

## Data Transmission

Reddit Radar does not run a backend server and does not send your rules or matches to the developer.

The extension fetches public Reddit JSON endpoints for the subreddits you configure:

```txt
https://www.reddit.com/r/{subreddit}/new.json?limit=25
```

## Permissions

- `storage`: Save rules, settings, matches, and check status locally.
- `alarms`: Run periodic checks at a conservative interval.
- `notifications`: Show browser alerts for new matches.
- `tabs`: Open a matched Reddit post when you click a match or notification.
- `https://www.reddit.com/*`: Fetch public subreddit posts.

## Third Parties

Reddit receives requests for the public subreddit JSON feeds that you configure. Reddit Radar does not integrate with analytics, advertising, payment, or tracking services.

## Contact

Open an issue on the project repository for privacy questions or deletion requests. Since data is stored locally in your browser, deleting the extension or clearing extension storage removes the stored data.
