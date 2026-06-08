import "./popup.css";
import type { MatchResult, MonitorRule } from "../types";
import {
  addRule,
  deleteRule,
  getMatches,
  getRules,
  parseSubreddits
} from "../services/storage";

const ruleForm = document.querySelector<HTMLFormElement>("#rule-form");
const keywordInput = document.querySelector<HTMLInputElement>("#keyword");
const subredditsInput = document.querySelector<HTMLInputElement>("#subreddits");
const formStatus = document.querySelector<HTMLParagraphElement>("#form-status");
const rulesList = document.querySelector<HTMLDivElement>("#rules-list");
const matchesList = document.querySelector<HTMLDivElement>("#matches-list");
const checkNowButton = document.querySelector<HTMLButtonElement>("#check-now");

function formatRelativeTime(timestamp: number): string {
  const diffSeconds = Math.max(1, Math.floor((Date.now() - timestamp) / 1000));
  const units: Array<[Intl.RelativeTimeFormatUnit, number]> = [
    ["day", 86400],
    ["hour", 3600],
    ["minute", 60]
  ];

  for (const [unit, seconds] of units) {
    if (diffSeconds >= seconds) {
      const value = -Math.floor(diffSeconds / seconds);
      return new Intl.RelativeTimeFormat(undefined, { numeric: "auto" }).format(
        value,
        unit
      );
    }
  }

  return "just now";
}

function setStatus(message: string): void {
  if (formStatus) {
    formStatus.textContent = message;
  }
}

function renderRules(rules: MonitorRule[]): void {
  if (!rulesList) {
    return;
  }

  rulesList.replaceChildren();

  if (rules.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty";
    empty.textContent = "No monitor rules yet.";
    rulesList.append(empty);
    return;
  }

  for (const rule of rules) {
    const card = document.createElement("article");
    card.className = "rule-card";

    const topline = document.createElement("div");
    topline.className = "rule-topline";

    const keyword = document.createElement("p");
    keyword.className = "keyword";
    keyword.textContent = rule.keyword;

    const badge = document.createElement("span");
    badge.className = `badge${rule.enabled ? "" : " off"}`;
    badge.textContent = rule.enabled ? "Enabled" : "Off";

    topline.append(keyword, badge);

    const meta = document.createElement("p");
    meta.className = "meta";
    meta.textContent = rule.subreddits.map((item) => `r/${item}`).join(", ");

    const remove = document.createElement("button");
    remove.className = "danger";
    remove.type = "button";
    remove.textContent = "Delete";
    remove.addEventListener("click", async () => {
      await deleteRule(rule.id);
      await refresh();
    });

    card.append(topline, meta, remove);
    rulesList.append(card);
  }
}

function renderMatches(matches: MatchResult[]): void {
  if (!matchesList) {
    return;
  }

  matchesList.replaceChildren();

  if (matches.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty";
    empty.textContent = "No matches found yet.";
    matchesList.append(empty);
    return;
  }

  for (const match of matches.slice(0, 20)) {
    const card = document.createElement("a");
    card.className = "match-card";
    card.href = match.permalink;
    card.target = "_blank";
    card.rel = "noreferrer";

    const title = document.createElement("p");
    title.className = "match-title";
    title.textContent = match.title;

    const meta = document.createElement("p");
    meta.className = "meta";
    meta.textContent = `r/${match.subreddit} · "${match.keyword}" · ${formatRelativeTime(
      match.matchedAt
    )}`;

    card.append(title, meta);
    card.addEventListener("click", (event) => {
      event.preventDefault();
      void chrome.tabs.create({ url: match.permalink });
    });

    matchesList.append(card);
  }
}

async function refresh(): Promise<void> {
  const [rules, matches] = await Promise.all([getRules(), getMatches()]);
  renderRules(rules);
  renderMatches(matches);
}

ruleForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  setStatus("");

  try {
    const keyword = keywordInput?.value ?? "";
    const subreddits = parseSubreddits(subredditsInput?.value ?? "");
    await addRule({ keyword, subreddits, enabled: true });
    ruleForm.reset();
    setStatus("Rule added.");
    await refresh();
  } catch (error) {
    setStatus(error instanceof Error ? error.message : "Could not add rule.");
  }
});

checkNowButton?.addEventListener("click", async () => {
  checkNowButton.disabled = true;
  checkNowButton.textContent = "Checking";

  try {
    await chrome.runtime.sendMessage({ type: "RUN_REDDIT_RADAR_CHECK" });
    await refresh();
  } finally {
    checkNowButton.disabled = false;
    checkNowButton.textContent = "Check";
  }
});

void refresh();
