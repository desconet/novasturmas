# Entregas

- [x] **Identificação inicial do município** — a primeira tela exibe a logo da Capital Consultoria e Projetos, solicita estado e município por listas oficiais antes das demais informações e usa o município no relatório.

- [x] **Etapa de matrículas e turmas** — registra os valores de 2025 e 2026 para matrículas e turmas por modalidade e período, com ampliação calculada em tempo real.

- [x] **Quadro de ampliação sem reduções** — calcula somente `máximo(2026 - 2025, 0)`; quando 2026 é menor que 2025, a redução não entra no aumento considerado.

- [x] **Cadastro simplificado de escolas e turmas** — mantém modalidade, período Integral/Parcial, cadastro no Censo, nome, CEP/endereço quando necessário, código INEP, classificação Campo/Não se aplica, matrículas e Educação Especial; permite múltiplos registros, revisão, edição e remoção.

- [x] **Fluxo condicional de turmas unificadas** — pergunta se existem turmas unificadas e mostra a etapa específica somente quando a resposta é positiva.

- [x] **Acompanhamento da distribuição** — exibe acima da tabela o saldo dinâmico de matrículas restantes e uma sugestão de turmas baseada em 9 a 18 alunos; cada cadastro abate apenas a quantidade de matrículas informada.

- [x] **Revisão sem download** — não oferece download ao município. A revisão apresenta o botão **Enviar relatório**.

- [x] **Envio por e-mail** — gera o PDF em memória, sem salvá-lo no navegador, envia o anexo pelo servidor usando o segredo `RESEND_API_KEY` e encaminha para `capital.desco@gmail.com`. O servidor aplica limite de tamanho e de tentativas e retorna confirmação ou erro claro.
