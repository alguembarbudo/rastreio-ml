"""
Rastreio Mercado Livre - janela flutuante, sem borda e sempre no topo, só com o mapa.

Modos de uso:
  1) Pela página web (GitHub Pages): o botão abre links rastreioml://abrir?url=...
  2) Direto: rastreio_ml.exe  -> reabre o último endereço, ou pede um se não houver.
  3) Linha de comando: rastreio_ml.exe "https://...mercadolivre.com.br/..."

Ao ser executado, o app se registra no Windows como responsável pelos links
rastreioml:// (só para o seu usuário, sem precisar de administrador).

PRIVACIDADE: este app NÃO pede, lê, armazena nem envia senhas ou credenciais.
O login é feito pelo próprio site do Mercado Livre dentro da janela. O que fica
salvo localmente, em ~/.rastreio_ml: (1) o último endereço de rastreio usado e
(2) os dados de sessão (cookies) que o próprio site grava, como em qualquer
navegador. Para apagar tudo, feche o app e exclua essa pasta. Não há servidor,
telemetria nem envio de dados a terceiros.
"""
import os
import sys
import urllib.parse

import webview

STORAGE = os.path.join(os.path.expanduser("~"), ".rastreio_ml")
ARQ_ULTIMA = os.path.join(STORAGE, "ultima_url.txt")
LARGURA, ALTURA = 420, 420


# ----------------------------------------------------------------- utilidades
def registrar_protocolo():
    """Registra rastreioml:// para este usuário do Windows (idempotente)."""
    if sys.platform != "win32":
        return
    try:
        import winreg

        if getattr(sys, "frozen", False):
            cmd = f'"{sys.executable}" "%1"'
        else:
            exe = sys.executable
            if exe.lower().endswith("python.exe"):
                exe = exe[:-10] + "pythonw.exe"
            cmd = f'"{exe}" "{os.path.abspath(__file__)}" "%1"'

        base = r"Software\Classes\rastreioml"
        with winreg.CreateKey(winreg.HKEY_CURRENT_USER, base) as k:
            winreg.SetValueEx(k, None, 0, winreg.REG_SZ, "URL:Rastreio ML")
            winreg.SetValueEx(k, "URL Protocol", 0, winreg.REG_SZ, "")
        with winreg.CreateKey(winreg.HKEY_CURRENT_USER, base + r"\shell\open\command") as k:
            winreg.SetValueEx(k, None, 0, winreg.REG_SZ, cmd)
    except Exception:
        pass


def extrair_url(texto):
    """Aceita um link normal ou um link rastreioml://abrir?url=..."""
    texto = (texto or "").strip()
    if texto.lower().startswith("rastreioml:"):
        consulta = urllib.parse.urlparse(texto).query
        valores = urllib.parse.parse_qs(consulta).get("url")
        return valores[0] if valores else ""
    return texto


def url_valida(url):
    """Só aceita https do Mercado Livre (evita que qualquer site abra outra coisa aqui)."""
    try:
        p = urllib.parse.urlparse(url)
    except ValueError:
        return False
    host = (p.hostname or "").lower()
    ok_host = host in ("mercadolivre.com.br", "mercadolibre.com") or host.endswith(
        (".mercadolivre.com.br", ".mercadolibre.com")
    )
    return p.scheme == "https" and ok_host


def salvar_ultima(url):
    try:
        os.makedirs(STORAGE, exist_ok=True)
        with open(ARQ_ULTIMA, "w", encoding="utf-8") as f:
            f.write(url)
    except OSError:
        pass


def ler_ultima():
    try:
        with open(ARQ_ULTIMA, encoding="utf-8") as f:
            return f.read().strip()
    except OSError:
        return ""


# ------------------------------------------------- JS que isola o mapa na página
JS = r"""
(function () {
  if (window.__mlMapa) return;
  window.__mlMapa = true;

  var css =
    '.ml-hide{display:none!important}' +
    '.ml-keep{display:block!important;width:100vw!important;height:100vh!important;' +
    'max-width:none!important;max-height:none!important;min-width:0!important;' +
    'min-height:0!important;margin:0!important;padding:0!important;border:0!important;' +
    'transform:none!important;position:relative!important;top:0!important;left:0!important;' +
    'overflow:hidden!important}' +
    'html,body{overflow:hidden!important;margin:0!important}' +
    '#ml-bar{position:fixed;top:0;left:0;right:0;height:16px;background:rgba(0,0,0,.45);' +
    'z-index:2147483646;cursor:move}' +
    '#ml-x{position:fixed;top:0;right:0;width:26px;height:16px;line-height:15px;' +
    'text-align:center;font:bold 13px Arial,sans-serif;color:#fff;background:rgba(0,0,0,.65);' +
    'z-index:2147483647;cursor:pointer;user-select:none}' +
    '#ml-x:hover{background:#d32f2f}';
  var st = document.createElement('style');
  st.textContent = css;
  document.head.appendChild(st);

  function barra() {
    if (document.getElementById('ml-bar') || !document.body) return;
    var b = document.createElement('div');
    b.id = 'ml-bar';
    b.className = 'pywebview-drag-region';
    b.setAttribute('data-ml-ui', '1');
    var x = document.createElement('div');
    x.id = 'ml-x';
    x.textContent = '\u00d7';
    x.title = 'Fechar';
    x.setAttribute('data-ml-ui', '1');
    x.addEventListener('click', function () { window.pywebview.api.fechar(); });
    document.body.appendChild(b);
    document.body.appendChild(x);
  }

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') window.pywebview.api.fechar();
  });

  function isolar() {
    barra();
    var gm = document.querySelector('.gm-style');
    if (!gm || !gm.parentElement) return;
    var raiz = gm.parentElement;
    if (raiz.classList.contains('ml-keep')) return;

    var node = raiz;
    while (node && node !== document.documentElement) {
      node.classList.add('ml-keep');
      var pai = node.parentElement;
      if (pai) {
        Array.prototype.forEach.call(pai.children, function (irmao) {
          if (irmao !== node && !irmao.hasAttribute('data-ml-ui')) {
            irmao.classList.add('ml-hide');
          }
        });
      }
      node = pai;
    }
    setTimeout(function () { window.dispatchEvent(new Event('resize')); }, 200);
  }

  setInterval(isolar, 1000);
})();
"""

# ------------------------------------------- tela inicial (quando não há endereço)
PAGINA_ENTRADA = """
<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">
<style>
 body{font-family:Segoe UI,Arial,sans-serif;margin:0;padding:18px;background:#fff;color:#222}
 h1{font-size:17px;margin:0 0 10px}
 input{width:100%;box-sizing:border-box;padding:9px;font-size:14px;border:1px solid #bbb;border-radius:6px}
 button{margin-top:10px;padding:9px 14px;font-size:14px;border:0;border-radius:6px;cursor:pointer}
 #ok{background:#3483fa;color:#fff} #lg{background:#eee;margin-left:6px}
 #msg{color:#c62828;font-size:13px;margin-top:10px;min-height:18px}
 p{font-size:12px;color:#666}
 .priv{margin-top:12px;padding:8px 10px;border:1px solid #3483fa;border-radius:6px;font-size:12px;line-height:1.45;color:#333}
</style></head><body>
<h1>Rastreio Mercado Livre</h1>
<input id="u" placeholder="Cole aqui o endereço do rastreio" autofocus>
<button id="ok" onclick="abrir()">Abrir mapa</button>
<button id="lg" onclick="pywebview.api.login()">Fazer login</button>
<div id="msg"></div>
<p>Primeira vez? Clique em “Fazer login”, entre na sua conta, feche a janela e abra o app de novo.</p>
<div class="priv"><b>Privacidade:</b> este app não pede, lê nem guarda sua senha ou credenciais, e não envia nada a ninguém.
O login é feito direto no site do Mercado Livre. Ficam salvos só no seu PC o último endereço e a sessão
(cookies) do site, como num navegador. Para apagar, feche o app e exclua a pasta <b>.rastreio_ml</b>
do seu usuário.</div>
<script>
 document.getElementById('u').addEventListener('keydown',function(e){if(e.key==='Enter')abrir();});
 async function abrir(){
   var r = await pywebview.api.abrir(document.getElementById('u').value);
   if (r !== 'ok') document.getElementById('msg').textContent = r;
 }
</script></body></html>
"""


# --------------------------------------------------------------------- janelas
class ApiMapa:
    def __init__(self):
        self._win = None

    def fechar(self):
        self._win.destroy()


class ApiEntrada:
    def __init__(self):
        self._win = None

    def abrir(self, texto):
        url = extrair_url(texto)
        if not url_valida(url):
            return "Endereço inválido. Cole um link https do Mercado Livre."
        salvar_ultima(url)
        abrir_mapa(url)
        self._win.destroy()
        return "ok"

    def login(self):
        abrir_mapa("https://www.mercadolivre.com.br/", so_mapa=False)
        self._win.destroy()


def abrir_mapa(url, so_mapa=True):
    api = ApiMapa()
    janela = webview.create_window(
        title="Rastreio Mercado Livre",
        url=url,
        width=LARGURA if so_mapa else 1000,
        height=ALTURA if so_mapa else 700,
        resizable=True,
        on_top=True,
        frameless=so_mapa,
        easy_drag=False,
        min_size=(150, 150),
        js_api=api,
    )
    api._win = janela
    if so_mapa:
        janela.events.loaded += lambda: janela.evaluate_js(JS)
    return janela


def abrir_entrada():
    api = ApiEntrada()
    janela = webview.create_window(
        title="Rastreio Mercado Livre",
        html=PAGINA_ENTRADA,
        width=460,
        height=360,
        on_top=True,
        js_api=api,
    )
    api._win = janela


def main():
    registrar_protocolo()

    url = extrair_url(sys.argv[1]) if len(sys.argv) > 1 else ler_ultima()
    if url and url_valida(url):
        salvar_ultima(url)
        abrir_mapa(url)
    else:
        abrir_entrada()

    os.makedirs(STORAGE, exist_ok=True)
    webview.start(private_mode=False, storage_path=STORAGE)


if __name__ == "__main__":
    main()
