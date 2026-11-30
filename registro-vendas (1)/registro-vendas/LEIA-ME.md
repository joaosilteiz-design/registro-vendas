# Registro de Vendas: app para Windows

Esta pasta é o projeto do programa. O banco de dados da loja já está criado na nuvem (Supabase) e já está conectado ao app.

## Jeito 1: gerar o instalador no seu PC (mais simples)

1. Instale o **Node.js**, versão **LTS**, pelo site https://nodejs.org. Use o instalador padrão e clique em "Avançar" em tudo.
2. Extraia esta pasta (o .zip) em algum lugar, por exemplo na Área de Trabalho.
3. Dê dois cliques em **`GERAR-INSTALADOR.bat`**.
   - Na primeira vez ele baixa as ferramentas, o que leva de 2 a 5 minutos.
   - No fim, a pasta **`dist`** abre com o arquivo **`Registro-de-Vendas-Instalador-1.0.0.exe`**.
4. Esse .exe é o instalador. Copie ele para os 2 computadores da loja e instale nos dois.

Para só testar o programa sem instalar, dê dois cliques em `TESTAR-SEM-INSTALAR.bat`.

## Jeito 2: gerar pelo GitHub (sem instalar nada no PC)

1. Crie um repositório no GitHub e envie esta pasta inteira para ele.
2. Abra a aba **Actions**, escolha **"Gerar instalador Windows"** e clique em **Run workflow**.
3. Quando terminar, em uns 5 minutos, clique na execução e baixe **instalador-windows**. O .exe está dentro do arquivo baixado.

## Aviso do Windows na primeira instalação

Como o programa não tem assinatura digital paga, o Windows pode mostrar a tela **"O Windows protegeu o computador"**.
Clique em **Mais informações** e depois em **Executar assim mesmo**. Isso só acontece na instalação.

## Primeiro uso

1. Abra o programa e clique em **Cadastrar empresa**.
2. Preencha o nome da empresa, o responsável, o WhatsApp, o CNPJ ou CPF (opcional), o e-mail e a senha.
3. A conta é liberada na hora, sem e-mail de confirmação, e o programa já abre pronto para usar.
4. No **segundo computador**, instale o programa e clique em **Entrar** com o **mesmo e-mail e a mesma senha**. Os dados aparecem iguais nos dois.

Cada empresa que se cadastra tem os próprios dados, separados das outras.
Se outra pessoa for usar com o próprio login, ela cria uma conta e, na tela da loja, digita o **código de convite**, que aparece em **Ajustes → Conta da loja**.

## Trazer as vendas que você já registrou no app do Claude

1. No app antigo (no Claude), vá em **Ajustes → Baixar backup**.
2. No programa novo, vá em **Ajustes → Restaurar de arquivo** e escolha o arquivo baixado.

## Como funciona

- Tudo fica no banco da loja na nuvem. Uma venda feita no PC 1 aparece no PC 2 na hora.
- **Sem internet** o programa continua funcionando. As alterações ficam guardadas no computador e são enviadas quando a internet voltar. Fica um aviso no canto: "Sem internet · N alterações para enviar".
- Atalhos: **Ctrl+N** abre uma nova venda e **Ctrl+1** a **Ctrl+8** trocam de tela.
- O botão **Imprimir** do recibo usa a impressora do Windows, comum ou térmica.

## Banco de dados (Supabase)

- Projeto: `registro-vendas` (região São Paulo), na sua conta do Supabase.
- No plano grátis, se ninguém usar o banco por uma semana, o Supabase pausa o projeto.
  Para reativar, entre em https://supabase.com/dashboard, abra o projeto e clique em **Restore**.
- Os dados de cadastro das empresas (nome, responsável, WhatsApp, documento, e-mail) ficam na tabela **lojas**,
  em Supabase → Table Editor.
