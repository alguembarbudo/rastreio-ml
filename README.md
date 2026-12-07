# Rastreio Mercado Livre – mapa flutuante

Janela pequena, sem borda e sempre no topo, mostrando só o mapa do rastreio.
Uma página (GitHub Pages) recebe o endereço e abre o app no seu Windows.

## Privacidade e segurança (leia antes de usar)

**Este projeto não pede, não lê, não armazena e não envia senhas, e-mails, dados de cartão ou qualquer credencial.**

- **Nunca digite senhas no campo da página.** Ele serve apenas para o endereço do rastreio.
- **Não há servidor, banco de dados, telemetria nem analytics.** A página é estática (GitHub Pages) e o endereço é processado só no seu navegador e repassado ao app no seu PC.
- **O login é feito no próprio site do Mercado Livre**, dentro da janela do app. O código do app não acessa os campos de login, nem a senha digitada.
- **O que fica salvo no seu computador:**
  - o último endereço de rastreio usado (`~/.rastreio_ml/ultima_url.txt` e `localStorage` do navegador);
  - os dados de sessão (cookies) que o próprio Mercado Livre grava, como em qualquer navegador, na pasta `~/.rastreio_ml`. É isso que evita pedir login toda vez.
- **Para apagar tudo:** feche o app e exclua a pasta `C:\Users\SEU-USUARIO\.rastreio_ml`. Você também pode encerrar a sessão em "Sair" no site do Mercado Livre.
- O app só abre endereços `https` do Mercado Livre.
- O código é aberto e curto: confira o `rastreio_ml.py` antes de executar, e compile o `.exe` você mesmo pelo GitHub Actions, em vez de confiar em binários de terceiros.

## Publicar no GitHub
1. Crie um repositório e envie todos estes arquivos.
2. **Settings → Pages → Branch: main / (root)** → a página fica em `https://SEU-USUARIO.github.io/NOME-DO-REPO/`.
3. Gere o `.exe`: **Actions → Gerar rastreio_ml.exe → Run workflow**
   (ou crie uma tag `v1` para publicá-lo direto na aba **Releases**).

## Usar
1. Baixe e execute `rastreio_ml.exe` uma vez (registra o protocolo `rastreioml://`).
2. Na tela do app, clique em **Fazer login**, entre no Mercado Livre e feche.
3. Abra a página, cole o endereço do rastreio e clique em **Abrir mapa**.

## Observações
- O app só aceita endereços `https` do Mercado Livre.
- Se mover o `.exe` de pasta, execute-o de novo para atualizar o registro.
- O Windows pode exibir o aviso do SmartScreen por o `.exe` não ser assinado: "Mais informações → Executar assim mesmo".
- Para testar sem `.exe`: `py -3.13 -m pip install pywebview` e `py -3.13 rastreio_ml.py`.
