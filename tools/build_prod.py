#!/usr/bin/env python3
"""
L'Ombre — Build production (JS obfusqué / minifié)

Les sources JavaScript lisibles vivent dans src/js/. Ce script les obfusque
avec javascript-obfuscator et écrit les fichiers de production dans assets/js/.

Prérequis (outils de build uniquement, pas besoin sur l'hébergement) :
    - Node.js
    - javascript-obfuscator  (npm install javascript-obfuscator)

Chemins surchargeables par variables d'environnement :
    NODE_BIN=/chemin/vers/node
    OBFUSCATOR_CLI=/chemin/vers/node_modules/javascript-obfuscator/bin/javascript-obfuscator

Utilisation :
    python3 tools/build_prod.py
    python3 tools/build_demo.py   # à relancer ensuite pour régénérer demo.html
"""

from __future__ import annotations

import os
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "src" / "js"
OUT = ROOT / "assets" / "js"
CONFIG = ROOT / "tools" / "obfuscator.config.json"

FILES = [
    "protect.js",
    "config.js",
    "icons.js",
    "i18n.js",
    "store.js",
    "app.js",
    "admin.js",
]


def find_node() -> str:
    candidates = [
        os.environ.get("NODE_BIN"),
        shutil.which("node"),
        "/tmp/opencode/node/bin/node",
        "/usr/local/bin/node",
        "/usr/bin/node",
    ]
    for candidate in candidates:
        if candidate and Path(candidate).is_file():
            return str(candidate)
    sys.exit("[build_prod] Node.js introuvable. Installe Node.js ou définis NODE_BIN.")


def find_obfuscator() -> str:
    candidates = [
        os.environ.get("OBFUSCATOR_CLI"),
        "/tmp/opencode/obftools/node_modules/javascript-obfuscator/bin/javascript-obfuscator",
        str(ROOT / "tools" / "node_modules" / "javascript-obfuscator" / "bin" / "javascript-obfuscator"),
    ]
    for candidate in candidates:
        if candidate and Path(candidate).is_file():
            return str(candidate)
    sys.exit(
        "[build_prod] javascript-obfuscator introuvable. "
        "Installe-le (npm install javascript-obfuscator) ou définis OBFUSCATOR_CLI."
    )


def main() -> None:
    node = find_node()
    cli = find_obfuscator()
    if not CONFIG.is_file():
        sys.exit(f"[build_prod] Configuration introuvable : {CONFIG}")

    OUT.mkdir(parents=True, exist_ok=True)
    for name in FILES:
        src = SRC / name
        if not src.is_file():
            sys.exit(f"[build_prod] Source introuvable : {src}")
        dst = OUT / name
        cmd = [node, cli, str(src), "--output", str(dst), "--config", str(CONFIG)]
        result = subprocess.run(cmd, capture_output=True, text=True)
        if result.returncode != 0 or not dst.is_file():
            sys.stderr.write(result.stdout + result.stderr)
            sys.exit(f"[build_prod] Échec de l'obfuscation de {name}")
        print(f"[build_prod] {name}: {src.stat().st_size} -> {dst.stat().st_size} octets")

    print(f"[build_prod] OK — {len(FILES)} fichiers obfusqués dans {OUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
