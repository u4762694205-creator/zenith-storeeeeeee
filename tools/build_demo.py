#!/usr/bin/env python3
"""
L'Ombre — Générateur de la démo autonome (demo.html)

Ce script embarque le CSS, le JavaScript et les images du site dans un seul
fichier HTML autonome, ouvrable par simple double-clic (aucun serveur, aucun
hébergement).

Utilisation :
    python3 tools/build_demo.py

Le fichier généré (demo.html) fonctionne en mode démo local : les données
sont stockées dans le navigateur (localStorage). Le dossier assets/ reste
la source de vérité : modifie les fichiers sources puis relance ce script.
"""

from __future__ import annotations

import base64
import mimetypes
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
INDEX = ROOT / "index.html"
OUTPUT = ROOT / "demo.html"

STYLESHEETS = [
    "assets/css/style.css",
    "assets/css/admin.css",
]

SCRIPTS = [
    "assets/js/protect.js",
    "assets/js/config.js",
    "assets/js/icons.js",
    "assets/js/i18n.js",
    "assets/js/store.js",
    "assets/js/app.js",
    "assets/js/admin.js",
]


def read(rel: str) -> str:
    path = ROOT / rel
    if not path.is_file():
        sys.exit(f"[build_demo] Fichier introuvable : {rel}")
    return path.read_text(encoding="utf-8")


def image_data_uri(rel: str) -> str:
    path = ROOT / rel
    if not path.is_file():
        sys.exit(f"[build_demo] Image introuvable : {rel}")
    mime = mimetypes.guess_type(path.name)[0] or "application/octet-stream"
    encoded = base64.b64encode(path.read_bytes()).decode("ascii")
    return f"data:{mime};base64,{encoded}"


def build() -> str:
    html = INDEX.read_text(encoding="utf-8")

    # 1) CSS : remplace chaque <link rel="stylesheet" href="assets/..."> par un <style>.
    for rel in STYLESHEETS:
        css = read(rel)
        css = re.sub(r"</style", "<\\/style", css, flags=re.IGNORECASE)
        pattern = re.compile(
            r'[ \t]*<link\s+rel="stylesheet"\s+href="' + re.escape(rel) + r'(?:\?[^"]*)?"\s*/?>\s*\n?',
            re.IGNORECASE,
        )
        replacement = f"<style>\n/* ===== {rel} ===== */\n{css}\n</style>\n"
        html, count = pattern.subn(lambda _m: replacement, html, count=1)
        if count != 1:
            sys.exit(f"[build_demo] Balise <link> introuvable pour {rel}")

    # 2) JS : remplace chaque <script src="assets/js/..."></script> par un <script> inline.
    for rel in SCRIPTS:
        js = read(rel)
        js = re.sub(r"</script", "<\\/script", js, flags=re.IGNORECASE)
        pattern = re.compile(
            r'[ \t]*<script\s+src="' + re.escape(rel) + r'(?:\?[^"]*)?"\s*></script>\s*\n?',
            re.IGNORECASE,
        )
        replacement = f"<script>\n/* ===== {rel} ===== */\n{js}\n</script>\n"
        html, count = pattern.subn(lambda _m: replacement, html, count=1)
        if count != 1:
            sys.exit(f"[build_demo] Balise <script> introuvable pour {rel}")

    # 2 bis) La démo autonome est le SEUL mode local volontaire (hors ligne).
    # Le mot de passe de démonstration n'est injecté que dans demo.html, jamais
    # dans les fichiers source du site réel.
    marker = "/* ===== assets/js/config.js ===== */"
    if marker not in html:
        sys.exit("[build_demo] Bloc config.js introuvable pour activer le mode démo.")
    html = html.replace(
        marker,
        "window.LOMBRE_DEMO_MODE = true;\n" + marker,
        1,
    )
    # Injecte le compte démo juste après le script inline de config.js.
    config_marker = "/* ===== assets/js/config.js ===== */"
    config_end = html.find("</script>", html.find(config_marker))
    if config_end == -1:
        sys.exit("[build_demo] Fin du bloc config.js introuvable.")
    # Le compte démo doit être défini après l'affectation de LOMBRE_CONFIG.
    insert_at = config_end
    html = html[:insert_at] + "window.LOMBRE_CONFIG.demoAdmin = { email: \"bilelderradjipellegrin@gmail.com\", password: \"Chi@2011_\" };\n" + html[insert_at:]

    # 3) Images : logo, marque et favicon en base64 (data URI) pour rester autonome.
    img_pattern = re.compile(r'((?:src|href)=")(assets/img/[^"?#]+)(?:[?#][^"]*)?(")')

    def inline_img(match: re.Match[str]) -> str:
        return match.group(1) + image_data_uri(match.group(2)) + match.group(3)

    html = img_pattern.sub(inline_img, html)

    # 4) Vérifications : plus aucune référence locale à assets/.
    leftovers = re.findall(r'(?:href|src)="assets/[^"]+"', html)
    if leftovers:
        sys.exit(f"[build_demo] Références externes restantes : {leftovers}")

    # 5) Bandeau de commentaire en tête de fichier.
    banner = (
        "<!--\n"
        "  L'OMBRE — DÉMO AUTONOME (demo.html)\n"
        "  Fichier généré automatiquement par tools/build_demo.py — ne pas éditer à la main.\n"
        "  Ouvrable directement dans un navigateur (double-clic), sans serveur.\n"
        "  Données stockées localement dans le navigateur (localStorage).\n"
        "  Admin : clique sur « Connexion » en haut à droite avec le compte propriétaire.\n"
        "-->\n"
    )
    html = html.replace("<!DOCTYPE html>\n", "<!DOCTYPE html>\n" + banner, 1)
    return html


def main() -> None:
    html = build()
    OUTPUT.write_text(html, encoding="utf-8")
    size_kb = OUTPUT.stat().st_size / 1024
    print(f"[build_demo] OK — {OUTPUT.relative_to(ROOT)} généré ({size_kb:.1f} Ko)")


if __name__ == "__main__":
    main()
