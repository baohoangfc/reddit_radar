import type {
  CheckStatus,
  ExtensionSettings,
  MatchResult,
  MonitorRule
} from "../types";

const RULES_KEY = "monitorRules";
const MATCHES_KEY = "matches";
const SETTINGS_KEY = "settings";
const CHECK_STATUS_KEY = "checkStatus";
const MAX_MATCHES = 200;

const defaultSettings: ExtensionSettings = {
  checkIntervalMinutes: 15
};

const defaultCheckStatus: CheckStatus = {
  isChecking: false,
  lastMatchCount: 0,
  subredditErrors: []
};

type StorageShape = {
  [RULES_KEY]: MonitorRule[];
  [MATCHES_KEY]: MatchResult[];
  [SETTINGS_KEY]: ExtensionSettings;
  [CHECK_STATUS_KEY]: CheckStatus;
};

function readLocal<T extends keyof StorageShape>(
  key: T
): Promise<Pick<StorageShape, T>> {
  return chrome.storage.local.get(key) as Promise<Pick<StorageShape, T>>;
}

function writeLocal(items: Partial<StorageShape>): Promise<void> {
  return chrome.storage.local.set(items);
}

export function normalizeSubredditName(value: string): string {
  return value
    .trim()
    .replace(/^\/?r\//i, "")
    .replace(/^\/+/, "")
    .replace(/\s+/g, "")
    .replace(/[^A-Za-z0-9_]/g, "");
}

export function parseSubreddits(value: string): string[] {
  const normalized = value
    .split(",")
    .map(normalizeSubredditName)
    .filter(Boolean);

  return [...new Set(normalized)];
}

export async function getSettings(): Promise<ExtensionSettings> {
  const result = await readLocal(SETTINGS_KEY);
  return { ...defaultSettings, ...result[SETTINGS_KEY] };
}

export async function saveSettings(
  settings: Partial<ExtensionSettings>
): Promise<ExtensionSettings> {
  const nextSettings = { ...(await getSettings()), ...settings };
  await writeLocal({ [SETTINGS_KEY]: nextSettings });
  return nextSettings;
}

export async function getCheckStatus(): Promise<CheckStatus> {
  const result = await readLocal(CHECK_STATUS_KEY);
  return { ...defaultCheckStatus, ...result[CHECK_STATUS_KEY] };
}

export async function saveCheckStatus(
  status: Partial<CheckStatus>
): Promise<CheckStatus> {
  const nextStatus = { ...(await getCheckStatus()), ...status };
  await writeLocal({ [CHECK_STATUS_KEY]: nextStatus });
  return nextStatus;
}

export async function getRules(): Promise<MonitorRule[]> {
  const result = await readLocal(RULES_KEY);
  return result[RULES_KEY] ?? [];
}

export async function getEnabledRules(): Promise<MonitorRule[]> {
  const rules = await getRules();
  return rules.filter((rule) => rule.enabled);
}

export async function addRule(input: {
  keyword: string;
  subreddits: string[];
  enabled?: boolean;
}): Promise<MonitorRule> {
  const keyword = input.keyword.trim();
  const subreddits = [...new Set(input.subreddits.map(normalizeSubredditName))]
    .filter(Boolean)
    .sort((a, b) => a.localeCompare(b));

  if (!keyword) {
    throw new Error("Keyword is required.");
  }

  if (subreddits.length === 0) {
    throw new Error("At least one subreddit is required.");
  }

  const rule: MonitorRule = {
    id: crypto.randomUUID(),
    keyword,
    subreddits,
    enabled: input.enabled ?? true,
    createdAt: Date.now()
  };

  const rules = await getRules();
  await writeLocal({ [RULES_KEY]: [rule, ...rules] });
  return rule;
}

export async function updateRule(
  ruleId: string,
  updates: Partial<Pick<MonitorRule, "enabled" | "keyword" | "subreddits">>
): Promise<void> {
  const rules = await getRules();
  const nextRules = rules.map((rule) =>
    rule.id === ruleId ? { ...rule, ...updates } : rule
  );
  await writeLocal({ [RULES_KEY]: nextRules });
}

export async function deleteRule(ruleId: string): Promise<void> {
  const rules = await getRules();
  await writeLocal({
    [RULES_KEY]: rules.filter((rule) => rule.id !== ruleId)
  });
}

export async function getMatches(): Promise<MatchResult[]> {
  const result = await readLocal(MATCHES_KEY);
  return result[MATCHES_KEY] ?? [];
}

export async function hasMatchedPost(postId: string): Promise<boolean> {
  const matches = await getMatches();
  return matches.some((match) => match.postId === postId);
}

export async function saveMatches(newMatches: MatchResult[]): Promise<void> {
  if (newMatches.length === 0) {
    return;
  }

  const existingMatches = await getMatches();
  const knownPostIds = new Set(existingMatches.map((match) => match.postId));
  const uniqueNewMatches = newMatches.filter((match) => {
    if (knownPostIds.has(match.postId)) {
      return false;
    }
    knownPostIds.add(match.postId);
    return true;
  });

  if (uniqueNewMatches.length === 0) {
    return;
  }

  const nextMatches = [...uniqueNewMatches, ...existingMatches]
    .sort((a, b) => b.matchedAt - a.matchedAt)
    .slice(0, MAX_MATCHES);

  await writeLocal({ [MATCHES_KEY]: nextMatches });
}

export async function getKnownPostIds(): Promise<Set<string>> {
  const matches = await getMatches();
  return new Set(matches.map((match) => match.postId));
}
