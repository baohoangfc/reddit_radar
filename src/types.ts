export type MonitorRule = {
  id: string;
  keyword: string;
  subreddits: string[];
  enabled: boolean;
  createdAt: number;
};

export type RedditPost = {
  id: string;
  title: string;
  selftext: string;
  subreddit: string;
  permalink: string;
  url: string;
  createdUtc: number;
};

export type MatchResult = {
  id: string;
  ruleId: string;
  keyword: string;
  subreddit: string;
  postId: string;
  title: string;
  permalink: string;
  createdUtc: number;
  matchedAt: number;
};

export type ExtensionSettings = {
  checkIntervalMinutes: number;
};

export type SubredditCheckError = {
  subreddit: string;
  message: string;
  checkedAt: number;
};

export type CheckStatus = {
  isChecking: boolean;
  lastStartedAt?: number;
  lastFinishedAt?: number;
  lastMatchCount: number;
  lastError?: string;
  subredditErrors: SubredditCheckError[];
};
