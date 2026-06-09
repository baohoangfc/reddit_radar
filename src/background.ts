import { createMatch, postMatchesKeyword } from "./services/matcher";
import { extractMatchIdFromNotification, notifyMatch } from "./services/notification";
import { fetchLatestPosts } from "./services/reddit";
import {
  getEnabledRules,
  getKnownPostIds,
  getMatches,
  getSettings,
  saveCheckStatus,
  saveMatches
} from "./services/storage";
import type { MatchResult, RedditPost, SubredditCheckError } from "./types";

const ALARM_NAME = "reddit-radar-check";
const DEFAULT_INTERVAL_MINUTES = 15;

async function ensureAlarm(): Promise<void> {
  const settings = await getSettings();
  const periodInMinutes =
    settings.checkIntervalMinutes || DEFAULT_INTERVAL_MINUTES;

  await chrome.alarms.create(ALARM_NAME, {
    delayInMinutes: 1,
    periodInMinutes
  });
}

async function checkReddit(): Promise<void> {
  await saveCheckStatus({
    isChecking: true,
    lastStartedAt: Date.now(),
    lastError: undefined,
    subredditErrors: []
  });

  const rules = await getEnabledRules();
  if (rules.length === 0) {
    await saveCheckStatus({
      isChecking: false,
      lastFinishedAt: Date.now(),
      lastMatchCount: 0
    });
    return;
  }

  const knownPostIds = await getKnownPostIds();
  const pendingMatches: MatchResult[] = [];
  const subredditErrors: SubredditCheckError[] = [];

  for (const rule of rules) {
    for (const subreddit of rule.subreddits) {
      let posts: RedditPost[] = [];

      try {
        posts = await fetchLatestPosts(subreddit);
      } catch (error) {
        const message =
          error instanceof Error ? error.message : `Could not fetch r/${subreddit}`;
        console.warn(`Reddit Radar skipped r/${subreddit}`, error);
        subredditErrors.push({
          subreddit,
          message,
          checkedAt: Date.now()
        });
        continue;
      }

      for (const post of posts) {
        if (knownPostIds.has(post.id)) {
          continue;
        }

        if (!postMatchesKeyword(post, rule.keyword)) {
          continue;
        }

        const match = createMatch(rule, post);
        knownPostIds.add(post.id);
        pendingMatches.push(match);
      }
    }
  }

  await saveMatches(pendingMatches);

  for (const match of pendingMatches) {
    await notifyMatch(match);
  }

  await saveCheckStatus({
    isChecking: false,
    lastFinishedAt: Date.now(),
    lastMatchCount: pendingMatches.length,
    lastError: undefined,
    subredditErrors
  });
}

chrome.runtime.onInstalled.addListener(() => {
  void ensureAlarm();
});

chrome.runtime.onStartup.addListener(() => {
  void ensureAlarm();
});

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === ALARM_NAME) {
    void checkReddit();
  }
});

chrome.notifications.onClicked.addListener((notificationId) => {
  const matchId = extractMatchIdFromNotification(notificationId);
  if (!matchId) {
    return;
  }

  void (async () => {
    const matches = await getMatches();
    const match = matches.find((item) => item.id === matchId);
    if (match) {
      await chrome.tabs.create({ url: match.permalink });
    }
    await chrome.notifications.clear(notificationId);
  })();
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type !== "RUN_REDDIT_RADAR_CHECK") {
    return false;
  }

  void checkReddit()
    .then(() => sendResponse({ ok: true }))
    .catch((error: unknown) => {
      console.error("Reddit Radar manual check failed", error);
      void saveCheckStatus({
        isChecking: false,
        lastFinishedAt: Date.now(),
        lastError:
          error instanceof Error ? error.message : "Manual check failed."
      });
      sendResponse({ ok: false });
    });

  return true;
});
