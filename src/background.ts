import { createMatch, postMatchesKeyword } from "./services/matcher";
import { notifyMatch, extractMatchIdFromNotification } from "./services/notification";
import { fetchLatestPosts } from "./services/reddit";
import {
  getEnabledRules,
  getKnownPostIds,
  getMatches,
  getSettings,
  saveMatches
} from "./services/storage";
import type { MatchResult } from "./types";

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
  const rules = await getEnabledRules();
  if (rules.length === 0) {
    return;
  }

  const knownPostIds = await getKnownPostIds();
  const pendingMatches: MatchResult[] = [];

  for (const rule of rules) {
    for (const subreddit of rule.subreddits) {
      const posts = await fetchLatestPosts(subreddit);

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
      sendResponse({ ok: false });
    });

  return true;
});
