#!/usr/bin/env python3
"""Valida o pacote WebExtension do Firefox sem dependências externas."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1] / "extension" / "firefox"
manifest = json.loads((ROOT / "manifest.json").read_text(encoding="utf-8"))

assert manifest["manifest_version"] == 3
assert manifest["action"]["default_popup"] == "popup.html"
assert manifest["browser_specific_settings"]["gecko"]["id"]
assert manifest["browser_specific_settings"]["gecko"]["strict_min_version"]
assert manifest["browser_specific_settings"]["gecko"]["data_collection_permissions"]["required"] == ["none"]
assert manifest.get("permissions", []) == []
assert all(host.startswith("https://") for host in manifest["host_permissions"])
assert any("mercadolivre.com.br" in host for host in manifest["host_permissions"])
assert any("mercadolibre.com" in host for host in manifest["host_permissions"])

for name in ("popup.html", "popup.css", "popup.js", "map-only.js"):
    assert (ROOT / name).is_file(), f"Arquivo ausente: {name}"

popup = (ROOT / "popup.html").read_text(encoding="utf-8")
assert 'id="url"' in popup and "value=" not in popup

script = (ROOT / "popup.js").read_text(encoding="utf-8")
assert 'url.protocol === "https:"' in script
assert "browser.tabs.create" in script

injector = (ROOT / "map-only.js").read_text(encoding="utf-8")
assert 'document.querySelector(".gm-style")' in injector
assert "MutationObserver" in injector

print("Extensão Firefox validada com sucesso.")
