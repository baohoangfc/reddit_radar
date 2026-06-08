import type { MatchResult } from "../types";

const NOTIFICATION_PREFIX = "reddit-radar-match:";

export function notificationIdForMatch(match: MatchResult): string {
  return `${NOTIFICATION_PREFIX}${match.id}`;
}

export function extractMatchIdFromNotification(
  notificationId: string
): string | null {
  if (!notificationId.startsWith(NOTIFICATION_PREFIX)) {
    return null;
  }

  return notificationId.slice(NOTIFICATION_PREFIX.length);
}

export async function notifyMatch(match: MatchResult): Promise<void> {
  await chrome.notifications.create(notificationIdForMatch(match), {
    type: "basic",
    iconUrl: "icons/icon-128.png",
    title: `Reddit Radar: r/${match.subreddit}`,
    message: `"${match.keyword}" matched: ${match.title}`,
    priority: 1
  });
}
