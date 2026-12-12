import { useEffect, useState } from "react";

// Lazily load changelog.json (shares the chunk with the Changelog page) and
// index it as key -> lang -> [changes, oldest first].
let historyPromise = null;
let historyIndex = null;

const versionLabel = (entry) => {
  const match = entry.message.match(/\d+\.\d+\.\d+/);
  return match ? match[0] : entry.date;
};

const buildIndex = (changelog) => {
  const index = new Map();
  const latestCommit = changelog[0]?.commit;
  // changelog is newest first; iterate backwards so lists end up oldest first
  for (let i = changelog.length - 1; i >= 0; i--) {
    const entry = changelog[i];
    const version = versionLabel(entry);
    const prevVersion = changelog[i + 1] ? versionLabel(changelog[i + 1]) : null;
    const isLatest = entry.commit === latestCommit;
    for (const change of entry.changes) {
      let byLang = index.get(change.key);
      if (!byLang) index.set(change.key, (byLang = {}));
      (byLang[change.lang] ??= []).push({
        type: change.type,
        old: change.old ?? null,
        new: change.new ?? null,
        version,
        prevVersion,
        date: entry.date,
        isLatest,
      });
    }
  }
  return index;
};

export const loadHistory = () => {
  historyPromise ??= import("./changelog.json").then((mod) => {
    historyIndex = buildIndex(mod.default);
    return historyIndex;
  });
  return historyPromise;
};

/** Returns the history index once loaded (null until then). */
export const useHistoryIndex = (enabled = true) => {
  const [index, setIndex] = useState(historyIndex);

  useEffect(() => {
    if (!enabled || index) return;
    let cancelled = false;
    loadHistory()
      .then((idx) => !cancelled && setIndex(idx))
      .catch((err) => console.error("Failed to load changelog", err));
    return () => {
      cancelled = true;
    };
  }, [enabled, index]);

  return index;
};
