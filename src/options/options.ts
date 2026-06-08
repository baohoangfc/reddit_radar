import "./options.css";
import type { MonitorRule } from "../types";
import {
  deleteRule,
  getRules,
  getSettings,
  saveSettings,
  updateRule
} from "../services/storage";

const MIN_INTERVAL_MINUTES = 15;

const settingsForm = document.querySelector<HTMLFormElement>("#settings-form");
const intervalInput = document.querySelector<HTMLInputElement>("#interval");
const settingsStatus =
  document.querySelector<HTMLParagraphElement>("#settings-status");
const rulesList = document.querySelector<HTMLDivElement>("#rules-list");

function setStatus(message: string): void {
  if (settingsStatus) {
    settingsStatus.textContent = message;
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
    const row = document.createElement("article");
    row.className = "rule-row";

    const copy = document.createElement("div");
    const keyword = document.createElement("p");
    keyword.className = "rule-keyword";
    keyword.textContent = rule.keyword;

    const meta = document.createElement("p");
    meta.className = "rule-meta";
    meta.textContent = rule.subreddits.map((item) => `r/${item}`).join(", ");
    copy.append(keyword, meta);

    const toggle = document.createElement("label");
    toggle.className = "toggle";
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = rule.enabled;
    checkbox.addEventListener("change", async () => {
      await updateRule(rule.id, { enabled: checkbox.checked });
      await refresh();
    });
    const toggleText = document.createElement("span");
    toggleText.textContent = "Enabled";
    toggle.append(checkbox, toggleText);

    const remove = document.createElement("button");
    remove.className = "danger";
    remove.type = "button";
    remove.textContent = "Delete";
    remove.addEventListener("click", async () => {
      await deleteRule(rule.id);
      await refresh();
    });

    row.append(copy, toggle, remove);
    rulesList.append(row);
  }
}

async function refresh(): Promise<void> {
  const [settings, rules] = await Promise.all([getSettings(), getRules()]);
  if (intervalInput) {
    intervalInput.value = String(settings.checkIntervalMinutes);
  }
  renderRules(rules);
}

settingsForm?.addEventListener("submit", async (event) => {
  event.preventDefault();

  const parsedValue = Number(intervalInput?.value ?? MIN_INTERVAL_MINUTES);
  const checkIntervalMinutes = Math.max(
    MIN_INTERVAL_MINUTES,
    Math.floor(parsedValue)
  );

  await saveSettings({ checkIntervalMinutes });
  await chrome.alarms.create("reddit-radar-check", {
    delayInMinutes: 1,
    periodInMinutes: checkIntervalMinutes
  });
  setStatus("Settings saved.");
  await refresh();
});

void refresh();
