#!/usr/bin/env python3
"""Valida o comportamento sob demanda da extensão Firefox."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1] / "extension" / "firefox"
manifest = json.loads((ROOT / "manifest.json").read_text(encoding="utf-8"))

assert manifest["manifest_version"] == 3
assert manifest["action"]["default_popup"] == "popup.html"
assert manifest["browser_specific_settings"]["gecko"]["id"]
assert manifest["browser_specific_settings"]["gecko"]["strict_min_version"]
assert manifest["browser_specific_settings"]["gecko"]["data_collection_permissions"]["required"] == ["none"]
assert set(manifest["permissions"]) == {"activeTab", "scripting"}
assert "host_permissions" not in manifest
assert "content_scripts" not in manifest

for name in ("popup.html", "popup.css", "popup.js", "map-only.js"):
    assert (ROOT / name).is_file(), f"Arquivo ausente: {name}"

popup_html = (ROOT / "popup.html").read_text(encoding="utf-8")
assert 'id="url"' in popup_html and "value=" not in popup_html
assert "Abrir página normalmente" in popup_html
assert "Isolar mapa desta página" in popup_html

popup_js = (ROOT / "popup.js").read_text(encoding="utf-8")
assert 'url.protocol === "https:"' in popup_js
assert "browser.tabs.create" in popup_js
assert "browser.scripting.executeScript" in popup_js
assert 'files: ["map-only.js"]' in popup_js

injector = (ROOT / "map-only.js").read_text(encoding="utf-8")
assert 'document.querySelector(".gm-style")' in injector
assert 'return "map_not_found"' in injector
assert 'return "restored"' in injector
assert 'return "isolated"' in injector
assert "MutationObserver" not in injector
assert "setInterval" not in injector

print("Extensão Firefox sob demanda validada com sucesso.")
