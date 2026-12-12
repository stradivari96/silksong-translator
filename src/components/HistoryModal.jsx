import { useEffect, useMemo, useRef, useState } from "react";
import { FlagSpan } from "./Flags";
import { diffText } from "../textDiff";

const TYPE_STYLE = {
  added: { label: "Added", cls: "bg-green-100 text-green-800 dark:bg-green-900/60 dark:text-green-200" },
  modified: { label: "Changed", cls: "bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-200" },
  removed: { label: "Removed", cls: "bg-red-100 text-red-800 dark:bg-red-900/60 dark:text-red-200" },
};

const DiffColumn = ({ title, subtitle, parts, side, emptyText }) => {
  const isOld = side === "old";
  const visible = parts?.filter((p) => p.type === "same" || p.type === (isOld ? "removed" : "added"));
  const mark = isOld
    ? "bg-red-200 text-red-950 dark:bg-red-800/70 dark:text-red-50"
    : "bg-green-200 text-green-950 dark:bg-green-800/70 dark:text-green-50";

  return (
    <section
      className={`flex flex-col rounded-lg border min-w-0 ${
        isOld
          ? "border-red-200 bg-red-50/60 dark:border-red-900/60 dark:bg-red-950/20"
          : "border-green-200 bg-green-50/60 dark:border-green-900/60 dark:bg-green-950/20"
      }`}
    >
      <header
        className={`flex items-baseline justify-between gap-2 px-3 py-2 border-b text-sm ${
          isOld ? "border-red-200 dark:border-red-900/60" : "border-green-200 dark:border-green-900/60"
        }`}
      >
        <span className={`font-semibold ${isOld ? "text-red-700 dark:text-red-300" : "text-green-700 dark:text-green-300"}`}>
          {title}
        </span>
        {subtitle && <span className="text-xs text-gray-500 dark:text-gray-400">{subtitle}</span>}
      </header>
      <div className="px-3 py-3 leading-relaxed break-words text-gray-800 dark:text-gray-100" style={{ whiteSpace: "pre-line" }}>
        {visible ? (
          visible.map((p, i) =>
            p.type === "same" ? (
              <span key={i}>{p.text}</span>
            ) : (
              <mark key={i} className={`rounded px-0.5 ${mark}`}>
                {p.text}
              </mark>
            ),
          )
        ) : (
          <span className="italic text-gray-400 dark:text-gray-500">{emptyText}</span>
        )}
      </div>
    </section>
  );
};

const HistoryModal = ({ open, onClose, lang, textKey, history }) => {
  const dialogRef = useRef(null);
  const [step, setStep] = useState(history.length - 1);

  // Sync the native <dialog> with `open`
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      setStep(history.length - 1);
      dialog.showModal();
      document.body.style.overflow = "hidden";
    } else if (!open && dialog.open) {
      dialog.close();
    }
    return () => {
      if (open) document.body.style.overflow = "";
    };
  }, [open, history.length]);

  const entry = history[step];
  const parts = useMemo(() => {
    if (entry.old == null || entry.new == null) return null;
    return diffText(entry.old, entry.new, lang);
  }, [entry, lang]);

  const oldParts = entry.old == null ? null : parts ?? [{ type: "removed", text: entry.old }];
  const newParts = entry.new == null ? null : parts ?? [{ type: "added", text: entry.new }];
  const newestFirst = history.map((h, i) => [h, i]).reverse();

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onClick={(e) => e.target === dialogRef.current && onClose()}
      className="m-auto w-[min(56rem,calc(100vw-2rem))] max-h-[calc(100vh-2rem)] p-0 rounded-xl shadow-2xl bg-white text-gray-900 dark:bg-gray-900 dark:text-gray-100 backdrop:bg-black/60 backdrop:backdrop-blur-sm"
      aria-labelledby={`${textKey}-${lang}-title`}
    >
      {open && (
        <div className="flex flex-col max-h-[calc(100vh-2rem)]">
          <div className="flex items-start gap-3 px-5 py-4 border-b border-gray-200 dark:border-gray-700">
            <div className="min-w-0">
              <h2 id={`${textKey}-${lang}-title`} className="text-lg font-bold flex items-center gap-2">
                <FlagSpan value={lang} />
                Text history
              </h2>
              <p className="font-mono text-xs text-gray-500 dark:text-gray-400 break-all">
                {textKey} · {lang}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="ml-auto shrink-0 w-8 h-8 rounded-full text-xl leading-none text-gray-500 hover:bg-gray-200 hover:text-gray-900 dark:hover:bg-gray-700 dark:hover:text-white"
              aria-label="Close"
            >
              ×
            </button>
          </div>

          {history.length > 1 && (
            <div className="px-5 pt-4">
              <p className="text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400 mb-2">
                {history.length} versions
              </p>
              <div className="flex flex-wrap gap-2" role="tablist">
                {newestFirst.map(([h, i]) => {
                  const active = i === step;
                  return (
                    <button
                      key={i}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setStep(i)}
                      className={`flex items-center gap-2 text-sm px-3 py-1.5 rounded-full border transition-colors ${
                        active
                          ? "border-blue-600 bg-blue-600 text-white dark:border-blue-500 dark:bg-blue-500"
                          : "border-gray-300 hover:bg-gray-100 dark:border-gray-600 dark:hover:bg-gray-800"
                      }`}
                    >
                      <span className="font-semibold">{h.version}</span>
                      <span className={`text-[11px] px-1.5 rounded ${active ? "bg-white/20" : TYPE_STYLE[h.type].cls}`}>
                        {TYPE_STYLE[h.type].label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="px-5 py-4 overflow-y-auto">
            <p className="text-sm text-gray-600 dark:text-gray-300 mb-3">
              <span className={`text-xs font-semibold px-2 py-0.5 rounded mr-2 ${TYPE_STYLE[entry.type].cls}`}>
                {TYPE_STYLE[entry.type].label}
              </span>
              in <strong>{entry.version}</strong>
              <span className="text-gray-400"> · {entry.date}</span>
            </p>
            <div className="grid gap-3 md:grid-cols-2">
              <DiffColumn
                side="old"
                title="Before"
                subtitle={entry.prevVersion}
                parts={oldParts}
                emptyText="This text didn't exist yet."
              />
              <DiffColumn
                side="new"
                title="After"
                subtitle={entry.version}
                parts={newParts}
                emptyText="This text was removed."
              />
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
};

export default HistoryModal;
