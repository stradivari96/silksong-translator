import json
import sys
import xml.etree.ElementTree as ET

from pathlib import Path

LANGS = ["DE", "EN", "ES", "FR", "IT", "JA", "KO", "PT", "RU", "ZH_TW", "ZH"]

# The game identifies text by (sheet, key), but we flatten to key only. When two
# sheets give different text for the same key, the winning sheet must be listed
# here; any unlisted conflict aborts the script so it can't slip through silently.
PREFERRED_SHEET = {
    # Song reuses BAY_* keys; outside EN its text doesn't match the EN meaning.
    frozenset({"Bay", "Song"}): "Bay",
    # SAVE_WARNING: only differs by a space after <br>.
    frozenset({"General", "MainMenu"}): "MainMenu",
    # FR BAY_DEFEAT_BLUEBLOOD_DESC: "le capitaine" vs "Capitaine".
    frozenset({"Achievements", "Bay"}): "Bay",
}

PAGE_TAGS = ["<hpage>", "<page=S>", "<page=M>", "<page=B>", "<page=T>",
             "<page=L>", "<page=C>", "<page>", "<Page>"]


def clean(text):
    text = text.replace("<br>", "\n")
    for tag in PAGE_TAGS:
        text = text.replace(tag, "\n\n")
    return text.strip()


def parse_name(file):
    """Split 'ZH_TW_Credits List.txt' into ('ZH_TW', 'Credits List')."""
    lang = "ZH_TW" if file.name.startswith("ZH_TW_") else file.name[:2]
    return lang, file.stem[len(lang) + 1:]


if __name__ == "__main__":
    # lang -> key -> {sheet: text}
    entries = {l: {} for l in LANGS}
    for file in sorted(Path("./DecodedText").iterdir()):
        lang, sheet = parse_name(file)
        if lang not in LANGS or sheet == "Deprecated":
            print(f"Skipping {file.name}")
            continue
        for i in ET.parse(file).getroot():
            text = clean(i.text or "")
            if text:
                entries[lang].setdefault(i.get("name"), {})[sheet] = text

    result = {l: {} for l in LANGS}
    unresolved = []
    for lang, keys in entries.items():
        for key, by_sheet in keys.items():
            if len(set(by_sheet.values())) == 1:
                result[lang][key] = next(iter(by_sheet.values()))
                continue
            winner = PREFERRED_SHEET.get(frozenset(by_sheet))
            if winner is None:
                unresolved.append(f"  {lang} {key}: {sorted(by_sheet)}")
            else:
                result[lang][key] = by_sheet[winner]

    if unresolved:
        print("Unresolved key conflicts, add them to PREFERRED_SHEET:", file=sys.stderr)
        print("\n".join(unresolved), file=sys.stderr)
        sys.exit(1)

    with open("src/all_text.json", "w", encoding="UTF-8") as f:
        json.dump(result, f, ensure_ascii=False, indent=2)
