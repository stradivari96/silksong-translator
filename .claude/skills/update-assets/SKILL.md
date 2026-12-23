---
name: update-assets
description: Update the site's text data (src/all_text.json, src/changelog.json, footer version) from the installed copy of Hollow Knight Silksong after a game patch. Use when the user asks to update or re-export the assets or texts, or mentions a new Silksong patch ("actualiza los assets", "ha salido un parche", "update to the new patch").
---

# Update assets

Reads the text directly from the game with UnityPy; AssetStudio is not needed. Run everything from the repo root with the venv's Python.

## 1. Setup

If `venv/` or its packages are missing:

```
python -m venv venv
venv/Scripts/python.exe -m pip install -r requirements.txt
```

`git status` must show no changes in `src/all_text.json`, `src/changelog.json` or `src/components/Layout.jsx`. If it does, ask the user before going on.

## 2. Extract

```
venv/Scripts/python.exe extract_textassets.py
venv/Scripts/python.exe generate_json.py
```

If the game isn't in the default Steam folder, pass its folder as the argument of `extract_textassets.py`.

The first script prints the installed patch, e.g. `Patch 1.1.33502`. Compare it with `Patch ...` in the footer of `src/components/Layout.jsx`. If it isn't newer, Steam may not have updated the game yet: tell the user. Patch list: https://steamdb.info/app/1030300/patchnotes/

## 3. Review the changes

```
venv/Scripts/python.exe -X utf8 -c "import json,collections; from generate_changelog import diff,get_json_at; c=diff(get_json_at('HEAD'),json.load(open('src/all_text.json',encoding='utf-8'))); print(collections.Counter((x['lang'],x['type']) for x in c)); [print(x) for x in c if x['lang']=='EN' or x['type']=='removed']"
```

Many removed keys, or a change in nearly every key, means the extraction is wrong, not that the patch is big. Stop and investigate; don't commit.

## 4. Update and commit

1. Set the new version in the footer of `src/components/Layout.jsx`.
2. If `src/all_text.json` changed, commit it with the footer as `Patch <version>`. This must come first: `generate_changelog.py` reads git history, not the working tree, and shows the commit message on the site.
3. Run `venv/Scripts/python.exe generate_changelog.py` and commit `src/changelog.json` as `Update changelog`. Don't amend or rebase the first commit afterwards, because the changelog stores its hash.

If no text changed, only commit the footer (`Bump version, no changes`) and skip the changelog.

Stage only these files. Run `npm run build` to check the site builds (`npm ci` first if `node_modules/` is missing).

**Don't push without asking**: pushing deploys the site. Finish with a short summary: old and new version, changes per type, and the notable EN changes.

## Problems

- **`Missing sheets`**: a patch moved sheets out of `resources.assets`, probably to a bundle in `Hollow Knight Silksong_Data/StreamingAssets/aa/StandaloneWindows64/`. Find the bundle (the new area's name is a good hint) and make `read_sheets` load it too. The check only notices sheets missing from some languages; a sheet missing from all of them shows up as removed keys in step 3.
- **`Unresolved key conflicts`**: two sheets have different text for one key. Compare the texts in `DecodedText/`, choose the sheet that matches the EN meaning, and add it to `PREFERRED_SHEET` in `generate_json.py` with a comment. Ask the user if it isn't clear.
- **Decrypt or XML errors in every file**: `KEY` in `extract_textassets.py` may have changed.
- **UnityPy can't read the file**: upgrade UnityPy. If it complains about the Unity version, set `UnityPy.config.FALLBACK_UNITY_VERSION` to the version in `globalgamemanagers`.
