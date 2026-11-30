# Lançar o app e as atualizações pelo GitHub

## Uma vez só: preparar

1. Crie uma conta em https://github.com, que é grátis.
2. Clique em **+** (canto de cima) e depois em **New repository**.
   - Repository name: `registro-vendas`
   - Marque **Public**
   - Clique em **Create repository**
3. Nesta pasta, abra o `package.json` no Bloco de Notas, troque `SEU-USUARIO-DO-GITHUB` pelo seu usuário do GitHub e salve.
4. No repositório, clique em **uploading an existing file**. Arraste **todo o conteúdo** desta pasta, incluindo a pasta `.github`,
   **menos** as pastas `node_modules` e `dist`, se elas existirem. Depois clique em **Commit changes**.
5. Vá em **Settings → Actions → General → Workflow permissions**, marque **Read and write permissions** e clique em **Save**.

Assim que você enviar, a aba **Actions** começa a gerar a versão. Leva uns 5 minutos.
Quando terminar, o instalador aparece em **Releases**, no lado direito da página do repositório.
Esse é o link que você manda para as empresas baixarem.

## Toda vez que quiser lançar uma atualização

1. Eu faço a mudança e te mando os arquivos alterados. Normalmente é o `app/index.html`.
2. No GitHub, abra o `package.json`, clique no lápis (Edit) e aumente a versão. Por exemplo,
   `"version": "1.0.0"` vira `"version": "1.0.1"`. Depois clique em **Commit changes**.
3. Envie os arquivos alterados: **Add file → Upload files**, arraste e clique em **Commit changes**.
4. Pronto. O GitHub gera a nova versão sozinho e todas as empresas recebem o aviso
   "A versão 1.0.1 foi baixada — Reiniciar agora" na próxima vez que abrirem o app.

Importante: **sempre aumente a versão**. Sem isso, os apps não percebem que tem novidade.

Para checar na hora, abra o app e use **Ajuda → Verificar atualizações**.
