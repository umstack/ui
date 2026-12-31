export type ErrorMessageIssueCode =
  | 'empty'
  | 'too-long'
  | 'error-code'
  | 'jargon'
  | 'no-guidance'

export interface ErrorMessageIssue {
  code: ErrorMessageIssueCode
  detail: string
}

export interface ErrorMessageCheck {
  ok: boolean
  issues: ErrorMessageIssue[]
}

const maxErrorLength = 180

const errorCodePattern = /\b(?:ERR_[A-Z0-9_]+|E_[A-Z0-9_]+|HTTP\s*[45]\d\d|[45]\d\d\s+[A-Z][a-z]+|[A-Z]{2,}_[A-Z0-9_]{2,})\b/

const jargonPattern = /\b(?:regex|regexp|null|undefined|nan|syntax error|schema|exception|stack trace|boolean|integer|string|array|object|payload|deserialize|parse error|validation failed|constraint|invalid token|typeerror)\b/i

const bareDeadEndPattern = /^(?:invalid(?:\s+(?:input|value|selection|field|format|entry|data))?|not valid|error|failed|bad request|wrong(?:\s+(?:value|input|format))?|something went wrong|an error occurred|required|missing(?:\s+value)?)\.?$/i

/** An instruction at the start of a sentence or clause, or a limit that says what is accepted. */
const instructionPattern = /(?:^|[.:;,!?–—]\s+|\b(?:please|then|and|or)\s+)(?:add|allow|answer|ask|change|check|choose|close|compare|complete|connect|contact|copy|correct|download|draw|enter|fill|keep|make|move|open|paste|pick|press|reload|remove|replace|save|select|send|set|shorten|sign|start|try|turn|type|upload|use|wait|write)\b(?!\s+(?:failed|not)\b)|\bmust be (?:on|at|between|before|after|under|over)\b/i
/** Ukrainian instructions are recognized by the ending of the imperative: «Введіть», «Скопіюйте», «Перевірте». */
const ukrainianInstructionPattern = /(?:^|[.:;,!?–—]\s+|(?<!\p{L})(?:потім|і|й|та|або)\s+)\p{L}+(?:іть|їть|йте|ьте|рте|жте|вте)(?:ся|сь)?(?!\p{L})/iu

/** Build a plain-language error message that states what is wrong and how to fix it. */
export function formatErrorMessage(problem: string, fix?: string): string {
  const cleanProblem = problem.trim().replace(/\s+/g, ' ')
  const cleanFix = fix?.trim().replace(/\s+/g, ' ') ?? ''
  if (!cleanProblem && !cleanFix) return ''
  if (!cleanProblem) return ensureSentence(cleanFix)
  if (!cleanFix) return ensureSentence(cleanProblem)
  if (cleanProblem.toLowerCase().includes(cleanFix.replace(/[.!?]+$/, '').toLowerCase())) {
    return ensureSentence(cleanProblem)
  }
  return `${ensureSentence(cleanProblem)} ${ensureSentence(cleanFix)}`
}

function ensureSentence(text: string): string {
  return /[.!?…]$/.test(text) ? text : `${text}.`
}

/**
 * Check whether an English or Ukrainian error text is plain, concise, and helpful:
 * it must say what is wrong or what to do, and contain an instruction such as "Choose another date".
 */
export function checkErrorMessage(message: string): ErrorMessageCheck {
  const text = message.trim().replace(/\s+/g, ' ')
  const issues: ErrorMessageIssue[] = []
  if (!text) {
    issues.push({ code: 'empty', detail: 'Error message is empty.' })
    return { ok: false, issues }
  }
  if (text.length > maxErrorLength) {
    issues.push({
      code: 'too-long',
      detail: `Error message is ${text.length} characters; keep it at or under ${maxErrorLength}.`,
    })
  }
  const codeMatch = errorCodePattern.exec(text)
  if (codeMatch) {
    issues.push({
      code: 'error-code',
      detail: `Avoid raw error codes such as "${codeMatch[0]}". Explain the problem in plain words.`,
    })
  }
  const jargonMatch = jargonPattern.exec(text)
  if (jargonMatch) {
    issues.push({
      code: 'jargon',
      detail: `Avoid technical jargon ("${jargonMatch[0]}"). Use plain words the person recognizes.`,
    })
  }
  if (bareDeadEndPattern.test(text) || !(instructionPattern.test(text) || ukrainianInstructionPattern.test(text))) {
    issues.push({
      code: 'no-guidance',
      detail: 'Explain what is wrong and tell the person how to fix it.',
    })
  }
  return { ok: issues.length === 0, issues }
}
