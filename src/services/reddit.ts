import type { RedditPost } from "../types";

type RedditListingChild = {
  data?: {
    id?: string;
    title?: string;
    selftext?: string;
    subreddit?: string;
    permalink?: string;
    url?: string;
    created_utc?: number;
  };
};

type RedditListingResponse = {
  data?: {
    children?: RedditListingChild[];
  };
};

const REDDIT_BASE_URL = "https://www.reddit.com";

export async function fetchLatestPosts(
  subreddit: string,
  limit = 25
): Promise<RedditPost[]> {
  const url = `${REDDIT_BASE_URL}/r/${encodeURIComponent(
    subreddit
  )}/new.json?limit=${limit}`;

  const response = await fetch(url, {
    headers: {
      Accept: "application/json"
    }
  });

  if (!response.ok) {
    throw new Error(`r/${subreddit} returned ${response.status}`);
  }

  const json = (await response.json()) as RedditListingResponse;
  const children = json.data?.children ?? [];

  return children.flatMap((child) => {
    const post = child.data;
    if (!post?.id || !post.title || !post.permalink) {
      return [];
    }

    return [
      {
        id: post.id,
        title: post.title,
        selftext: post.selftext ?? "",
        subreddit: post.subreddit ?? subreddit,
        permalink: `${REDDIT_BASE_URL}${post.permalink}`,
        url: post.url ?? `${REDDIT_BASE_URL}${post.permalink}`,
        createdUtc: post.created_utc ?? 0
      }
    ];
  });
}
