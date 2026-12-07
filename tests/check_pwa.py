#!/usr/bin/env python3
"""Valida a estrutura estática da PWA Rastreio ML sem dependências externas."""
from __future__ import annotations

import json
import struct
import sys
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


class DocumentParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.ids: set[str] = set()
        self.links: list[dict[str, str | None]] = []
        self.scripts: list[dict[str, str | None]] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        values = dict(attrs)
        if values.get("id"):
            self.ids.add(str(values["id"]))
        if tag == "link":
            self.links.append(values)
        if tag == "script":
            self.scripts.append(values)


def check(condition: bool, message: str) -> None:
    if not condition:
        raise AssertionError(message)
    print(f"OK  {message}")


def png_dimensions(path: Path) -> tuple[int, int]:
    data = path.read_bytes()
    if data[:8] != b"\x89PNG\r\n\x1a\n":
        raise AssertionError(f"{path.relative_to(ROOT)} não é PNG válido")
    return struct.unpack(">II", data[16:24])


def main() -> int:
    html_path = ROOT / "index.html"
    parser = DocumentParser()
    html = html_path.read_text(encoding="utf-8")
    parser.feed(html)
    parser.close()

    check('<html lang="pt-BR">' in html, "HTML declara idioma pt-BR")
    check("manifest.webmanifest" in html, "HTML referencia o manifesto PWA")
    check("style.css" in html and "app.js" in html, "HTML carrega CSS e JavaScript externos")
    check({"tracking-form", "tracking-url", "message", "install-app", "windows-app"} <= parser.ids,
          "controles principais existem no HTML")
    check(any(link.get("rel") == "manifest" for link in parser.links),
          "link rel=manifest presente")
    check(any(script.get("src") == "./app.js" for script in parser.scripts),
          "app.js é carregado como script externo")

    manifest = json.loads((ROOT / "manifest.webmanifest").read_text(encoding="utf-8"))
    check(manifest.get("display") == "standalone", "manifesto configura modo standalone")
    check(manifest.get("start_url") == "./" and manifest.get("scope") == "./",
          "manifesto usa escopo relativo compatível com GitHub Pages")
    icons = manifest.get("icons", [])
    sizes = {icon.get("sizes") for icon in icons}
    check({"192x192", "512x512"} <= sizes, "manifesto inclui ícones 192 e 512")

    for icon in icons:
        icon_path = ROOT / icon["src"].removeprefix("./")
        width, height = png_dimensions(icon_path)
        expected = tuple(int(part) for part in icon["sizes"].split("x"))
        check((width, height) == expected, f"dimensões corretas: {icon_path.relative_to(ROOT)}")

    apple_icon = ROOT / "icons" / "apple-touch-icon.png"
    check(png_dimensions(apple_icon) == (180, 180), "ícone Apple 180x180 presente")

    app_js = (ROOT / "app.js").read_text(encoding="utf-8")
    check('url.protocol === "https:"' in app_js, "validação exige HTTPS")
    check('"mercadolivre.com.br"' in app_js and '"mercadolibre.com"' in app_js,
          "validação limita os domínios ao Mercado Livre")
    check("rastreioml://abrir?url=" in app_js, "atalho legado Windows preservado")

    sw = (ROOT / "sw.js").read_text(encoding="utf-8")
    check("self.location.origin" in sw, "service worker limita cache ao próprio domínio")
    check("request.mode === \"navigate\"" in sw, "service worker tem fallback offline para navegação")
    check("rastreio-ml-shell-v1" in sw, "cache versionado da interface presente")

    build_workflow = ROOT / ".github" / "workflows" / "build.yml"
    check(build_workflow.is_file(), "workflow Windows legado preservado")

    privacy = "não pede, não lê, não armazena e não envia"
    check(privacy in html.lower(), "aviso de privacidade mantido no HTML")

    print("\nPWA estática validada com sucesso.")
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except Exception as exc:  # imprime falha curta e útil no Actions
        print(f"FALHA: {exc}", file=sys.stderr)
        raise
