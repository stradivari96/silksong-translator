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

Tried twice in December 2026 and dropped: an automatic list ("maybe unused" badge) is too error-prone. Checking one suspicious key by hand does work.

Why the automatic list fails:

- Many keys are never stored whole, so "no reference" doesn't prove a text is unused:
  - Suffix added by the game: `_MAIN`/`_SUPER`/`_SUB` (Titles), `_01` (Song), `_NAME`/`_DESC` (Achievements).
  - Joined pieces: `FG_BOUNCE` + `_INTRO_FIRST`, `GARMOND_AID_MEET_` + variable.
  - Templates: `PINSMITH_UPGRADE_{0}_PRE`.
  - About 2000 of 6374 keys only match by a piece like these, and about 125 don't match at all in the assets or the C# code. Those 125 still include texts that are probably used, like `PINSMITH_UPGRADE_3_PRE`.
- A reference doesn't prove a text is used. Test with the 68 keys that are only in the `Deprecated` sheet, which should all come out as unused: only 20 had no reference, 18 matched by a piece, and 30 are still set on objects, most of them active (e.g. `Lace Boss1`), which ask for them in their old sheet.

How to check a single key:

- Search it in `Hollow Knight Silksong_Data/StreamingAssets/aa/**/*.bundle` with UnityPy (`FALLBACK_UNITY_VERSION` set, the version is in `globalgamemanagers`). The whole game takes about 20 seconds with several processes, skipping the texture, audio, sprite and atlas bundles.
- `read_typetree()` gives the component's field names. Check that the object and its parents are active, and which sheet it asks for.
- Decompile `Managed/Assembly-CSharp.dll` with `ilspycmd` to see what the code does with that field, and follow it to the object that shows the text.

Example: `ARCHITECT_SHOP_TITLE` is never shown. It's the `shopTitle` of the shop in `under_17`, and `ShopOwnerBase` copies it to the shop menu, but the menu's `Shop Title` object is inactive and nothing was found that activates it. This also explains why it still says "13" instead of "12" in IT/KO/PT/RU. The same goes for the titles of every shop with that menu (e.g. `SHOP_TITLE_CITY_MERCHANT`), but not for `THUNTER_ITEMS_TITLE` or `BOATSHOP_TITLE`, whose menu does show the title. Found by reading the assets and code, not checked in game.

To cross-check: https://hollowknight.wiki/w/Cut_Content_(Silksong)/Text (the dialogue is in collapsed sections).
