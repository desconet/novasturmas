# Requisitos do produto

- A pessoa do município deve preencher estado, município, base comparativa, escolas, turmas e revisão conforme o fluxo existente.
- O relatório PDF deve continuar contendo a logo, o município, a tabela comparativa, os totais cadastrados e as informações de cadastro.
- Na revisão, não deve existir botão de download do PDF.
- O botão da revisão deve ser **Enviar relatório**.
- Ao clicar, o PDF deve ser gerado em memória e enviado ao endereço `capital.desco@gmail.com`.
- A pessoa do município deve receber apenas uma confirmação de envio; o arquivo não deve ser salvo nem oferecido para download no navegador.
- Falhas no serviço de e-mail devem aparecer como mensagem clara para permitir nova tentativa.
- A soma das matrículas cadastradas não pode passar da ampliação total de matrículas. Com saldo zero, o botão de adicionar fica desativado e uma mensagem explica o motivo; editar e remover registros continua permitido.
- Sem aumento de matrículas de 2025 para 2026, o município não passa da etapa 1 e vê uma mensagem com o motivo.
