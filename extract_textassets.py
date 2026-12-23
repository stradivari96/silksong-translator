"""Read the text sheets straight from the installed game into DecodedText/.

Usage: python extract_textassets.py [game folder]
"""
import base64
import re
import sys
from pathlib import Path

import UnityPy
from Crypto.Cipher import AES

from generate_json import LANGS, parse_name

KEY = b'UKu52ePUBwetZ9wNX88o54dnfKRu0T1l'
DEFAULT_GAME = r"C:\Program Files (x86)\Steam\steamapps\common\Hollow Knight Silksong"
OUTPUT_DIR = Path(__file__).parent / "DecodedText"


def decrypt(data: bytes) -> bytes:
    decrypted = AES.new(KEY, AES.MODE_ECB).decrypt(base64.b64decode(data.strip()))
    pad_len = decrypted[-1]
    if 1 <= pad_len <= 16:
        decrypted = decrypted[:-pad_len]
    return decrypted


def read_sheets(assets):
    """Return {'EN_Bay.txt': decrypted bytes} for every language sheet."""
    sheets = {}
    for obj in UnityPy.load(str(assets)).objects:
        if obj.type.name != "TextAsset":
            continue
        asset = obj.read()
        if not asset.m_Name.startswith(tuple(f"{lang}_" for lang in LANGS)):
            continue
        script = asset.m_Script.encode("utf-8", "surrogateescape")
        sheets[f"{asset.m_Name}.txt"] = decrypt(script)
    return sheets


def check_sheets(sheets):
    """Abort if a language lacks a sheet that others have: a patch moved it."""
    by_lang = {lang: set() for lang in LANGS}
    for name in sheets:
        lang, sheet = parse_name(Path(name))
        if sheet != "Deprecated":  # ZH_TW has none, and generate_json skips it
            by_lang[lang].add(sheet)
    every = set().union(*by_lang.values())
    missing = {lang: sorted(every - s) for lang, s in by_lang.items() if every - s}
    if missing or not every:
        sys.exit(f"Missing sheets, nothing written: {missing or 'no sheets found'}")
    return len(every)


def game_version(data):
    found = set(re.findall(rb"\d+\.\d+\.\d{5}", (data / "globalgamemanagers").read_bytes()))
    return found.pop().decode() if len(found) == 1 else f"unknown {sorted(found)}"


if __name__ == "__main__":
    game = Path(sys.argv[1] if len(sys.argv) > 1 else DEFAULT_GAME)
    data = game / "Hollow Knight Silksong_Data"
    if not (data / "resources.assets").is_file():
        sys.exit(f"Game not found in {game}, pass its folder as an argument")

    sheets = read_sheets(data / "resources.assets")
    count = check_sheets(sheets)

    OUTPUT_DIR.mkdir(exist_ok=True)
    for old in OUTPUT_DIR.glob("*.txt"):
        old.unlink()
    for name, content in sheets.items():
        (OUTPUT_DIR / name).write_bytes(content)
    print(f"Patch {game_version(data)}: {len(sheets)} files, {count} sheets x {len(LANGS)} languages")
