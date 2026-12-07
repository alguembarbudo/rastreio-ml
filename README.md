# Rastreio ML — mapa de entrega

Aplicação web para abrir o acompanhamento de uma compra do Mercado Livre em diferentes dispositivos. A página é a experiência principal e pode ser instalada como Progressive Web App (PWA) nos navegadores compatíveis.

## Usar agora

**Aplicação web:** https://alguembarbudo.github.io/rastreio-ml/

1. Abra a página no navegador.
2. Cole o endereço HTTPS da página de rastreio do Mercado Livre.
3. Clique em **Abrir mapa no navegador**. O acompanhamento será aberto em outra aba.
4. Para ter um atalho como aplicativo, use **Instalar aplicativo** ou a opção de instalação do navegador.

A página web funciona sem instalar um executável. A instalação como PWA depende do suporte do navegador e da versão do sistema. Em iPhone/iPad, abra no Safari, toque em **Compartilhar** e escolha **Adicionar à Tela de Início**.

## Plataformas e diferenças

| Plataforma | Experiência disponível |
| --- | --- |
| Windows | Aplicação web/PWA no navegador; aplicativo Windows opcional com janela flutuante |
| Linux | Aplicação web/PWA nos navegadores compatíveis |
| macOS | Aplicação web/PWA nos navegadores compatíveis |
| Android | Aplicação web/PWA nos navegadores compatíveis |
| iPhone/iPad | Aplicação web e atalho PWA pela opção de adicionar à tela inicial |

A versão web abre o site de acompanhamento diretamente no navegador. Ela não tenta ler ou modificar a página do Mercado Livre, porque o navegador isola sites de origens diferentes. Por isso, a visualização web não promete recortar o mapa, criar janela sempre no topo ou controlar a janela externa.

### Aplicativo Windows opcional

A versão Python/pywebview continua disponível para Windows e mantém a experiência antiga de janela pequena, sem bordas e sempre no topo.

- Baixe o executável em [Releases](https://github.com/alguembarbudo/rastreio-ml/releases).
- Execute `rastreio_ml.exe` uma vez para registrar o protocolo `rastreioml://` no seu usuário do Windows.
- Na página, o botão **Janela flutuante do Windows** encaminha o endereço ao aplicativo.
- Para login, use a janela do próprio Mercado Livre aberta pelo aplicativo.

O executável atual é exclusivo do Windows. Ele não é o instalador de Linux, macOS, Android ou iOS.

## Firefox: janela limpa com o mapa

A extensão abre uma cópia da página atual em uma janela especial do Firefox, sem a interface normal do navegador: barra de endereço, abas, menus e favoritos. A aba original permanece aberta e sem modificações. Na janela nova, o script espera o Google Maps aparecer e então tenta expandi-lo para ocupar a janela. O isolamento não é executado na página original.

### Instalar para testar no Firefox

1. Baixe o código desta branch em **Code → Download ZIP** e extraia.
2. No Firefox, abra `about:debugging`.
3. Entre em **Este Firefox**.
4. Clique em **Carregar extensão temporária…**.
5. Selecione `extension/firefox/manifest.json`.
6. Abra a página da compra ou do rastreio no Firefox normal.
7. Clique no ícone da extensão e em **Abrir em janela limpa**. Deixe o campo vazio para copiar a página atual ou cole um link HTTPS válido do Mercado Livre.
8. Quando o Firefox pedir permissão para acessar os domínios do Mercado Livre, permita para a extensão funcionar na janela limpa.

Na janela nova, o mapa é isolado somente quando o elemento do Google Maps estiver visível. Se nenhum mapa aparecer em até dois minutos, o script para de procurar e deixa a página completa na janela. Pressione **Esc** na janela limpa para restaurar o conteúdo completo. A aba original nunca é alterada.

A janela usa o tipo `popup` da API `browser.windows.create()`, que remove a interface normal do navegador (barra de endereço, barras de ferramentas e abas). A moldura e os controles da janela do próprio Windows podem continuar visíveis.

**Atenção:** a instalação temporária é removida quando o Firefox é reiniciado. A distribuição permanente exige assinatura da Mozilla. O isolamento depende de o site apresentar um mapa acessível pelo seletor `.gm-style`; mudanças no HTML do Mercado Livre podem impedir o recorte.

## Mapa isolado em uma nova aba (Chrome/Edge/Brave)

A pasta `extension/chromium` contém uma extensão Manifest V3 para navegadores Chromium. Ela abre o link informado em uma nova aba e injeta o isolamento do mapa nessa própria página, sem depender do aplicativo Windows.

1. Abra `chrome://extensions` (ou `edge://extensions`).
2. Ative **Modo do desenvolvedor**.
3. Clique em **Carregar sem compactação** e selecione a pasta `extension/chromium` deste repositório.
4. Clique no ícone **Rastreio ML — Mapa Limpo**, cole o link HTTPS e escolha **Abrir mapa**.

O campo da extensão começa vazio. A extensão só atua nos domínios do Mercado Livre listados no manifesto. Ela espera o elemento do Google Maps aparecer; se a estrutura da página mudar ou o Mercado Livre deixar de usar esse elemento, a aba poderá mostrar a página completa. A extensão não lê nem armazena credenciais. Se o site pedir login, faça-o diretamente no Mercado Livre.

**Compatibilidade:** Chrome, Edge e outros navegadores Chromium para desktop. A extensão não é instalada no iPhone/iPad e não substitui a experiência PWA no Android. A extensão é carregada localmente pelo modo de desenvolvedor; ainda não está publicada nas lojas dos navegadores.

## Instalação PWA

- **Windows/Linux:** em um navegador com suporte a PWA, abra o menu e escolha **Instalar aplicativo** ou opção equivalente.
- **macOS:** use a opção de instalação do navegador compatível. No Safari recente, a opção pode aparecer como **Adicionar ao Dock**.
- **Android:** use o menu do navegador e escolha **Instalar aplicativo** ou **Adicionar à tela inicial**.
- **iPhone/iPad:** no Safari, toque em **Compartilhar → Adicionar à Tela de Início**.

O suporte e o texto dos menus variam conforme navegador e versão do sistema. A PWA armazena apenas os arquivos estáticos da interface para permitir que a tela inicial abra offline; o rastreio em si exige conexão com a internet.

## Privacidade e segurança

**Este projeto não pede, não lê, não armazena e não envia senhas, e-mails, dados de cartão ou qualquer credencial.**

- Nunca digite senhas no campo da página. Ele serve somente para o endereço do rastreio.
- Não há servidor próprio, banco de dados, telemetria nem analytics.
- O endereço é validado localmente e aberto diretamente no site do Mercado Livre.
- O login é feito no próprio site do Mercado Livre, fora desta página. O projeto não captura credenciais.
- A versão web não salva o endereço digitado: o campo inicia vazio sempre que a página é aberta.
- O aplicativo Windows legado salva o último endereço e os cookies de sessão que o próprio site grava na pasta `~/.rastreio_ml`.
- Só são aceitos endereços HTTPS dos domínios `mercadolivre.com.br` e `mercadolibre.com`.

## Desenvolvimento e validação

O workflow [Validar PWA multiplataforma](.github/workflows/pwa-check.yml) verifica o manifesto, os ícones, o shell offline e a sintaxe JavaScript.

O workflow [Gerar rastreio_ml.exe](.github/workflows/build.yml) continua responsável pelo executável Windows, por meio do GitHub Actions.

Para testar a validação localmente, com Python 3 e Node.js instalados:

```powershell
python tests/check_pwa.py
node --check app.js
node --check sw.js
```

## Estrutura web

- `index.html` — estrutura e conteúdo da aplicação.
- `style.css` — interface responsiva.
- `app.js` — validação local, abertura do rastreio e instruções de instalação.
- `manifest.webmanifest` — metadados da PWA.
- `sw.js` — cache dos arquivos estáticos da interface, sem interceptar domínios externos.
- `icons/` — ícones instaláveis.
