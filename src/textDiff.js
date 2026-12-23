// Word-level diff (character/word segments for CJK) between two strings.
// Returns [{ type: "same" | "added" | "removed", text }].

const LOCALES = { ZH: "zh-CN", ZH_TW: "zh-TW", JA: "ja", KO: "ko" };
const MAX_CELLS = 4_000_000; // guard against huge LCS tables

const tokenize = (text, lang) => {
  if (typeof Intl !== "undefined" && Intl.Segmenter) {
    const seg = new Intl.Segmenter(LOCALES[lang] || lang.toLowerCase(), {
      granularity: "word",
    });
    return Array.from(seg.segment(text), (s) => s.segment);
  }
  return text.split(/(\s+|[^\p{L}\p{N}]+)/u).filter(Boolean);
};

const merge = (parts) => {
  const out = [];
  for (const p of parts) {
    const last = out[out.length - 1];
    if (last && last.type === p.type) last.text += p.text;
    else out.push({ ...p });
  }
  return out;
};

export const diffText = (oldText, newText, lang = "EN") => {
  if (oldText == null) return [{ type: "added", text: newText ?? "" }];
  if (newText == null) return [{ type: "removed", text: oldText }];

  const a = tokenize(oldText, lang);
  const b = tokenize(newText, lang);

  // Trim common prefix/suffix to keep the table small
  let start = 0;
  while (start < a.length && start < b.length && a[start] === b[start]) start++;
  let endA = a.length, endB = b.length;
  while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) {
    endA--;
    endB--;
  }

  const head = a.slice(0, start).join("");
  const tail = a.slice(endA).join("");
  const midA = a.slice(start, endA);
  const midB = b.slice(start, endB);
  const m = midA.length, n = midB.length;

  const parts = [];
  if (head) parts.push({ type: "same", text: head });

  if (m * n > MAX_CELLS) {
    if (m) parts.push({ type: "removed", text: midA.join("") });
    if (n) parts.push({ type: "added", text: midB.join("") });
  } else {
    // LCS table, (m+1) x (n+1), flattened
    const w = n + 1;
    const dp = new Uint32Array((m + 1) * w);
    for (let i = m - 1; i >= 0; i--)
      for (let j = n - 1; j >= 0; j--)
        dp[i * w + j] =
          midA[i] === midB[j]
            ? dp[(i + 1) * w + j + 1] + 1
            : Math.max(dp[(i + 1) * w + j], dp[i * w + j + 1]);

    let i = 0, j = 0;
    while (i < m || j < n) {
      if (i < m && j < n && midA[i] === midB[j]) {
        parts.push({ type: "same", text: midA[i] });
        i++;
        j++;
      } else if (i < m && (j === n || dp[(i + 1) * w + j] >= dp[i * w + j + 1])) {
        parts.push({ type: "removed", text: midA[i++] });
      } else {
        parts.push({ type: "added", text: midB[j++] });
      }
    }
  }

  if (tail) parts.push({ type: "same", text: tail });
  return merge(parts);
};

// Below this share of unchanged text a passage counts as rewritten, and
// word highlights would only be noise.
const MIN_SIMILARITY = 0.4;

const visibleLength = (text) => text.replace(/[\s\p{P}]/gu, "").length;

// One side of a word diff as rows, one per line.
const toRows = (parts, type) => {
  const rows = [{ type, parts: [] }];
  for (const p of parts) {
    if (p.type !== "same" && p.type !== type) continue;
    p.text.split("\n").forEach((text, i) => {
      if (i > 0) rows.push({ type, parts: [] });
      if (text) rows[rows.length - 1].parts.push({ type: p.type, text });
    });
  }
  return rows;
};

const plainRows = (lines, type) =>
  lines.map((text) => ({ type, parts: [{ type: "same", text }] }));

const diffPassage = (removed, added, lang) => {
  if (removed.length && added.length) {
    const oldText = removed.join("\n");
    const newText = added.join("\n");
    const parts = diffText(oldText, newText, lang);
    const same = parts.reduce((n, p) => (p.type === "same" ? n + visibleLength(p.text) : n), 0);
    const longest = Math.max(visibleLength(oldText), visibleLength(newText));
    if (same >= longest * MIN_SIMILARITY)
      return [...toRows(parts, "removed"), ...toRows(parts, "added")];
  }
  return [...plainRows(removed, "removed"), ...plainRows(added, "added")];
};

// Line-level diff with the changed words marked inside each changed line.
// Returns [{ type: "same" | "added" | "removed", parts }], where parts of type
// "added" / "removed" are the words to highlight.
export const diffLines = (oldText, newText, lang = "EN") => {
  if (oldText == null) return plainRows((newText ?? "").split("\n"), "added");
  if (newText == null) return plainRows(oldText.split("\n"), "removed");

  const a = oldText.split("\n");
  const b = newText.split("\n");
  const m = a.length, n = b.length;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = m - 1; i >= 0; i--)
    for (let j = n - 1; j >= 0; j--)
      dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);

  const rows = [];
  let removed = [], added = [];
  const flush = () => {
    rows.push(...diffPassage(removed, added, lang));
    removed = [];
    added = [];
  };

  let i = 0, j = 0;
  while (i < m || j < n) {
    if (i < m && j < n && a[i] === b[j]) {
      flush();
      rows.push(...plainRows([a[i]], "same"));
      i++;
      j++;
    } else if (i < m && (j === n || dp[i + 1][j] >= dp[i][j + 1])) {
      removed.push(a[i++]);
    } else {
      added.push(b[j++]);
    }
  }
  flush();
  return rows;
};
