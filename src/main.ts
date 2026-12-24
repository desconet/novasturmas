import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'
import './styles.css'

type Step = 1 | 2 | 3 | 4
type Modality = 'Creche' | 'Pré-escola'
const localidades = ['Campo', 'Indígena', 'Quilombola', 'Bilíngue de Surdos', 'Urbana'] as const
type Localidade = typeof localidades[number]
type Periodo = 'Integral' | 'Parcial'
type Municipality = { id: number; nome: string }

type StateOption = { id: number; sigla: string; nome: string }

const brazilianStates: StateOption[] = [
  { id: 12, sigla: 'AC', nome: 'Acre' }, { id: 27, sigla: 'AL', nome: 'Alagoas' }, { id: 13, sigla: 'AM', nome: 'Amazonas' }, { id: 16, sigla: 'AP', nome: 'Amapá' },
  { id: 29, sigla: 'BA', nome: 'Bahia' }, { id: 23, sigla: 'CE', nome: 'Ceará' }, { id: 53, sigla: 'DF', nome: 'Distrito Federal' }, { id: 32, sigla: 'ES', nome: 'Espírito Santo' },
  { id: 52, sigla: 'GO', nome: 'Goiás' }, { id: 21, sigla: 'MA', nome: 'Maranhão' }, { id: 31, sigla: 'MG', nome: 'Minas Gerais' }, { id: 50, sigla: 'MS', nome: 'Mato Grosso do Sul' },
  { id: 51, sigla: 'MT', nome: 'Mato Grosso' }, { id: 15, sigla: 'PA', nome: 'Pará' }, { id: 25, sigla: 'PB', nome: 'Paraíba' }, { id: 26, sigla: 'PE', nome: 'Pernambuco' },
  { id: 22, sigla: 'PI', nome: 'Piauí' }, { id: 41, sigla: 'PR', nome: 'Paraná' }, { id: 33, sigla: 'RJ', nome: 'Rio de Janeiro' }, { id: 24, sigla: 'RN', nome: 'Rio Grande do Norte' },
  { id: 11, sigla: 'RO', nome: 'Rondônia' }, { id: 14, sigla: 'RR', nome: 'Roraima' }, { id: 43, sigla: 'RS', nome: 'Rio Grande do Sul' }, { id: 42, sigla: 'SC', nome: 'Santa Catarina' },
  { id: 28, sigla: 'SE', nome: 'Sergipe' }, { id: 35, sigla: 'SP', nome: 'São Paulo' }, { id: 17, sigla: 'TO', nome: 'Tocantins' },
]

type ComparisonRow = {
  label: string
  shortLabel: string
  public2025: number
  public2026: number
}

type SchoolRecord = {
  id: string
  modalidade: Modality
  periodo: Periodo
  cadastrado: 'Sim' | 'Não'
  escola: string
  cep: string
  endereco: string
  inep: string
  localidade: Localidade
  matriculas: number
  especial: number
}

const matriculaRows: Record<string, ComparisonRow> = {
  'creche-integral': { label: 'Creche · Integral', shortLabel: 'Creche integral', public2025: 0, public2026: 0 },
  'creche-parcial': { label: 'Creche · Parcial', shortLabel: 'Creche parcial', public2025: 0, public2026: 0 },
  'preescola-integral': { label: 'Pré-escola · Integral', shortLabel: 'Pré-escola integral', public2025: 0, public2026: 0 },
  'preescola-parcial': { label: 'Pré-escola · Parcial', shortLabel: 'Pré-escola parcial', public2025: 0, public2026: 0 },
}

const turmaRows: Record<string, ComparisonRow> = {
  creche: { label: 'Creche', shortLabel: 'Creche', public2025: 0, public2026: 0 },
  preescola: { label: 'Pré-escola', shortLabel: 'Pré-escola', public2025: 0, public2026: 0 },
  unificada: { label: 'Unificada', shortLabel: 'Unificada', public2025: 0, public2026: 0 },
}

const distribution = [
  ['0 a 12 meses (até 1 ano)', 5],
  ['12 a 24 meses (de 1 a 2 anos)', 8],
  ['25 a 36 meses (de 2 a 3 anos)', 12],
  ['37 a 48 meses (de 3 a 4 anos)', 18],
  ['De 4 a 5 anos', 20],
]

const state: {
  started: boolean
  municipio: string
  municipioId: number | null
  estado: StateOption | null
  municipios: Municipality[]
  municipiosLoading: boolean
  step: Step
  hasUnificada: boolean | null
  matriculas: Record<string, ComparisonRow>
  turmas: Record<string, ComparisonRow>
  escolas: SchoolRecord[]
  unificadas: SchoolRecord[]
  notice: string
  noticeTone: 'info' | 'success' | 'error'
  editingSchool: string | null
  editingUnified: string | null
  showSuccessPopup: boolean
} = {
  started: false,
  municipio: '',
  municipioId: null,
  estado: null,
  municipios: [],
  municipiosLoading: false,
  step: 1,
  hasUnificada: null,
  matriculas: structuredClone(matriculaRows),
  turmas: structuredClone(turmaRows),
  escolas: [],
  unificadas: [],
  notice: '',
  noticeTone: 'info',
  editingSchool: null,
  editingUnified: null,
  showSuccessPopup: false,
}

const app = document.querySelector<HTMLDivElement>('#app')!
const numberFormat = new Intl.NumberFormat('pt-BR')

function escapeHtml(value: string | number | null | undefined): string {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;')
}

function numberValue(value: FormDataEntryValue | null): number {
  const parsed = Number(value ?? 0)
  return Number.isFinite(parsed) && parsed >= 0 ? Math.floor(parsed) : 0
}

function increase(base: number, current: number): number {
  return Math.max(current - base, 0)
}

function considered2026(base: number, current: number): number {
  return Math.max(base, current)
}

function totalIncrease(row: ComparisonRow): number {
  return increase(row.public2025, row.public2026)
}

function sumRows(rows: Record<string, ComparisonRow>): number {
  return Object.values(rows).reduce((sum, row) => sum + totalIncrease(row), 0)
}

function logoMarkup(className = ''): string {
  return `<img class="brand-logo ${className}" src="/logo-capital.png" alt="Capital Consultoria e Projetos" />`
}

function setNotice(message: string, tone: 'info' | 'success' | 'error' = 'info') {
  state.notice = message
  state.noticeTone = tone
}

function renderWelcome(): string {
  const selectedState = state.estado?.id ?? ''
  const municipalityOptions = state.municipiosLoading
    ? '<option value="">Carregando municípios...</option>'
    : state.municipios.length
      ? `<option value="">Selecione o município</option>${state.municipios.map((municipio) => `<option value="${municipio.id}" ${state.municipioId === municipio.id ? 'selected' : ''}>${escapeHtml(municipio.nome)}</option>`).join('')}`
      : '<option value="">Selecione primeiro o estado</option>'
  return `
    <main class="welcome-page">
      <div class="welcome-orbit orbit-one"></div>
      <div class="welcome-orbit orbit-two"></div>
      <section class="welcome-card">
        <div class="welcome-brand">${logoMarkup('welcome-logo')}</div>
        <div class="welcome-copy">
          <span class="eyebrow">NOVAS TURMAS · SIMEC</span>
          <h1>Vamos organizar os dados do seu município.</h1>
          <p>Uma coleta mais objetiva para transformar as informações da prefeitura em um arquivo pronto para o cadastro.</p>
        </div>
        <form id="municipio-form" class="municipio-form">
          <div class="welcome-fields">
            <label>Estado<select id="estado" name="estado" required><option value="">Selecione o estado</option>${brazilianStates.map((option) => `<option value="${option.id}" ${selectedState === option.id ? 'selected' : ''}>${option.sigla} — ${option.nome}</option>`).join('')}</select></label>
            <label>Município<select id="municipio" name="municipio" required ${state.municipios.length ? '' : 'disabled'}>${municipalityOptions}</select></label>
          </div>
          <button class="button button-primary welcome-submit" type="submit">Começar preenchimento <span aria-hidden="true">↗</span></button>
          <p class="field-hint">Selecione o estado e o município nas listas oficiais.</p>
        </form>
        <div class="welcome-footnote"><span class="mini-check">✓</span> Sem cadastro, sem senha e com envio do relatório ao final.</div>
      </section>
    </main>
  `
}

function renderHeader(): string {
  return `
    <header class="site-header">
      <div class="header-inner">
        <div class="header-brand">${logoMarkup()}</div>
        <div class="header-context">
          <span class="context-label">Município em preenchimento</span>
          <strong>${escapeHtml(state.municipio)}${state.estado ? ` · ${state.estado.sigla}` : ''}</strong>
        </div>
        <button type="button" class="text-button" data-action="change-municipio">Trocar município</button>
      </div>
    </header>
  `
}

function renderStepper(): string {
  const steps = [
    { id: 1, title: 'Base comparativa', subtitle: '2025 × 2026' },
    { id: 2, title: 'Escolas e turmas', subtitle: 'Cadastro essencial' },
    { id: 3, title: 'Unificadas', subtitle: 'Se necessário' },
    { id: 4, title: 'Revisão', subtitle: 'Gerar arquivo' },
  ]
  return `<nav class="stepper" aria-label="Etapas do preenchimento">${steps.map((step) => {
    const isSkipped = step.id === 3 && state.hasUnificada === false
    const status = state.step === step.id ? 'active' : state.step > step.id || isSkipped ? 'done' : ''
    return `<div class="step-item ${status} ${isSkipped ? 'skipped' : ''}">
      <span class="step-number">${state.step > step.id || isSkipped ? '✓' : String(step.id).padStart(2, '0')}</span>
      <span><strong>${step.title}</strong><small>${isSkipped ? 'Não se aplica' : step.subtitle}</small></span>
    </div>`
  }).join('')}</nav>`
}

function renderNotice(): string {
  if (!state.notice) return ''
  return `<div class="notice notice-${state.noticeTone}" role="status"><span>${state.noticeTone === 'error' ? '!' : state.noticeTone === 'success' ? '✓' : 'i'}</span>${escapeHtml(state.notice)}</div>`
}

function comparisonInput(key: string, type: 'matriculas' | 'turmas', field: keyof ComparisonRow): string {
  const row = state[type][key]
  const label = field === 'public2025' ? '2025 Educacenso' : '2026 situação atual'
  return `<input aria-label="${escapeHtml(`${row.label} ${label}`)}" class="number-input comparison-input" type="number" min="0" step="1" inputmode="numeric" data-comparison="${type}" data-row="${key}" data-field="${field}" value="${row[field] as number}" />`
}

function renderComparisonTable(type: 'matriculas' | 'turmas', title: string, helper: string): string {
  const rows = state[type]
  return `
    <section class="data-card comparison-card">
      <div class="section-heading compact">
        <div><span class="section-kicker">${type === 'matriculas' ? 'ENTRADA 01' : 'ENTRADA 02'}</span><h3>${title}</h3></div>
        <p>${helper}</p>
      </div>
      <div class="table-scroll">
        <table class="comparison-table">
          <thead>
            <tr><th>Categoria</th><th>2025 · Educacenso</th><th class="year-divider">2026 · situação atual</th><th>Ampliação<br /><small>considerada</small></th></tr>
          </thead>
          <tbody>${Object.entries(rows).map(([key, row]) => `
            <tr>
              <th>${row.label}</th>
              <td>${comparisonInput(key, type, 'public2025')}</td>
              <td class="year-divider">${comparisonInput(key, type, 'public2026')}</td>
              <td><span class="result-pill">${numberFormat.format(totalIncrease(row))}</span></td>
            </tr>`).join('')}</tbody>
          <tfoot><tr><th>Total ampliado</th><td colspan="2"></td><td><strong>${numberFormat.format(sumRows(rows))}</strong></td></tr></tfoot>
        </table>
      </div>
      <p class="table-footnote">A ampliação considera somente o aumento de 2025 para 2026. Se não houver aumento, o resultado fica zero.</p>
    </section>
  `
}

function renderAmplificationSummary(): string {
  const matriculasCadastradas = allocatedMatriculas()
  const turmasCadastradas = state.escolas.length + state.unificadas.length
  return `<aside class="amplification-summary">
    <div class="summary-topline"><span class="section-kicker">QUADRO DE AMPLIAÇÃO</span><span class="summary-rule">Reduções não entram</span></div>
    <h3>Quantidades para o cadastro</h3>
    <p>Serão consideradas somente as quantidades efetivamente cadastradas nas escolas e turmas.</p>
    <div class="summary-metrics">
      <div><span>Matrículas cadastradas</span><strong>${numberFormat.format(matriculasCadastradas)}</strong></div>
      <div><span>Turmas cadastradas</span><strong>${numberFormat.format(turmasCadastradas)}</strong></div>
    </div>
    <div class="formula-line"><span class="formula-dot"></span> Valores informados no cadastro</div>
  </aside>`
}

function renderBaseStep(): string {
  return `
    <section class="content-intro">
      <span class="eyebrow">ETAPA 01 · BASE COMPARATIVA</span>
      <h1>Compare 2025 com a situação atual.</h1>
      <p>Preencha as quantidades de matrículas e turmas. O quadro ao lado será recalculado na hora e mostrará somente os aumentos.</p>
    </section>
    ${renderNotice()}
    <div class="comparison-layout">
      <div class="comparison-stack">
        ${renderComparisonTable('matriculas', 'Quantidade de matrículas', 'Separe por modalidade e período.')}
        ${renderComparisonTable('turmas', 'Quantidade de turmas', 'Informe também as turmas unificadas, se houver.')}
      </div>
    </div>
    <div class="content-footer"><span class="footer-note"><span class="mini-check">✓</span> Você poderá revisar tudo antes de enviar o relatório.</span><button class="button button-primary" data-action="next">Continuar para escolas <span aria-hidden="true">→</span></button></div>
  `
}

function renderRecord(record: SchoolRecord, unified = false): string {
  return `<article class="record-card">
    <div class="record-index">${unified ? 'UNIFICADA' : 'ESCOLA'} <strong>${record.modalidade}</strong></div>
    <div class="record-main"><h4>${escapeHtml(record.escola)}</h4><p>${escapeHtml(record.endereco)} · INEP ${escapeHtml(record.inep || 'não informado')}</p></div>
    <div class="record-numbers"><span>${numberFormat.format(record.matriculas)} matrículas</span><span>${numberFormat.format(record.especial)} especiais</span></div>
    <div class="record-actions"><button type="button" class="icon-button" data-action="edit-record" data-id="${record.id}" data-unified="${unified}">Editar</button><button type="button" class="icon-button danger" data-action="remove-record" data-id="${record.id}" data-unified="${unified}">Remover</button></div>
  </article>`
}

function renderSchoolForm(unified = false): string {
  const editingId = unified ? state.editingUnified : state.editingSchool
  const record = (unified ? state.unificadas : state.escolas).find((item) => item.id === editingId)
  const prefix = unified ? 'unified' : 'school'
  const registered = record?.cadastrado !== 'Não'
  const blocked = !record && remainingMatriculas() === 0
  return `<form class="record-form" id="${prefix}-form">
    <div class="form-heading"><div><span class="section-kicker">${unified ? 'NOVA TURMA UNIFICADA' : 'NOVO REGISTRO'}</span><h3>${unified ? 'Dados da turma unificada' : 'Dados da escola / turma'}</h3></div><span class="required-note">Campos com * são obrigatórios</span></div>
    ${unified ? '<div class="form-callout"><strong>Turma unificada</strong><span>Cadastre uma linha para cada modalidade atendida na turma unificada.</span></div>' : ''}
    <div class="form-grid">
      <label class="field"><span>Código INEP *</span><input name="inep" required value="${escapeHtml(record?.inep)}" placeholder="8 dígitos" inputmode="numeric" /></label>
      <label class="field"><span>Estabelecimento cadastrado no Censo? *</span><select name="cadastrado" required><option ${registered ? 'selected' : ''}>Sim</option><option ${!registered ? 'selected' : ''}>Não</option></select></label>
      <label class="field field-wide"><span>Nome da escola *</span><input name="escola" required value="${escapeHtml(record?.escola)}" placeholder="Nome completo da escola" /></label>
      <div class="conditional-address ${registered ? 'is-hidden' : ''}" data-address-fields>
        <label class="field"><span>CEP ${registered ? '' : '*'}</span><input name="cep" ${registered ? '' : 'required'} value="${escapeHtml(record?.cep)}" placeholder="00000-000" inputmode="numeric" /></label>
        <label class="field field-wide"><span>Endereço ${registered ? '' : '*'}</span><input name="endereco" ${registered ? '' : 'required'} value="${escapeHtml(record?.endereco)}" placeholder="Rua, número, bairro" /></label>
      </div>
      <label class="field"><span>Modalidade de ensino *</span><select name="modalidade" required><option ${record?.modalidade === 'Creche' || !record ? 'selected' : ''}>Creche</option><option ${record?.modalidade === 'Pré-escola' ? 'selected' : ''}>Pré-escola</option></select></label>
      <label class="field"><span>Localização *</span><select name="localidade" required>${localidades.map((item) => `<option ${(record?.localidade ?? 'Urbana') === item ? 'selected' : ''}>${item}</option>`).join('')}</select></label>
      <label class="field"><span>Período do aluno *</span><select name="periodo" required><option ${record?.periodo !== 'Parcial' ? 'selected' : ''}>Integral</option><option ${record?.periodo === 'Parcial' ? 'selected' : ''}>Parcial</option></select></label>
      <label class="field"><span>Quantidade de matrículas *</span><input name="matriculas" class="school-number-input" required type="number" min="0" step="1" value="${record?.matriculas ?? 0}" inputmode="numeric" /></label>
      <label class="field"><span>Atendimento de Educação Especial</span><input name="especial" class="school-number-input" type="number" min="0" step="1" value="${record?.especial ?? 0}" inputmode="numeric" /></label>
    </div>
    <div class="notice notice-error form-limit" role="alert" data-limit-message ${blocked ? '' : 'hidden'}><span>!</span><div>${blocked ? escapeHtml(noMatriculasMessage) : ''}</div></div>
    <div class="form-actions"><button type="submit" class="button button-secondary" ${blocked ? 'disabled' : ''}>${record ? 'Salvar alterações' : unified ? 'Adicionar turma unificada' : 'Adicionar escola'}</button>${record ? '<button type="button" class="text-button" data-action="cancel-edit" data-unified="' + unified + '">Cancelar edição</button>' : ''}</div>
  </form>`
}

function allocatedMatriculas(): number {
  return [...state.escolas, ...state.unificadas].reduce((total, record) => total + record.matriculas, 0)
}

function remainingMatriculas(): number {
  return Math.max(sumRows(state.matriculas) - allocatedMatriculas(), 0)
}

function excessMatriculas(): number {
  return Math.max(allocatedMatriculas() - sumRows(state.matriculas), 0)
}

function matriculasText(quantity: number): string {
  return `${numberFormat.format(quantity)} ${quantity === 1 ? 'matrícula' : 'matrículas'}`
}

const noMatriculasMessage = 'Não há mais matrículas novas disponíveis. Todas já foram distribuídas nos registros adicionados.'
const noIncreaseMessage = 'Não é possível continuar: não há aumento de matrículas de 2025 para 2026. O cadastro é somente para municípios com matrículas novas. Confira os números informados.'

function excessMessage(): string {
  return `Os registros somam ${matriculasText(excessMatriculas())} a mais do que a ampliação informada. Edite ou remova registros, inclusive de turmas unificadas, ou corrija a base comparativa.`
}

// Retorna a mensagem de bloqueio, ou null se o registro cabe no saldo de matrículas novas.
function limitError(record: SchoolRecord, existing?: SchoolRecord): string | null {
  if (!existing && remainingMatriculas() === 0) return noMatriculasMessage
  // Um registro existente sempre pode ser mantido ou reduzido, para permitir corrigir um excesso.
  if (existing && record.matriculas <= existing.matriculas) return null
  const available = Math.max(sumRows(state.matriculas) - allocatedMatriculas() + (existing?.matriculas ?? 0), 0)
  if (record.matriculas <= available) return null
  return `Quantidade acima do saldo de matrículas novas. O máximo para este registro é ${matriculasText(available)}.`
}

function showLimitMessage(form: HTMLFormElement, message: string): void {
  const box = form.querySelector<HTMLElement>('[data-limit-message]')
  if (!box) return
  box.querySelector('div')!.textContent = message
  box.hidden = !message
}

function turmaSuggestion(): { min: number; max: number } {
  const total = sumRows(state.matriculas)
  if (total <= 0) return { min: 0, max: 0 }
  const min = Math.ceil(total / 18)
  const max = Math.max(min, Math.floor(total / 9))
  return { min, max }
}

function renderAllocationSummary(): string {
  const remaining = remainingMatriculas()
  const suggestion = turmaSuggestion()
  const turmaText = suggestion.min === suggestion.max ? `${suggestion.min} turma${suggestion.min === 1 ? '' : 's'}` : `${suggestion.min} a ${suggestion.max} turmas`
  return `<section class="allocation-summary"><div><span class="section-kicker">ACOMPANHAMENTO DO CADASTRO</span><h3>Distribuição das matrículas</h3></div><div class="allocation-metrics"><div><span>Matrículas restantes</span><strong>${numberFormat.format(remaining)}</strong></div><div><span>Sugestão de turmas</span><strong>${turmaText}</strong><small>9 a 18 alunos por turma</small></div></div></section>`
}

function renderRecordsTable(collection: SchoolRecord[], unified = false): string {
  if (!collection.length) return '<div class="empty-state">Nenhuma escola adicionada ainda. Use o formulário acima para começar.</div>'
  return `<div class="compact-table-scroll"><table class="records-table"><thead><tr><th>Modalidade</th><th>Período</th><th>Escola</th><th>INEP</th><th>Matrículas</th><th>Especiais</th><th>Ações</th></tr></thead><tbody>${collection.map((record) => `<tr><td>${escapeHtml(record.modalidade)}</td><td>${escapeHtml(record.periodo)}</td><td class="school-name-cell">${escapeHtml(record.escola)}</td><td>${escapeHtml(record.inep)}</td><td>${numberFormat.format(record.matriculas)}</td><td>${numberFormat.format(record.especial)}</td><td><button type="button" class="icon-button" data-action="edit-record" data-id="${record.id}" data-unified="${unified}">Editar</button><button type="button" class="icon-button danger" data-action="remove-record" data-id="${record.id}" data-unified="${unified}">Remover</button></td></tr>`).join('')}</tbody></table></div>`
}

function renderSchoolsStep(): string {
  const hasChoice = state.hasUnificada !== null
  return `
    <section class="content-intro">
      <span class="eyebrow">ETAPA 02 · CADASTRO ESSENCIAL</span>
      <h1>Agora, cadastre as escolas.</h1>
    </section>
    ${renderNotice()}
    ${renderSchoolForm(false)}
    ${renderAllocationSummary()}
    <section class="records-section"><div class="section-heading"><div><span class="section-kicker">REGISTROS ADICIONADOS</span><h3>Escolas e turmas comuns</h3></div><span class="count-badge">${state.escolas.length} ${state.escolas.length === 1 ? 'registro' : 'registros'}</span></div>${renderRecordsTable(state.escolas)}</section>
    <section class="unified-question"><div><span class="section-kicker">PRÓXIMA DECISÃO</span><h3>Há turma unificada?</h3><p>Se sim, abriremos uma etapa específica para esses registros.</p></div><div class="choice-group"><label class="choice ${state.hasUnificada === true ? 'selected' : ''}"><input type="radio" name="has-unified" value="sim" ${state.hasUnificada === true ? 'checked' : ''} /> Sim</label><label class="choice ${state.hasUnificada === false ? 'selected' : ''}"><input type="radio" name="has-unified" value="nao" ${state.hasUnificada === false ? 'checked' : ''} /> Não</label></div></section>
    <div class="content-footer"><button class="button button-ghost" data-action="back">← Voltar</button><button class="button button-primary" data-action="next" ${hasChoice ? '' : 'disabled'}>${state.hasUnificada ? 'Continuar para unificadas' : 'Ir para revisão'} <span aria-hidden="true">→</span></button></div>
  `
}

function renderUnifiedStep(): string {
  return `
    <section class="content-intro">
      <span class="eyebrow">ETAPA 03 · TURMAS UNIFICADAS</span>
      <h1>Complete os registros unificados.</h1>
      <p>Esta etapa só aparece porque você indicou que existem turmas unificadas. Repita o cadastro para cada modalidade atendida.</p>
    </section>
    ${renderNotice()}
    ${renderSchoolForm(true)}
    ${renderAllocationSummary()}
    <section class="records-section"><div class="section-heading"><div><span class="section-kicker">REGISTROS ADICIONADOS</span><h3>Turmas unificadas</h3></div><span class="count-badge">${state.unificadas.length} ${state.unificadas.length === 1 ? 'registro' : 'registros'}</span></div>${renderRecordsTable(state.unificadas, true)}</section>
    <div class="content-footer"><button class="button button-ghost" data-action="back">← Voltar</button><button class="button button-primary" data-action="next">Continuar para revisão <span aria-hidden="true">→</span></button></div>
  `
}

function amplificationRows(rows: Record<string, ComparisonRow>, type: 'Matrículas' | 'Turmas'): Array<Array<string | number>> {
  return Object.values(rows).map((row) => [type, row.shortLabel, row.public2025, row.public2026, totalIncrease(row)])
}

function renderReviewStep(): string {
  return `
    <section class="content-intro">
      <span class="eyebrow">ETAPA 04 · CONFERÊNCIA</span>
      <h1>Está tudo pronto para gerar o arquivo.</h1>
      <p>Confira os totais e os registros antes de enviar o relatório.</p>
    </section>
    ${renderNotice()}
    <div class="review-amplification">${renderAmplificationSummary()}</div>
    <div class="download-card"><div class="download-mark">↗</div><div><h3>Enviar relatório</h3></div><button class="button button-primary" data-action="send-report">Enviar relatório <span aria-hidden="true">↗</span></button></div>
    <div class="content-footer"><button class="button button-ghost" data-action="back">← Voltar</button><button class="text-button" data-action="start-over">Começar outro município</button></div>
  `
}

function renderSuccessPopup(): string {
  if (!state.showSuccessPopup) return ''
  return `<div class="success-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="success-modal-title">
    <section class="success-modal">
      <button type="button" class="modal-close" aria-label="Fechar" data-action="close-success-popup">×</button>
      <div class="success-modal-icon">✓</div>
      <span class="section-kicker">RELATÓRIO ENVIADO</span>
      <h2 id="success-modal-title">Parabéns!</h2>
      <p>Muito obrigado, nos informe via whatsapp que o relatório já foi enviado.</p>
      <button type="button" class="button button-primary" data-action="close-success-popup">Fechar</button>
    </section>
  </div>`
}

function renderApp(): void {
  if (!state.started) {
    app.innerHTML = renderWelcome()
    return
  }
  const current = state.step === 1 ? renderBaseStep() : state.step === 2 ? renderSchoolsStep() : state.step === 3 ? renderUnifiedStep() : renderReviewStep()
  app.innerHTML = `${renderHeader()}<div class="app-shell">${renderStepper()}<main class="main-content">${current}</main></div>${renderSuccessPopup()}`
}

function nextStepError(): string | null {
  if (state.step === 1 && sumRows(state.matriculas) === 0) return noIncreaseMessage
  const goesToReview = state.step === 3 || (state.step === 2 && !state.hasUnificada)
  return goesToReview && excessMatriculas() > 0 ? excessMessage() : null
}

function goNext(): void {
  const error = nextStepError()
  if (error) {
    setNotice(error, 'error')
    renderApp()
    window.scrollTo({ top: 0, behavior: 'smooth' })
    return
  }
  if (state.step === 1) state.step = 2
  else if (state.step === 2) state.step = state.hasUnificada ? 3 : 4
  else if (state.step === 3) state.step = 4
  state.notice = ''
  renderApp()
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

function goBack(): void {
  if (state.step === 1) {
    state.started = false
  } else if (state.step === 2) {
    state.step = 1
  } else if (state.step === 3) {
    state.step = 2
  } else if (state.step === 4) {
    state.step = state.hasUnificada ? 3 : 2
  }
  state.notice = ''
  renderApp()
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

function readRecord(form: HTMLFormElement, existing?: SchoolRecord): SchoolRecord {
  const formData = new FormData(form)
  const modalidade = String(formData.get('modalidade')) as Modality
  const periodo = String(formData.get('periodo')) as Periodo
  const localidadeValue = String(formData.get('localidade'))
  const localidade: Localidade = (localidades as readonly string[]).includes(localidadeValue) ? localidadeValue as Localidade : 'Urbana'
  return {
    id: existing?.id ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    modalidade,
    periodo,
    cadastrado: String(formData.get('cadastrado')) === 'Não' ? 'Não' : 'Sim',
    escola: String(formData.get('escola') ?? '').trim(),
    cep: String(formData.get('cep') ?? '').trim(),
    endereco: String(formData.get('endereco') ?? '').trim(),
    inep: String(formData.get('inep') ?? '').trim(),
    localidade,
    matriculas: numberValue(formData.get('matriculas')),
    especial: numberValue(formData.get('especial')),
  }
}

function saveRecord(form: HTMLFormElement, unified: boolean): void {
  const collection = unified ? state.unificadas : state.escolas
  const editingId = unified ? state.editingUnified : state.editingSchool
  const existing = collection.find((item) => item.id === editingId)
  const record = readRecord(form, existing)
  const error = limitError(record, existing)
  if (error) {
    // Sem renderApp(), para não apagar o que já foi digitado.
    showLimitMessage(form, error)
    return
  }
  if (existing) {
    const index = collection.findIndex((item) => item.id === existing.id)
    collection[index] = record
    setNotice('Registro atualizado. Confira a lista antes de avançar.', 'success')
  } else {
    collection.push(record)
    setNotice(unified ? 'Turma unificada adicionada.' : 'Escola adicionada.', 'success')
  }
  if (unified) state.editingUnified = null
  else state.editingSchool = null
  renderApp()
}

function editRecord(id: string, unified: boolean): void {
  if (unified) state.editingUnified = id
  else state.editingSchool = id
  state.notice = ''
  renderApp()
  window.setTimeout(() => document.querySelector('.record-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50)
}

function removeRecord(id: string, unified: boolean): void {
  const collection = unified ? state.unificadas : state.escolas
  const index = collection.findIndex((item) => item.id === id)
  if (index >= 0) {
    collection.splice(index, 1)
    setNotice('Registro removido da coleta.', 'info')
  }
  if (unified) state.editingUnified = null
  else state.editingSchool = null
  renderApp()
}

async function logoAsBase64(): Promise<string> {
  const response = await fetch('/logo-capital.png')
  const buffer = await response.arrayBuffer()
  let binary = ''
  const bytes = new Uint8Array(buffer)
  const chunk = 0x8000
  for (let index = 0; index < bytes.length; index += chunk) {
    binary += String.fromCharCode(...bytes.subarray(index, Math.min(index + chunk, bytes.length)))
  }
  return `data:image/png;base64,${btoa(binary)}`
}

function addPdfHeader(doc: jsPDF, logo: string, title: string, municipio: string): number {
  doc.addImage(logo, 'PNG', 14, 10, 67, 12)
  doc.setTextColor(23, 75, 53)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(17)
  doc.text(title, 14, 34)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(11)
  doc.setTextColor(95, 111, 104)
  doc.text(`Município: ${municipio}`, 14, 41)
  doc.setDrawColor(218, 231, 224)
  doc.line(14, 46, 196, 46)
  return 54
}

function pdfTable(doc: jsPDF, head: string[], body: Array<Array<string | number>>, startY: number, options: Record<string, unknown> = {}): number {
  autoTable(doc, {
    startY,
    head: [head],
    body,
    theme: 'grid',
    styles: { font: 'helvetica', fontSize: 8.5, cellPadding: 4, textColor: [25, 51, 41], lineColor: [220, 231, 224], lineWidth: 0.2 },
    headStyles: { fillColor: [23, 75, 53], textColor: [255, 255, 255], fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [247, 250, 247] },
    ...options,
  })
  return (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY
}

async function sendPdfReport(): Promise<void> {
  setNotice('Gerando e enviando o relatório...', 'info')
  renderApp()
  try {
    const doc = new jsPDF({ unit: 'mm', format: 'a4' })
    const logo = await logoAsBase64()
    let y = addPdfHeader(doc, logo, 'Novas Turmas · SIMEC', state.municipio)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(11)
    doc.setTextColor(23, 75, 53)
    doc.text('Quantidades de matrículas e turmas', 14, y)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8.5)
    doc.setTextColor(95, 111, 104)
    doc.text('Comparativo entre Educacenso 2025 e situação atual de 2026.', 14, y + 5)
    y += 11
    const comparative = [
      ...Object.values(state.matriculas).map((row) => ['Matrículas', row.shortLabel, row.public2025, row.public2026, totalIncrease(row)]),
      ...Object.values(state.turmas).map((row) => ['Turmas', row.shortLabel, row.public2025, row.public2026, totalIncrease(row)]),
    ]
    y = pdfTable(doc, ['Grupo', 'Categoria', '2025 Educacenso', '2026 situação atual', 'Ampliação'], comparative, y, { columnStyles: { 1: { cellWidth: 46 }, 2: { halign: 'right' }, 3: { halign: 'right' }, 4: { halign: 'right' } } }) + 10
    y = pdfTable(doc, ['Matrículas cadastradas', 'Turmas cadastradas'], [[allocatedMatriculas(), state.escolas.length + state.unificadas.length]], y, { columnStyles: { 0: { halign: 'right' }, 1: { halign: 'right' } } }) + 13

    const allRecords = [
      ...state.escolas.map((item) => ({ ...item, tipo: 'Escola / turma' })),
      ...state.unificadas.map((item) => ({ ...item, tipo: 'Turma unificada' })),
    ]
    if (y > 235) { doc.addPage(); y = addPdfHeader(doc, logo, 'Informações para cadastro', state.municipio) }
    else { doc.setFont('helvetica', 'bold'); doc.setTextColor(23, 75, 53); doc.text('Informações para cadastro', 14, y); y += 8 }
    const recordHead = ['Modalidade de ensino', 'Período', 'Estabelecimento cadastrado no Censo?', 'Nome da Escola', 'CEP', 'Endereço', 'Código INEP', 'Localização', 'Quantidade de Matrícula na instituição', 'Atendimento de Educação Especial']
    const recordBody = allRecords.map((record) => [record.modalidade, record.periodo, record.cadastrado, record.escola, record.cadastrado === 'Sim' ? '—' : record.cep, record.cadastrado === 'Sim' ? '—' : record.endereco, record.inep, record.localidade, record.matriculas, record.especial])
    if (recordBody.length) {
      pdfTable(doc, recordHead, recordBody, y, { styles: { fontSize: 6.4, cellPadding: 2.4 }, columnStyles: { 0: { cellWidth: 16 }, 1: { cellWidth: 14 }, 2: { cellWidth: 21 }, 3: { cellWidth: 24 }, 4: { cellWidth: 13 }, 5: { cellWidth: 25 }, 6: { cellWidth: 14 }, 7: { cellWidth: 17 }, 8: { cellWidth: 20 }, 9: { cellWidth: 18 } } })
    } else {
      doc.setFont('helvetica', 'normal'); doc.setTextColor(95, 111, 104); doc.text('Nenhuma escola ou turma foi informada.', 14, y + 6)
    }
    const safeName = state.municipio.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '') || 'municipio'
    const dataUri = doc.output('datauristring')
    const pdfBase64 = dataUri.split(',')[1] ?? ''
    const response = await fetch('/api/send-report', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ municipio: state.municipio, filename: `Novas-Turmas-${safeName}.pdf`, pdfBase64 }),
    })
    const result = await response.json().catch(() => ({})) as { error?: string }
    if (!response.ok) throw new Error(result.error || 'Não foi possível enviar o relatório.')
    setNotice('Relatório enviado com sucesso.', 'success')
    state.showSuccessPopup = true
  } catch (error) {
    console.error(error)
    setNotice(error instanceof Error ? error.message : 'Não foi possível enviar o relatório. Tente novamente.', 'error')
  }
  renderApp()
}

document.addEventListener('submit', (event) => {
  event.preventDefault()
  const form = event.target as HTMLFormElement
  if (form.id === 'municipio-form') {
    const formData = new FormData(form)
    const municipioId = Number(formData.get('municipio'))
    const municipio = state.municipios.find((item) => item.id === municipioId)
    const selectedState = brazilianStates.find((item) => item.id === Number(formData.get('estado')))
    if (!municipio || !selectedState) return
    state.municipio = municipio.nome
    state.municipioId = municipio.id
    state.estado = selectedState
    state.started = true
    state.step = 1
    state.notice = ''
    renderApp()
    return
  }
  if (form.id === 'school-form') saveRecord(form, false)
  if (form.id === 'unified-form') saveRecord(form, true)
})

document.addEventListener('focusin', (event) => {
  const input = event.target as HTMLInputElement
  if (input.matches('.comparison-input, .school-number-input') && input.value === '0') input.value = ''
})

document.addEventListener('focusout', (event) => {
  const input = event.target as HTMLInputElement
  if (input.matches('.comparison-input, .school-number-input') && input.value.trim() === '') input.value = '0'
})

document.addEventListener('input', (event) => {
  const input = event.target as HTMLInputElement
  if (input.matches('.record-form [name="matriculas"]')) {
    const form = input.form!
    if (!form.querySelector<HTMLButtonElement>('[type="submit"]')!.disabled) showLimitMessage(form, '')
    return
  }
  if (!input.matches('[data-comparison]')) return
  const type = input.dataset.comparison as 'matriculas' | 'turmas'
  const row = input.dataset.row!
  const field = input.dataset.field as keyof ComparisonRow
  state[type][row][field] = numberValue(input.value) as never
  if (state.notice && sumRows(state.matriculas) > 0) {
    state.notice = ''
    document.querySelector('.main-content > .notice')?.remove()
  }
  const changedCell = input.closest('td')
  const tableRow = input.closest('tr')
  if (changedCell && tableRow) {
    const result = tableRow.querySelector<HTMLElement>('.result-pill')
    if (result) result.textContent = numberFormat.format(totalIncrease(state[type][row]))
  }
  const summaryValue = document.querySelector<HTMLElement>('.summary-metrics div:first-child strong')
  const summaryTurmas = document.querySelector<HTMLElement>('.summary-metrics div:nth-child(2) strong')
  if (summaryValue) summaryValue.textContent = numberFormat.format(sumRows(state.matriculas))
  if (summaryTurmas) summaryTurmas.textContent = numberFormat.format(sumRows(state.turmas))
})

document.addEventListener('change', (event) => {
  const target = event.target as HTMLInputElement | HTMLSelectElement
  if (target.name === 'estado') {
    const selected = brazilianStates.find((item) => item.id === Number(target.value))
    state.estado = selected ?? null
    state.municipio = ''
    state.municipioId = null
    state.municipios = []
    if (selected) {
      state.municipiosLoading = true
      renderApp()
      fetch(`https://servicodados.ibge.gov.br/api/v1/localidades/estados/${selected.id}/municipios`)
        .then((response) => response.ok ? response.json() as Promise<Municipality[]> : Promise.reject(new Error('Falha ao carregar municípios')))
        .then((municipios) => {
          if (state.estado?.id !== selected.id) return
          state.municipios = municipios.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
          state.municipiosLoading = false
          renderApp()
        })
        .catch(() => {
          state.municipiosLoading = false
          setNotice('Não foi possível carregar a lista de municípios. Selecione o estado novamente.', 'error')
          renderApp()
        })
    } else {
      state.municipiosLoading = false
      renderApp()
    }
    return
  }
  if (target.name === 'has-unified') {
    state.hasUnificada = target.value === 'sim'
    renderApp()
  }
  if (target.name === 'cadastrado') {
    const form = target.closest('form')
    const addressFields = form?.querySelector<HTMLElement>('[data-address-fields]')
    const registered = target.value === 'Sim'
    if (addressFields) {
      addressFields.classList.toggle('is-hidden', registered)
      addressFields.querySelectorAll<HTMLInputElement>('input').forEach((input) => {
        input.required = !registered
      })
    }
  }
})

document.addEventListener('click', (event) => {
  const target = (event.target as HTMLElement).closest<HTMLElement>('[data-action]')
  if (!target) return
  const action = target.dataset.action
  if (action === 'next') goNext()
  if (action === 'back') goBack()
  if (action === 'change-municipio' || action === 'start-over') {
    state.started = false
    state.municipio = ''
    state.municipioId = null
    state.estado = null
    state.municipios = []
    state.step = 1
    state.hasUnificada = null
    state.escolas = []
    state.unificadas = []
    state.notice = ''
    state.showSuccessPopup = false
    renderApp()
  }
  if (action === 'edit-record') editRecord(target.dataset.id!, target.dataset.unified === 'true')
  if (action === 'remove-record') removeRecord(target.dataset.id!, target.dataset.unified === 'true')
  if (action === 'cancel-edit') {
    if (target.dataset.unified === 'true') state.editingUnified = null
    else state.editingSchool = null
    renderApp()
  }
  if (action === 'send-report') void sendPdfReport()
  if (action === 'close-success-popup') {
    state.showSuccessPopup = false
    renderApp()
  }
})

renderApp()
