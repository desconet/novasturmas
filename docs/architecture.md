# Arquitetura — envio de relatórios

O site continua sendo uma coleta de dados client-side com geração do PDF em memória. Na revisão, o relatório não é salvo pelo navegador: o PDF é convertido para Base64 e enviado por `POST /api/send-report`.

O servidor Node serve o `dist/`, responde ao health check `/_app/health` e encaminha o anexo ao Resend usando o segredo `RESEND_API_KEY`, nunca exposto ao navegador. O destinatário fixo é `capital.desco@gmail.com`. O endpoint limita o payload e aplica um limite simples de cinco envios por IP a cada minuto.

A publicação usa container, com `Dockerfile` responsável por instalar dependências, compilar o frontend e iniciar `server.mjs`. O projeto precisa da capability `server` e de uma declaração `deploy` com health check.
