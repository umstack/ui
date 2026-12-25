import type { LoadScreen, ScreenLocale } from '../screen'

export type AuthStep = 'signin' | 'signup' | 'forgot' | 'code' | 'password' | 'done'
export type AuthField = 'name' | 'email' | 'password' | 'repeat' | 'code'

/** A sample account. Ask your server in `submitAuth` instead: no password or code belongs in the page. */
export interface AuthData {
  email: string
  password: string
  code: string
}

export interface AuthState {
  step: AuthStep
  /** The step that asked for the code. */
  from: 'signin' | 'signup' | 'forgot'
  values: Record<AuthField, string>
  errors: Partial<Record<AuthField, string>>
  /** An answer about the whole form. It never says which part was wrong. */
  formError: string
  message: string
}

export const authTexts = {
  en: {
    title: 'Your account',
    subtitle: 'Sign in to follow your courses.',
    emptyTitle: 'Accounts are not open yet',
    emptyText: 'Registration for this course starts soon.',
    steps: {
      signin: { title: 'Sign in', text: 'Use the email of your account.', submit: 'Sign in' },
      signup: { title: 'Create an account', text: 'We will send a code to check your email.', submit: 'Create account' },
      forgot: { title: 'Reset your password', text: 'If this address has an account, we will send a code to it.', submit: 'Send the code' },
      code: { title: 'Check your email', text: 'Enter the 6 digits from our message. You can paste them.', submit: 'Confirm' },
      password: { title: 'Choose a new password', text: 'You will use it from the next sign-in.', submit: 'Save password' },
      done: { title: 'You are signed in', text: 'Your courses are ready.', submit: 'Sign out' },
    },
    links: { signin: 'Back to sign in', signup: 'Create an account', forgot: 'Forgot your password?' },
    fields: { name: 'Full name', email: 'Email', password: 'Password', newPassword: 'New password', repeat: 'Repeat the password', code: 'Code from the message' },
    passwordHint: 'At least 8 characters.',
    errors: {
      name: 'Enter your name.',
      email: 'Enter an email such as name@example.com.',
      password: 'Enter your password.',
      newPassword: 'Use at least 8 characters.',
      repeat: 'The passwords are not the same.',
      code: 'Enter all 6 digits.',
    },
    wrongAccount: 'The email or password is not correct. Check both and try again.',
    wrongCode: 'This code is not correct or has expired.',
    passwordChanged: 'Your password was changed. Sign in with the new one.',
    signedOut: 'You signed out.',
    sample: (data: AuthData) => `Sample account: ${data.email}, password ${data.password}, code ${data.code}. Nothing is sent or stored.`,
  },
  uk: {
    title: 'Ваш обліковий запис',
    subtitle: 'Увійдіть, щоб бачити свої курси.',
    emptyTitle: 'Реєстрацію ще не відкрито',
    emptyText: 'Реєстрація на цей курс незабаром почнеться.',
    steps: {
      signin: { title: 'Вхід', text: 'Вкажіть пошту свого облікового запису.', submit: 'Увійти' },
      signup: { title: 'Новий обліковий запис', text: 'Ми надішлемо код, щоб перевірити вашу пошту.', submit: 'Створити' },
      forgot: { title: 'Відновлення пароля', text: 'Якщо для цієї адреси є обліковий запис, ми надішлемо на неї код.', submit: 'Надіслати код' },
      code: { title: 'Перевірте пошту', text: 'Введіть 6 цифр із нашого листа. Їх можна вставити.', submit: 'Підтвердити' },
      password: { title: 'Новий пароль', text: 'Він знадобиться під час наступного входу.', submit: 'Зберегти пароль' },
      done: { title: 'Ви увійшли', text: 'Ваші курси вже доступні.', submit: 'Вийти' },
    },
    links: { signin: 'Повернутися до входу', signup: 'Створити обліковий запис', forgot: 'Забули пароль?' },
    fields: { name: 'Ім’я та прізвище', email: 'Електронна пошта', password: 'Пароль', newPassword: 'Новий пароль', repeat: 'Повторіть пароль', code: 'Код із листа' },
    passwordHint: 'Щонайменше 8 символів.',
    errors: {
      name: 'Вкажіть своє ім’я.',
      email: 'Введіть адресу на зразок name@example.com.',
      password: 'Введіть пароль.',
      newPassword: 'Потрібно щонайменше 8 символів.',
      repeat: 'Паролі не збігаються.',
      code: 'Введіть усі 6 цифр.',
    },
    wrongAccount: 'Неправильна пошта або пароль. Перевірте обидва поля та спробуйте ще раз.',
    wrongCode: 'Код неправильний або вже не діє.',
    passwordChanged: 'Пароль змінено. Увійдіть із новим паролем.',
    signedOut: 'Ви вийшли з облікового запису.',
    sample: (data: AuthData) => `Приклад: ${data.email}, пароль ${data.password}, код ${data.code}. Дані нікуди не надсилаються й не зберігаються.`,
  },
} satisfies Record<ScreenLocale, object>

export const sampleAuth: AuthData = { email: 'olena@example.com', password: 'atlas-2026', code: '246810' }

export const loadAuth: LoadScreen<AuthData> = async () => ({ status: 'ready', data: sampleAuth })

export interface AuthInput {
  name: AuthField
  label: string
  type: 'text' | 'email' | 'password' | 'tel'
  autocomplete: string
  hint?: string
}

/** The fields and links of a step. The `autocomplete` values let password managers and phones fill them in. */
export function authForm(step: AuthStep, locale: ScreenLocale): { fields: AuthInput[]; links: { step: 'signin' | 'signup' | 'forgot'; label: string }[] } {
  const { fields, links, passwordHint } = authTexts[locale]
  const email: AuthInput = { name: 'email', label: fields.email, type: 'email', autocomplete: 'username' }
  const link = (to: 'signin' | 'signup' | 'forgot') => ({ step: to, label: links[to] })
  switch (step) {
    case 'signin':
      return {
        fields: [email, { name: 'password', label: fields.password, type: 'password', autocomplete: 'current-password' }],
        links: [link('forgot'), link('signup')],
      }
    case 'signup':
      return {
        fields: [
          { name: 'name', label: fields.name, type: 'text', autocomplete: 'name' },
          email,
          { name: 'password', label: fields.password, type: 'password', autocomplete: 'new-password', hint: passwordHint },
        ],
        links: [link('signin')],
      }
    case 'forgot':
      return { fields: [email], links: [link('signin')] }
    case 'code':
      // `tel` opens the number keys on a phone and, unlike `number`, keeps a leading zero.
      return { fields: [{ name: 'code', label: fields.code, type: 'tel', autocomplete: 'one-time-code' }], links: [link('signin')] }
    case 'password':
      return {
        fields: [
          { name: 'password', label: fields.newPassword, type: 'password', autocomplete: 'new-password', hint: passwordHint },
          { name: 'repeat', label: fields.repeat, type: 'password', autocomplete: 'new-password' },
        ],
        links: [],
      }
    case 'done':
      return { fields: [], links: [] }
  }
}

export function startAuth(): AuthState {
  return {
    step: 'signin',
    from: 'signin',
    values: { name: '', email: '', password: '', repeat: '', code: '' },
    errors: {},
    formError: '',
    message: '',
  }
}

export function changeAuth(state: AuthState, field: AuthField, value: string): AuthState {
  return { ...state, values: { ...state.values, [field]: value }, errors: { ...state.errors, [field]: undefined }, formError: '' }
}

/** Opens a step. Passwords and codes never travel to the next one. */
export function goToAuth(state: AuthState, step: AuthStep, message = ''): AuthState {
  return {
    ...state,
    step,
    from: step === 'signin' || step === 'signup' || step === 'forgot' ? step : state.from,
    values: { ...state.values, password: '', repeat: '', code: '' },
    errors: {},
    formError: '',
    message,
  }
}

/** Checks the open step and moves on, or explains what to correct. */
export function submitAuth(state: AuthState, data: AuthData, locale: ScreenLocale): AuthState {
  const texts = authTexts[locale]
  const { step, from, values } = state
  const isNew = step === 'signup' || step === 'password'
  const code = values.code.replace(/[\s-]/g, '')
  const problems: Record<AuthField, string | false> = {
    name: !values.name.trim() && texts.errors.name,
    email: !/^\S+@\S+\.\S+$/.test(values.email.trim()) && texts.errors.email,
    // Signing in must not reveal the password rules, so it only asks for a value.
    password: isNew ? values.password.length < 8 && texts.errors.newPassword : !values.password && texts.errors.password,
    repeat: values.repeat !== values.password && texts.errors.repeat,
    code: !/^\d{6}$/.test(code) && texts.errors.code,
  }
  const errors: AuthState['errors'] = {}
  for (const { name } of authForm(step, locale).fields) {
    const problem = problems[name]
    if (problem) errors[name] = problem
  }
  if (Object.keys(errors).length > 0) return { ...state, errors, formError: '', message: '' }

  switch (step) {
    case 'signin':
      if (values.email.trim().toLowerCase() !== data.email || values.password !== data.password) {
        return { ...state, values: { ...values, password: '' }, formError: texts.wrongAccount, message: '' }
      }
      return goToAuth(state, 'code')
    // Both go to the code step for any address, so nobody can find out who has an account.
    case 'signup':
    case 'forgot':
      return goToAuth(state, 'code')
    case 'code':
      if (code !== data.code) return { ...state, formError: texts.wrongCode, message: '' }
      return goToAuth(state, from === 'forgot' ? 'password' : 'done')
    case 'password':
      return goToAuth(state, 'signin', texts.passwordChanged)
    case 'done':
      return goToAuth(startAuth(), 'signin', texts.signedOut)
  }
}

/** What to focus after a submit or a link: the first wrong field, or the heading of the new step. */
export function authFocus(previous: AuthState, next: AuthState): string {
  if (next.step !== previous.step) return '[data-focus]'
  return next.formError ? 'input[name="password"], input[name="code"]' : 'input[aria-invalid="true"]'
}
