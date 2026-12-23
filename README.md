# silksong-translator

Search text assets based on its name.

## Website development

```
npm start
```


## Exporting assets

Ask your coding agent to follow `.agents/skills/update-assets/SKILL.md`, which does the whole update. By hand:

```
python -m venv venv
venv/Scripts/python.exe -m pip install -r requirements.txt
```

Read the text from the installed game and generate the JSON. Pass the game folder to the first script if it isn't in the default Steam location.
```
venv/Scripts/python.exe extract_textassets.py
venv/Scripts/python.exe generate_json.py
```

Commit `src/all_text.json`, then generate the changelog (it reads the git history).
```
venv/Scripts/python.exe generate_changelog.py
```

Check build info at https://steamdb.info/app/1030300/patchnotes/

## Notes: finding unused text

Tried in December 2026 and dropped (script + "maybe unused" badge). Hints in case it's picked up again:

- Text keys are stored in plain text in `Hollow Knight Silksong_Data/StreamingAssets/aa/**/*.bundle`. Scanning the raw bytes for strings with a 4-byte length prefix takes under a minute. Trust the length, because the next byte can look like part of the key.
- Use UnityPy with `FALLBACK_UNITY_VERSION` set (the version is in `globalgamemanagers`). Skip `.resS` and `.resource`.
- Many keys are never stored whole:
  - Suffix added by the game: `_MAIN`/`_SUPER`/`_SUB` (Titles), `_01` (Song), `_NAME`/`_DESC` (Achievements).
  - Joined pieces: `FG_BOUNCE` + `_INTRO_FIRST`, `GARMOND_AID_MEET_` + variable.
  - Templates: `PINSMITH_UPGRADE_{0}_PRE`.
- Result: about 135 of 6371 keys without any reference, e.g. `GROVE_DUNGEON_*`, `QUEST_SHININGCOGS_*`, `THREAD_MEMORY_CHEF_*`.
- No reference doesn't prove it's unused: the C# code wasn't checked, and it probably requests `AutoSaveNames`, `CTRL_*`, `KEYBOARD_*`, `PS4_*`, etc.
- A reference doesn't prove it's used: cut content is often still in the assets (`INV_NAME_SHININGCOG`, most of `Deprecated`). `ARCHITECT_SHOP_TITLE` is set on an active shop, but still says "13" instead of "12" in IT/KO/PT/RU.
- To cross-check: https://hollowknight.wiki/w/Cut_Content_(Silksong)/Text (the dialogue is in collapsed sections).
