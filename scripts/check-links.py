#!/usr/bin/env python3
"""Verify relative Markdown links in this repo resolve to real files.

Used by .github/workflows/docs-link-check.yml. Exits 1 on any broken link.
"""
import glob
import os
import re
import sys


def main() -> int:
    bad = []
    for path in glob.glob("**/*.md", recursive=True):
        base = os.path.dirname(path)
        with open(path, encoding="utf-8", errors="ignore") as fh:
            text = fh.read()
        for match in re.finditer(r"\]\(([^)#]+\.md)\)", text):
            target = match.group(1)
            if target.startswith(("http://", "https://", "mailto:")):
                continue
            resolved = os.path.normpath(os.path.join(base, target))
            if not os.path.isfile(resolved):
                bad.append((path, target))
    for path, target in bad:
        print(f"BROKEN: {path} -> {target}")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
