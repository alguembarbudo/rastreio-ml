#!/usr/bin/env python3
"""Valida extensão Firefox de janela limpa e isolamento apenas na janela secundária."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1] / "extension" / "firefox"
manifest = json.loads((ROOT / "manifest.json").read_text(encoding="utf-8"))

assert manifest["manifest_version"] == 3
assert manifest["action"]["default_popup"] == "popup.html"
gecko = manifest["browser_specific_settings"]["gecko"]
assert gecko["id"]
assert gecko["strict_min_version"]
assert gecko["data_collection_permissions"]["required"] == ["none"]
assert set(manifest["permissions"]) == {"activeTab", "scripting"}
assert "content_scripts" not in manifest
assert "host_permissions" not in manifest
optional = set(manifest["optional_host_permissions"])
assert "https://*.mercadolivre.com.br/*" in optional
assert "https://*.mercadolibre.com/*" in optional

for name in ("popup.html", "popup.css", "popup.js", "map-window.js"):
    assert (ROOT / name).is_file(), f"Arquivo ausente: {name}"

popup_html = (ROOT / "popup.html").read_text(encoding="utf-8")
assert 'id="tracking-url"' in popup_html and "value=" not in popup_html
assert "Abrir em janela limpa" in popup_html
assert "página de acompanhamento no Firefox normal" in popup_html

popup_js = (ROOT / "popup.js").read_text(encoding="utf-8")
assert "browser.windows.create" in popup_js
assert 'type: "popup"' in popup_js
assert 'state: "maximized"' in popup_js
assert "populate: true" in popup_js
assert "browser.tabs.get(tabId)" in popup_js
assert "waitForTabComplete(tabId, 90000)" in popup_js
assert "async function waitForTabComplete" in popup_js
assert "browser.scripting.executeScript" in popup_js
assert "browser.permissions.request" in popup_js
assert "Promise.all([targetPromise, permissionPromise])" in popup_js
assert "map-window.js" in popup_js

injector = (ROOT / "map-window.js").read_text(encoding="utf-8")
assert 'document.querySelectorAll(".gm-style")' in injector
assert "MutationObserver" in injector
assert "120000" in injector
assert "rastreio-ml-map-notice" in injector
assert 'event.key === "Escape"' in injector
assert "window.__rastreioMlCleanWindowStarted" in injector
assert "window.__rastreioMlCleanWindowState) return true" in injector
assert 'attributeFilter: ["class", "style", "hidden"]' in injector

print("Extensão Firefox de janela limpa validada com sucesso.")
