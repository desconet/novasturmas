# Novas Turmas · Capital Consultoria

Formulário para municípios informarem os dados do programa Novas Turmas (SIMEC). Ao final, o site gera um relatório em PDF e envia por e-mail para a Capital Consultoria.

## Rodar no computador

Precisa do [Node.js 20+](https://nodejs.org).

```bash
npm install
npm run dev        # abre em http://localhost:3000
```

Para o envio de e-mail funcionar localmente, defina a variável `RESEND_API_KEY` (veja `.env.example`).

## Publicar de graça (recomendado: Vercel)

O site precisa de um pequeno servidor para enviar o e-mail com o PDF, por isso o GitHub Pages sozinho não basta. A Vercel hospeda o site e a função de envio, de graça, direto do seu repositório GitHub.

1. Suba esta pasta para um repositório no GitHub.
2. Crie uma conta em [resend.com](https://resend.com), gere uma **API Key**.
3. Entre em [vercel.com](https://vercel.com) com sua conta GitHub → **Add New → Project** → escolha o repositório → **Deploy**.
4. Em **Settings → Environment Variables**, adicione `RESEND_API_KEY` com a chave do Resend e faça um novo deploy.

Pronto: o site fica em `https://seu-projeto.vercel.app` e cada alteração enviada ao GitHub publica automaticamente.

> Observação sobre o Resend: com o remetente de teste `onboarding@resend.dev`, o Resend só entrega e-mails para o endereço da própria conta do Resend. Crie a conta do Resend com `capital.desco@gmail.com` **ou** verifique um domínio próprio no Resend e defina `REPORT_FROM` (ex.: `Novas Turmas <relatorios@seudominio.com.br>`).

## Outras hospedagens

O projeto também roda como servidor Node comum (Render, Railway, Fly.io, VPS):

```bash
npm install
npm run build
npm start          # porta definida por PORT, padrão 3000
```

Há também um `Dockerfile` pronto.

## Estrutura

- `src/main.ts` — formulário, cálculos, geração do PDF
- `src/styles.css` — visual
- `public/logo-capital.png` — logo
- `lib/report.mjs` — envio do e-mail (Resend)
- `api/send-report.js` — função de envio na Vercel
- `server.mjs` — servidor Node (outras hospedagens)
- `docs/` — anotações do projeto original
