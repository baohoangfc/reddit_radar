import type { MatchResult, MonitorRule, RedditPost } from "../types";

export function postMatchesKeyword(post: RedditPost, keyword: string): boolean {
  const needle = keyword.trim().toLocaleLowerCase();
  if (!needle) {
    return false;
  }

  const haystack = `${post.title}\n${post.selftext}`.toLocaleLowerCase();
  return haystack.includes(needle);
}

export function createMatch(rule: MonitorRule, post: RedditPost): MatchResult {
  return {
    id: crypto.randomUUID(),
    ruleId: rule.id,
    keyword: rule.keyword,
    subreddit: post.subreddit,
    postId: post.id,
    title: post.title,
    permalink: post.permalink,
    createdUtc: post.createdUtc,
    matchedAt: Date.now()
  };
}
