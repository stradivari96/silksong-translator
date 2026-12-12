import { useState, useId } from "react";
import { FlagSpan } from "./Flags";
import { normalize } from "../utils";
import HistoryModal from "./HistoryModal";

const getHighlightedText = (text, highlight) => {
  if (!highlight) return text;

  // 1. Build normalized text and mapping
  let normText = "";
  const mapping = []; // index in normText -> index in text

  let i = 0;
  while (i < text.length) {
    const codePoint = text.codePointAt(i);
    const char = String.fromCodePoint(codePoint);
    const charLen = char.length; // 1 or 2

    const normChar = normalize(char);

    for (let k = 0; k < normChar.length; k++) {
      mapping.push(i);
    }

    normText += normChar;
    i += charLen;
  }
  mapping.push(text.length); // End sentinel

  const normHighlight = normalize(highlight);
  if (!normHighlight) return text;

  const parts = [];
  let currentIndex = 0;
  let matchIndex = normText.indexOf(normHighlight);

  while (matchIndex !== -1) {
    // text before match
    if (matchIndex > currentIndex) {
      const start = mapping[currentIndex];
      const end = mapping[matchIndex];
      if (end > start) {
        parts.push(text.slice(start, end));
      }
    }

    // matched text
    const matchStart = mapping[matchIndex];
    const matchEndNorm = matchIndex + normHighlight.length;
    const matchEnd =
      mapping[matchEndNorm] !== undefined ? mapping[matchEndNorm] : text.length;

    if (matchEnd > matchStart) {
      parts.push(
        <span key={matchStart} className="bg-yellow-200 text-black dark:bg-yellow-700 dark:text-white">
          {text.slice(matchStart, matchEnd)}
        </span>,
      );
    }

    currentIndex = matchIndex + normHighlight.length;
    matchIndex = normText.indexOf(normHighlight, currentIndex);
  }

  // remaining text
  if (currentIndex < normText.length) {
    const start = mapping[currentIndex];
    const end = mapping[normText.length];
    if (end > start) {
      parts.push(text.slice(start, end));
    }
  }

  return parts.length > 0 ? parts : text;
};

const ClockIcon = () => (
  <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
    <circle cx="8" cy="8" r="6.2" />
    <path d="M8 4.6V8l2.4 1.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const VersionBadge = ({ latest, count, canOpen, onClick }) => {
  const label = latest.version;
  const isNew = latest.type === "added";
  // Same badge everywhere; colour says what happened: green = new in latest
  // patch, amber = changed in latest patch, gray = changed in an older patch.
  const cls = !latest.isLatest
    ? "bg-gray-200 text-gray-600 dark:bg-gray-700 dark:text-gray-300"
    : isNew
      ? "bg-green-600 text-white dark:bg-green-700"
      : "bg-amber-500 text-black dark:bg-amber-600 dark:text-white";
  const title = `${isNew ? "Added" : "Last changed"} in ${latest.version} (${latest.date})${
    count > 1 ? ` · ${count} changes` : ""
  }`;

  const base = `ml-auto max-w-full min-w-0 inline-flex items-center gap-1 text-[11px] font-semibold leading-none px-1.5 py-1 rounded ${cls}`;
  const content = (
    <>
      <span className="shrink-0"><ClockIcon /></span>
      <span className="truncate">{label}</span>
    </>
  );

  if (!canOpen) {
    return (
      <span className={base} title={title}>
        {content}
      </span>
    );
  }
  return (
    <button
      type="button"
      className={`${base} cursor-pointer hover:brightness-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500`}
      title={`${title} — see what changed`}
      onClick={onClick}
    >
      {content}
    </button>
  );
};

const ResultCard = ({ lang, text, index, searchQuery, history, textKey }) => {
  const [showAlert, setShowAlert] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const uniqueId = useId();

  // Preserve the legacy ID for the first item if strictly needed by external CSS/JS,
  // otherwise fallback to a unique ID.
  const divId = index === 0 ? "fkrc-checkbox" : uniqueId;

  const latest = history?.[history.length - 1];
  const canOpen = Boolean(history?.some((h) => h.old != null));
  const showBadge = latest && (latest.isLatest || canOpen);

  const handleCopy = () => {
    navigator.clipboard.writeText(text).then(() => {
      setShowAlert(true);
      setTimeout(() => setShowAlert(false), 1000);
    });
  };

  return (
    <div className="flex-grow sm:w-1/2 md:w-1/3 lg:w-1/4 px-2 py-2">
      <div className="bg-gray-100 dark:bg-gray-800 rounded px-2 py-2 shadow h-full">
        <div className="flex flex-row flex-wrap items-center gap-1">
          <div
            role="button"
            tabIndex={0}
            id={divId}
            className="focus:outline-none hover:bg-gray-400 hover:text-black text-gray-100 dark:text-gray-400 dark:hover:bg-gray-600 dark:hover:text-white cursor-pointer px-2 rounded flex flex-row flex-grow"
            onClick={handleCopy}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                handleCopy();
              }
            }}
          >
            <FlagSpan value={lang} />
            <p className="px-1 whitespace-pre">
              {showAlert ? "Copied!   " : "Copy text"}
            </p>
          </div>
          {showBadge && (
            <VersionBadge
              latest={latest}
              count={history.length}
              canOpen={canOpen}
              onClick={() => setHistoryOpen(true)}
            />
          )}
        </div>
        <p className="px-2 py-2 break-words" style={{ whiteSpace: "pre-line" }}>
          {getHighlightedText(text, searchQuery)}
        </p>
      </div>
      {canOpen && (
        <HistoryModal
          open={historyOpen}
          onClose={() => setHistoryOpen(false)}
          lang={lang}
          textKey={textKey}
          history={history}
        />
      )}
    </div>
  );
};

export default ResultCard;
