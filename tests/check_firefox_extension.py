#!/usr/bin/env python3
"""Valida suporte Firefox para Mercado Livre/iFood e janela limpa."""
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
for origin in (
    "https://*.mercadolivre.com.br/*",
    "https://*.mercadolibre.com/*",
    "https://ifood.com.br/*",
    "https://*.ifood.com.br/*",
):
    assert origin in optional

for name in ("popup.html", "popup.css", "popup.js", "map-window.js"):
    assert (ROOT / name).is_file(), f"Arquivo ausente: {name}"

popup_html = (ROOT / "popup.html").read_text(encoding="utf-8")
assert 'id="tracking-url"' in popup_html and "value=" not in popup_html
assert "Mercado Livre e iFood" in popup_html
assert "Nem todo pedido disponibiliza mapa" in popup_html

popup_js = (ROOT / "popup.js").read_text(encoding="utf-8")
assert "browser.windows.create" in popup_js
assert 'type: "popup"' in popup_js
assert 'state: "maximized"' in popup_js
assert "cleanWindow.tabs && cleanWindow.tabs[0]" in popup_js
assert "browser.tabs.get(tabId)" in popup_js
assert "waitForTabComplete(tabId, 90000)" in popup_js
assert "async function waitForTabComplete" in popup_js
assert "browser.scripting.executeScript" in popup_js
assert "browser.permissions.request" in popup_js
assert "https://*.ifood.com.br/*" in popup_js
assert "url.pathname" in popup_js
assert "pedido" in popup_js and "acompanhar" in popup_js
assert "window.close()" in popup_js

injector = (ROOT / "map-window.js").read_text(encoding="utf-8")
assert 'host.endsWith(".ifood.com.br")' in injector
for selector in (
    ".gm-style",
    ".mapboxgl-map",
    ".maplibregl-map",
    ".leaflet-container",
    ".ol-viewport",
    ".H_mapContainer",
):
    assert selector in injector
assert "MutationObserver" in injector
assert "120000" in injector
assert "O iFood não exibiu um mapa reconhecido" in injector
assert 'event.key === "Escape"' in injector
assert "window.__rastreioMlCleanWindowStarted" in injector

print("Extensão Firefox ML+iFood validada estruturalmente.")
