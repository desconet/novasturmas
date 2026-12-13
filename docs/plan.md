# Plano — Novas Turmas SIMEC

## Escopo

Construir um formulário web em português do Brasil para municípios informarem os dados necessários ao cadastro do programa Novas Turmas do SIMEC, com base no arquivo `ModeloNovasTurmas.xlsx`. O primeiro passo solicita o nome do município e o nome deve acompanhar o relatório gerado. A logo da Capital Consultoria e Projetos deve aparecer na tela inicial e no topo do relatório PDF exportado.

## Implementação

- Aplicação web estática, sem login e sem banco nesta primeira versão.
- Formulário progressivo por etapas, com estado local no navegador.
- Exportação de um relatório PDF resumido no próprio navegador usando jsPDF, com logo no topo, comparativos, quadro de ampliação, escolas/turmas e turmas unificadas quando existirem.
- Os cálculos de ampliação seguem `máximo(2026 - 2025, 0)`: quedas não aparecem como redução.
- A logo será mantida como asset do projeto e também embutida no topo do PDF exportado.

## Estrutura

- `index.html`: entrada da aplicação.
- `src/main.ts`: estado do formulário, regras de negócio, validação, navegação e exportação.
- `src/styles.css`: interface responsiva e identidade visual provisória alinhada à logo recebida.
- `public/logo-capital.png`: logo fornecida pela consultoria.
- `public/manus-routes.json`: manifesto da rota principal.
- `app.config.ts`: metadados do projeto.

## Design escolhido

### Estilos considerados

- **Balcão público contemporâneo** — probabilidade 0,06: formulário claro, institucional e acolhedor para equipes municipais.
- **Painel técnico de dados** — probabilidade 0,08: foco em tabelas densas e leitura operacional.
- **Caderno de gestão municipal** — probabilidade 0,04: ritmo editorial, blocos de orientação e sensação de documento guiado.

Escolhido: **Balcão público contemporâneo**.

- **Movimento:** serviço público digital contemporâneo, com referência a formulários cívicos bem editados.
- **Princípios:** legibilidade, orientação passo a passo, redução de carga cognitiva e feedback imediato.
- **Filosofia de cor:** usar o verde escuro e o roxo presentes na logo como sinais de confiança e competência; fundos quentes e superfícies claras deixam a interface menos fria.
- **Paradigma de layout:** composição assimétrica com trilho lateral de progresso e área principal de trabalho, evitando um painel central genérico.
- **Elementos de assinatura:** marca no cabeçalho, pílula de etapa atual e cartões de resultado com destaque para “ampliação considerada”.
- **Interação:** cada etapa explica por que o dado é pedido; alterações atualizam os totais sem exigir recarregamento.
- **Animação:** transições curtas de entrada/saída, realce discreto de números recalculados e nenhum movimento decorativo contínuo.
- **Tipografia:** `DM Sans` para interface e `Space Grotesk` para números e títulos curtos, com fallback de sistema.
- **Essência:** “transformar uma planilha extensa em uma coleta municipal objetiva”; cuidadosa, prática e confiável.
- **Tom:** direto, respeitoso e orientador. Exemplos: “Vamos organizar os dados do seu município.” / “As reduções ficam fora do quadro de ampliação.”
- **Wordmark/logo:** preservar a logo recebida como assinatura, sem redesenhar o símbolo.
- **Cor proprietária da interface:** verde folha profundo, derivado do lettering da marca, usado em ações e totais positivos.

## Atualização solicitada

A entrada comparativa foi reorganizada sem colunas de conveniadas: cada categoria mostra 2025 Educacenso e 2026 situação atual, separados visualmente por uma barra. A ampliação compara 2025 Educacenso com 2026 situação atual e usa máximo(2026 − 2025, 0). A saída deixou de ser Excel e passou a ser PDF, com logo e município no topo, comparativos, quadro de ampliação e somente os campos de cadastro definidos pelo usuário.

Quando o estabelecimento é cadastrado no Censo, CEP e endereço ficam dispensados. O código INEP é solicitado primeiro. Como não há uma API pública documentada e estável para preenchimento automático no navegador, os demais campos permanecem manuais.
