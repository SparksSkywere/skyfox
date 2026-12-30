# Bundle CHANGELOG.md into the module rendered by about:changelog.

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "CHANGELOG.md"
OUT = ROOT / "browser" / "base" / "content" / "skyfox-changelog-data.mjs"


def main():
    text = SRC.read_text(encoding="utf-8").replace("\r\n", "\n")
    OUT.write_text(
        "// Generated from CHANGELOG.md by scripts/Build-SkyFoxChangelog.py.\n"
        f"export const CHANGELOG_MD = {json.dumps(text)};\n",
        encoding="utf-8",
        newline="\n",
    )


if __name__ == "__main__":
    main()
