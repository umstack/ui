export type MathNode =
  | { kind: 'mrow'; children: MathNode[] }
  | { kind: 'mi'; text: string; variant?: 'normal' | 'bold' | 'italic' }
  | { kind: 'mn'; text: string }
  | { kind: 'mo'; text: string; stretchy?: boolean; fence?: boolean }
  | { kind: 'mtext'; text: string }
  | { kind: 'mspace'; width: string }
  | { kind: 'mfrac'; numerator: MathNode; denominator: MathNode; linethickness?: string }
  | { kind: 'msqrt'; content: MathNode }
  | { kind: 'mroot'; base: MathNode; index: MathNode }
  | { kind: 'msup'; base: MathNode; sup: MathNode }
  | { kind: 'msub'; base: MathNode; sub: MathNode }
  | { kind: 'msubsup'; base: MathNode; sub: MathNode; sup: MathNode }
  | { kind: 'mover'; base: MathNode; over: MathNode }
  | { kind: 'munder'; base: MathNode; under: MathNode }
  | { kind: 'munderover'; base: MathNode; under: MathNode; over: MathNode }
  | { kind: 'mtable'; rows: MathNode[][] }

export type FormulaParseResult =
  | { ok: true; root: MathNode; spoken: string }
  | { ok: false; error: string; position: number }

export interface FormulaParseOptions {
  /** Maximum characters accepted. Defaults to 10,000. */
  maxLength?: number
  /** Maximum nesting depth. Defaults to 32. */
  maxDepth?: number
}

const DEFAULT_MAX_LENGTH = 10_000
const DEFAULT_MAX_DEPTH = 32

const GREEK: Record<string, [string, string]> = {
  alpha: ['α', 'alpha'], beta: ['β', 'beta'], gamma: ['γ', 'gamma'], delta: ['δ', 'delta'],
  epsilon: ['ϵ', 'epsilon'], varepsilon: ['ε', 'epsilon'], zeta: ['ζ', 'zeta'], eta: ['η', 'eta'],
  theta: ['θ', 'theta'], vartheta: ['ϑ', 'theta'], iota: ['ι', 'iota'], kappa: ['κ', 'kappa'],
  lambda: ['λ', 'lambda'], mu: ['μ', 'mu'], nu: ['ν', 'nu'], xi: ['ξ', 'xi'],
  pi: ['π', 'pi'], varpi: ['ϖ', 'pi'], rho: ['ρ', 'rho'], sigma: ['σ', 'sigma'],
  tau: ['τ', 'tau'], upsilon: ['υ', 'upsilon'], phi: ['ϕ', 'phi'], varphi: ['φ', 'phi'],
  chi: ['χ', 'chi'], psi: ['ψ', 'psi'], omega: ['ω', 'omega'],
  Gamma: ['Γ', 'Gamma'], Delta: ['Δ', 'Delta'], Theta: ['Θ', 'Theta'], Lambda: ['Λ', 'Lambda'],
  Xi: ['Ξ', 'Xi'], Pi: ['Π', 'Pi'], Sigma: ['Σ', 'Sigma'], Phi: ['Φ', 'Phi'],
  Psi: ['Ψ', 'Psi'], Omega: ['Ω', 'Omega'],
}

const OPERATORS: Record<string, [string, string]> = {
  pm: ['±', 'plus or minus'], mp: ['∓', 'minus or plus'], times: ['×', 'times'],
  div: ['÷', 'divided by'], cdot: ['·', 'times'], ast: ['∗', 'asterisk'], star: ['⋆', 'star'],
  neq: ['≠', 'not equal to'], ne: ['≠', 'not equal to'],
  le: ['≤', 'less than or equal to'], leq: ['≤', 'less than or equal to'],
  ge: ['≥', 'greater than or equal to'], geq: ['≥', 'greater than or equal to'],
  approx: ['≈', 'approximately equal to'], equiv: ['≡', 'equivalent to'], sim: ['∼', 'similar to'],
  simeq: ['≃', 'similar or equal to'], cong: ['≅', 'congruent to'], propto: ['∝', 'proportional to'],
  in: ['∈', 'in'], notin: ['∉', 'not in'], subset: ['⊂', 'subset of'], subseteq: ['⊆', 'subset or equal to'],
  supset: ['⊃', 'superset of'], supseteq: ['⊇', 'superset or equal to'],
  cup: ['∪', 'union'], cap: ['∩', 'intersection'], setminus: ['∖', 'set minus'],
  emptyset: ['∅', 'empty set'], varnothing: ['∅', 'empty set'],
  infty: ['∞', 'infinity'], partial: ['∂', 'partial'], nabla: ['∇', 'nabla'],
  forall: ['∀', 'for all'], exists: ['∃', 'there exists'], neg: ['¬', 'not'],
  land: ['∧', 'and'], lor: ['∨', 'or'],
  to: ['→', 'to'], rightarrow: ['→', 'right arrow'], leftarrow: ['←', 'left arrow'],
  leftrightarrow: ['↔', 'left right arrow'], Rightarrow: ['⇒', 'implies'],
  Leftarrow: ['⇐', 'implied by'], Leftrightarrow: ['⇔', 'if and only if'], mapsto: ['↦', 'maps to'],
  ldots: ['…', 'ellipsis'], cdots: ['⋯', 'centered ellipsis'], dots: ['…', 'ellipsis'],
  degree: ['°', 'degrees'], prime: ['′', 'prime'],
  langle: ['⟨', 'left angle'], rangle: ['⟩', 'right angle'],
  lfloor: ['⌊', 'left floor'], rfloor: ['⌋', 'right floor'],
  lceil: ['⌈', 'left ceiling'], rceil: ['⌉', 'right ceiling'],
}

const BIG_OPERATORS: Record<string, [string, string]> = {
  sum: ['∑', 'sum'],
  prod: ['∏', 'product'],
  int: ['∫', 'integral'],
  iint: ['∬', 'double integral'],
  oint: ['∮', 'contour integral'],
  bigcup: ['⋃', 'union'],
  bigcap: ['⋂', 'intersection'],
  lim: ['lim', 'limit'],
}

const FUNCTIONS = /*#__PURE__*/ new Set([
  'sin', 'cos', 'tan', 'cot', 'sec', 'csc', 'arcsin', 'arccos', 'arctan',
  'sinh', 'cosh', 'tanh', 'log', 'ln', 'exp', 'det', 'dim', 'gcd', 'max', 'min', 'sup', 'inf', 'arg', 'mod', 'Pr',
])

const ACCENTS: Record<string, string> = {
  hat: '^',
  bar: '¯',
  vec: '→',
  tilde: '~',
  dot: '˙',
  ddot: '¨',
  overline: '¯',
  widehat: '^',
}

const SPACES: Record<string, string> = {
  ',': '0.167em',
  ';': '0.278em',
  ':': '0.222em',
  '!': '-0.167em',
  quad: '1em',
  qquad: '2em',
  ' ': '0.25em',
}

const DELIMITERS: Record<string, string> = {
  '(': '(', ')': ')', '[': '[', ']': ']', '|': '|', '.': '',
  '{': '{', '}': '}',
  lbrace: '{', rbrace: '}', langle: '⟨', rangle: '⟩',
  lfloor: '⌊', rfloor: '⌋', lceil: '⌈', rceil: '⌉', vert: '|', Vert: '‖',
}

const MATRIX_FENCES: Record<string, [string, string] | undefined> = {
  matrix: undefined,
  pmatrix: ['(', ')'],
  bmatrix: ['[', ']'],
  Bmatrix: ['{', '}'],
  vmatrix: ['|', '|'],
  Vmatrix: ['‖', '‖'],
  cases: ['{', ''],
}

const BLOCKED_COMMANDS = /*#__PURE__*/ new Set(['href', 'url', 'htmlClass', 'htmlId', 'htmlStyle', 'htmlData', 'style', 'class', 'cssId'])

class FormulaError extends Error {
  constructor(message: string, readonly position: number) {
    super(message)
  }
}

class FormulaParser {
  private pos = 0
  private depth = 0

  constructor(private readonly input: string, private readonly maxDepth: number) {}

  parse(): MathNode {
    const nodes = this.parseSequence()
    if (this.pos < this.input.length) {
      throw new FormulaError(`Unexpected token "${this.input[this.pos]}"`, this.pos)
    }
    return nodes.length === 1 ? nodes[0]! : { kind: 'mrow', children: nodes }
  }

  private skipSpaces(): void {
    while (this.pos < this.input.length && /\s/.test(this.input[this.pos]!)) this.pos++
  }

  private peek(): string | undefined {
    return this.input[this.pos]
  }

  private enter(): void {
    this.depth++
    if (this.depth > this.maxDepth) throw new FormulaError('Formula nesting is too deep', this.pos)
  }

  private leave(): void {
    this.depth--
  }

  private readCommandName(): string {
    const start = this.pos
    if (this.pos >= this.input.length) return ''
    const first = this.input[this.pos]!
    if (/[a-zA-Z]/.test(first)) {
      while (this.pos < this.input.length && /[a-zA-Z]/.test(this.input[this.pos]!)) this.pos++
      return this.input.slice(start, this.pos)
    }
    this.pos++
    return first
  }

  private parseSequence(stopAt?: Set<string>): MathNode[] {
    const nodes: MathNode[] = []
    while (this.pos < this.input.length) {
      this.skipSpaces()
      if (this.pos >= this.input.length) break
      const ch = this.peek()!
      if (stopAt?.has(ch)) break
      if (ch === '}') break
      if (ch === '\\') {
        const saved = this.pos
        this.pos++
        const cmd = this.readCommandName()
        if (stopAt?.has(`\\${cmd}`)) {
          this.pos = saved
          break
        }
        this.pos = saved
      }
      nodes.push(this.parseScripted())
    }
    return nodes
  }

  private parseScripted(): MathNode {
    let base = this.parseAtom()
    let sub: MathNode | undefined
    let sup: MathNode | undefined

    while (this.pos < this.input.length) {
      this.skipSpaces()
      const ch = this.peek()
      if (ch === '_' && !sub) {
        this.pos++
        sub = this.parseGroupOrAtom()
      } else if (ch === '^' && !sup) {
        this.pos++
        sup = this.parseGroupOrAtom()
      } else if (ch === "'") {
        let primes = ''
        while (this.peek() === "'") { primes += '′'; this.pos++ }
        const primeNode: MathNode = { kind: 'mo', text: primes }
        sup = sup ? { kind: 'mrow', children: [sup, primeNode] } : primeNode
      } else {
        break
      }
    }

    const isLimitOp = base.kind === 'mo' && (base.text === '∑' || base.text === '∏' || base.text === '⋃' || base.text === '⋂' || base.text === 'lim')
    if (sub && sup) {
      return isLimitOp
        ? { kind: 'munderover', base, under: sub, over: sup }
        : { kind: 'msubsup', base, sub, sup }
    }
    if (sub) return isLimitOp ? { kind: 'munder', base, under: sub } : { kind: 'msub', base, sub }
    if (sup) return isLimitOp ? { kind: 'mover', base, over: sup } : { kind: 'msup', base, sup }
    return base
  }

  private parseGroupOrAtom(): MathNode {
    this.skipSpaces()
    if (this.pos >= this.input.length) {
      throw new FormulaError('Missing expected argument', this.pos)
    }
    return this.parseAtom()
  }

  private parseRequiredGroup(): MathNode {
    this.skipSpaces()
    if (this.peek() === '{') return this.parseBracedGroup()
    if (this.pos >= this.input.length) throw new FormulaError('Missing required argument', this.pos)
    return this.parseAtom()
  }

  private parseBracedGroup(): MathNode {
    const openPos = this.pos
    this.pos++ // skip {
    this.enter()
    const children = this.parseSequence()
    this.leave()
    if (this.peek() !== '}') throw new FormulaError('Unclosed "{"', openPos)
    this.pos++
    return children.length === 1 ? children[0]! : { kind: 'mrow', children }
  }

  private parseRawBraceText(): string {
    this.skipSpaces()
    if (this.peek() !== '{') throw new FormulaError('Expected "{"', this.pos)
    const openPos = this.pos
    this.pos++
    let depth = 1
    let text = ''
    while (this.pos < this.input.length && depth > 0) {
      const ch = this.input[this.pos++]!
      if (ch === '{') { depth++; text += ch }
      else if (ch === '}') {
        depth--
        if (depth > 0) text += ch
      } else {
        text += ch
      }
    }
    if (depth !== 0) throw new FormulaError('Unclosed "{"', openPos)
    return text
  }

  private readDelimiter(): string {
    this.skipSpaces()
    const ch = this.peek()
    if (!ch) throw new FormulaError('Expected delimiter', this.pos)
    if (ch === '\\') {
      const pos = this.pos
      this.pos++
      const name = this.readCommandName()
      const mapped = DELIMITERS[name]
      if (mapped === undefined) throw new FormulaError(`Unsupported delimiter "\\${name}"`, pos)
      return mapped
    }
    const mapped = DELIMITERS[ch]
    if (mapped === undefined) throw new FormulaError(`Unsupported delimiter "${ch}"`, this.pos)
    this.pos++
    return mapped
  }

  private parseAtom(): MathNode {
    this.skipSpaces()
    if (this.pos >= this.input.length) throw new FormulaError('Unexpected end of formula', this.pos)
    const ch = this.peek()!

    if (ch === '{') return this.parseBracedGroup()
    if (ch === '}') throw new FormulaError('Unexpected "}"', this.pos)

    if (ch === '\\') {
      const cmdPos = this.pos
      this.pos++
      const cmd = this.readCommandName()
      return this.parseCommand(cmd, cmdPos)
    }

    // Number (digits and optional decimal point)
    if (/[0-9]/.test(ch)) {
      const start = this.pos
      while (this.pos < this.input.length && /[0-9]/.test(this.input[this.pos]!)) this.pos++
      if (this.peek() === '.' && this.pos + 1 < this.input.length && /[0-9]/.test(this.input[this.pos + 1]!)) {
        this.pos++
        while (this.pos < this.input.length && /[0-9]/.test(this.input[this.pos]!)) this.pos++
      }
      return { kind: 'mn', text: this.input.slice(start, this.pos) }
    }

    // Letter (single math identifier)
    if (/\p{L}/u.test(ch)) {
      this.pos++
      return { kind: 'mi', text: ch }
    }

    // Standard operators and punctuation
    this.pos++
    if (ch === '-') return { kind: 'mo', text: '−' }
    if ('()[]|'.includes(ch)) return { kind: 'mo', text: ch, fence: true }
    return { kind: 'mo', text: ch }
  }

  private parseCommand(cmd: string, cmdPos: number): MathNode {
    if (BLOCKED_COMMANDS.has(cmd)) {
      throw new FormulaError(`Command "\\${cmd}" is not allowed`, cmdPos)
    }

    if (cmd === 'frac' || cmd === 'dfrac' || cmd === 'tfrac') {
      this.enter()
      const numerator = this.parseRequiredGroup()
      const denominator = this.parseRequiredGroup()
      this.leave()
      return { kind: 'mfrac', numerator, denominator }
    }

    if (cmd === 'binom') {
      this.enter()
      const numerator = this.parseRequiredGroup()
      const denominator = this.parseRequiredGroup()
      this.leave()
      return {
        kind: 'mrow',
        children: [
          { kind: 'mo', text: '(', stretchy: true, fence: true },
          { kind: 'mfrac', numerator, denominator, linethickness: '0' },
          { kind: 'mo', text: ')', stretchy: true, fence: true },
        ],
      }
    }

    if (cmd === 'sqrt') {
      this.enter()
      this.skipSpaces()
      let index: MathNode | undefined
      if (this.peek() === '[') {
        const open = this.pos++
        const nodes = this.parseSequence(new Set([']']))
        if (this.peek() !== ']') throw new FormulaError('Unclosed "[" in \\sqrt', open)
        this.pos++
        index = nodes.length === 1 ? nodes[0]! : { kind: 'mrow', children: nodes }
      }
      const content = this.parseRequiredGroup()
      this.leave()
      return index ? { kind: 'mroot', base: content, index } : { kind: 'msqrt', content }
    }

    if (cmd === 'text') {
      return { kind: 'mtext', text: this.parseRawBraceText() }
    }

    if (cmd === 'mathrm' || cmd === 'mathbf' || cmd === 'mathit') {
      const variant = cmd === 'mathbf' ? 'bold' : cmd === 'mathit' ? 'italic' : 'normal'
      return { kind: 'mi', text: this.parseRawBraceText(), variant }
    }

    if (cmd in ACCENTS) {
      this.enter()
      const base = this.parseRequiredGroup()
      this.leave()
      return { kind: 'mover', base, over: { kind: 'mo', text: ACCENTS[cmd]!, stretchy: cmd === 'overline' || cmd === 'widehat' } }
    }

    if (cmd === 'underline') {
      this.enter()
      const base = this.parseRequiredGroup()
      this.leave()
      return { kind: 'munder', base, under: { kind: 'mo', text: '_', stretchy: true } }
    }

    if (cmd === 'left') {
      this.enter()
      const openDelim = this.readDelimiter()
      const inner = this.parseSequence(new Set(['\\right']))
      this.skipSpaces()
      if (!this.input.startsWith('\\right', this.pos)) {
        throw new FormulaError('Missing matching \\right', cmdPos)
      }
      this.pos += 6
      const closeDelim = this.readDelimiter()
      this.leave()
      const children: MathNode[] = []
      if (openDelim) children.push({ kind: 'mo', text: openDelim, stretchy: true, fence: true })
      children.push(...inner)
      if (closeDelim) children.push({ kind: 'mo', text: closeDelim, stretchy: true, fence: true })
      return { kind: 'mrow', children }
    }

    if (cmd === 'begin') {
      const env = this.parseRawBraceText().trim()
      if (!(env in MATRIX_FENCES)) {
        throw new FormulaError(`Unsupported environment "${env}"`, cmdPos)
      }
      return this.parseEnvironment(env, cmdPos)
    }

    if (cmd in SPACES) {
      return { kind: 'mspace', width: SPACES[cmd]! }
    }

    if (cmd === '{' || cmd === '}' || cmd === '%' || cmd === '&' || cmd === '#' || cmd === '_') {
      return { kind: 'mo', text: cmd }
    }

    if (cmd in GREEK) {
      return { kind: 'mi', text: GREEK[cmd]![0] }
    }

    if (cmd in BIG_OPERATORS) {
      return { kind: 'mo', text: BIG_OPERATORS[cmd]![0] }
    }

    if (cmd in OPERATORS) {
      return { kind: 'mo', text: OPERATORS[cmd]![0] }
    }

    if (FUNCTIONS.has(cmd)) {
      return { kind: 'mi', text: cmd, variant: 'normal' }
    }

    // Unknown command: safely treat as literal text rather than executing or dropping it.
    return { kind: 'mtext', text: `\\${cmd}` }
  }

  private parseEnvironment(env: string, startPos: number): MathNode {
    this.enter()
    const rows: MathNode[][] = []
    let currentRow: MathNode[] = []
    const stops = new Set(['&', '\\\\', '\\end'])

    while (this.pos < this.input.length) {
      const cellNodes = this.parseSequence(stops)
      currentRow.push(cellNodes.length === 1 ? cellNodes[0]! : { kind: 'mrow', children: cellNodes })
      this.skipSpaces()
      if (this.peek() === '&') {
        this.pos++
        continue
      }
      if (this.input.startsWith('\\\\', this.pos)) {
        this.pos += 2
        rows.push(currentRow)
        currentRow = []
        continue
      }
      if (this.input.startsWith('\\end', this.pos)) {
        this.pos += 4
        const closeEnv = this.parseRawBraceText().trim()
        if (closeEnv !== env) {
          throw new FormulaError(`Expected \\end{${env}}, found \\end{${closeEnv}}`, this.pos)
        }
        rows.push(currentRow)
        this.leave()
        const table: MathNode = { kind: 'mtable', rows }
        const fences = MATRIX_FENCES[env]
        if (!fences) return table
        const children: MathNode[] = []
        if (fences[0]) children.push({ kind: 'mo', text: fences[0], stretchy: true, fence: true })
        children.push(table)
        if (fences[1]) children.push({ kind: 'mo', text: fences[1], stretchy: true, fence: true })
        return { kind: 'mrow', children }
      }
      break
    }
    throw new FormulaError(`Missing \\end{${env}}`, startPos)
  }
}

let spokenSymbolsCache: Map<string, string> | undefined
function getSpokenSymbols(): Map<string, string> {
  if (!spokenSymbolsCache) {
    spokenSymbolsCache = new Map<string, string>([
      ...Object.values(GREEK),
      ...Object.values(OPERATORS),
      ...Object.values(BIG_OPERATORS),
      ['−', 'minus'],
      ['+', 'plus'],
      ['=', 'equals'],
    ])
  }
  return spokenSymbolsCache
}

/** Generates a readable spoken description of a parsed formula for assistive technology. */
export function formulaToSpokenText(node: MathNode): string {
  switch (node.kind) {
    case 'mrow':
      return node.children.map(formulaToSpokenText).filter(Boolean).join(' ')
    case 'mi':
    case 'mn':
    case 'mtext':
      return getSpokenSymbols().get(node.text) ?? node.text
    case 'mo':
      return getSpokenSymbols().get(node.text) ?? node.text
    case 'mspace':
      return ''
    case 'mfrac':
      return node.linethickness === '0'
        ? `${formulaToSpokenText(node.numerator)} choose ${formulaToSpokenText(node.denominator)}`
        : `${formulaToSpokenText(node.numerator)} over ${formulaToSpokenText(node.denominator)}`
    case 'msqrt':
      return `square root of ${formulaToSpokenText(node.content)}`
    case 'mroot':
      return `${formulaToSpokenText(node.index)} root of ${formulaToSpokenText(node.base)}`
    case 'msup':
      return `${formulaToSpokenText(node.base)} to the power of ${formulaToSpokenText(node.sup)}`
    case 'msub':
      return `${formulaToSpokenText(node.base)} sub ${formulaToSpokenText(node.sub)}`
    case 'msubsup':
      return `${formulaToSpokenText(node.base)} sub ${formulaToSpokenText(node.sub)} to the power of ${formulaToSpokenText(node.sup)}`
    case 'mover':
      return `${formulaToSpokenText(node.base)} over ${formulaToSpokenText(node.over)}`
    case 'munder':
      return `${formulaToSpokenText(node.base)} under ${formulaToSpokenText(node.under)}`
    case 'munderover':
      return `${formulaToSpokenText(node.base)} from ${formulaToSpokenText(node.under)} to ${formulaToSpokenText(node.over)}`
    case 'mtable':
      return node.rows.map(row => row.map(formulaToSpokenText).join(', ')).join('; ')
  }
}

/** Parses an untrusted LaTeX math expression into a safe MathML AST. */
export function parseFormula(source: string, options: FormulaParseOptions = {}): FormulaParseResult {
  const maxLength = options.maxLength ?? DEFAULT_MAX_LENGTH
  const maxDepth = options.maxDepth ?? DEFAULT_MAX_DEPTH
  const trimmed = source.trim()
  if (trimmed.length > maxLength) {
    return { ok: false, error: `Formula exceeds the ${maxLength.toLocaleString('en-US')} character limit`, position: maxLength }
  }
  if (!trimmed) {
    return { ok: true, root: { kind: 'mrow', children: [] }, spoken: '' }
  }
  try {
    const parser = new FormulaParser(trimmed, maxDepth)
    const root = parser.parse()
    return { ok: true, root, spoken: formulaToSpokenText(root).replace(/\s+/g, ' ').trim() }
  } catch (err) {
    if (err instanceof FormulaError) {
      return { ok: false, error: err.message, position: err.position }
    }
    return { ok: false, error: 'Invalid formula syntax', position: 0 }
  }
}
