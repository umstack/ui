import { mount as mountSvelte, unmount as unmountSvelte } from 'svelte'
import { getContentLocale } from './i18n'
import { clear, el } from './ui'

function mountAsync(
  container: HTMLElement,
  loader: () => Promise<() => void>,
): () => void {
  let disposed = false
  let cleanup: (() => void) | undefined
  const uk = getContentLocale() === 'uk'
  clear(container)
  const host = el('div', { style: 'width: 100%; max-width: 44rem;' })
  host.textContent = uk ? 'Завантаження живого прикладу…' : 'Loading live demo…'
  container.append(host)

  void loader().then(
    (dispose) => {
      if (disposed) {
        dispose()
        return
      }
      cleanup = dispose
    },
    (error) => {
      if (disposed) return
      host.textContent = uk
        ? `Не вдалося завантажити демо: ${error instanceof Error ? error.message : String(error)}`
        : `Could not load demo: ${error instanceof Error ? error.message : String(error)}`
    },
  )

  return () => {
    disposed = true
    cleanup?.()
    cleanup = undefined
  }
}

export function nextjsGuidePreview(container: HTMLElement): () => void {
  return mountAsync(container, async () => {
    const { mountReactFrameworkDemo } = await import('./react-frameworks-examples')
    const host = el('div', { style: 'width: 100%; max-width: 44rem;' })
    clear(container)
    container.append(host)
    return mountReactFrameworkDemo(host, 'nextjs')
  })
}

export function nuxtModulePreview(container: HTMLElement): () => void {
  return mountAsync(container, async () => {
    const { mountVueNuxtDemo } = await import('./vue-frameworks-examples')
    const host = el('div', { style: 'width: 100%; max-width: 44rem;' })
    clear(container)
    container.append(host)
    return mountVueNuxtDemo(host)
  })
}

export function sveltekitGuidePreview(container: HTMLElement): () => void {
  return mountAsync(container, async () => {
    const { default: SvelteFrameworksExample } = await import('./SvelteFrameworksExample.svelte')
    const host = el('div', { style: 'width: 100%; max-width: 44rem;' })
    clear(container)
    container.append(host)
    const instance = mountSvelte(SvelteFrameworksExample, {
      target: host,
      props: { uk: getContentLocale() === 'uk' },
    })
    return () => {
      void unmountSvelte(instance)
    }
  })
}

export function angularNgAddPreview(container: HTMLElement): () => void {
  const uk = getContentLocale() === 'uk'
  clear(container)

  let project = 'web'
  let theme: 'system' | 'light' | 'dark' = 'system'
  let skipCss = false
  let skipPackageJson = false

  const root = el('div', { style: 'display: grid; gap: 1rem; width: 100%; max-width: 44rem;' })
  const cmdPre = el('pre', { tabindex: '0', style: 'margin: 0; overflow: auto;' })
  const cmdCode = el('code', null)
  cmdPre.append(cmdCode)

  const diffPre = el('pre', { tabindex: '0', style: 'margin: 0; overflow: auto;' })
  const diffCode = el('code', null)
  diffPre.append(diffCode)

  const controls = el('div', { style: 'display: flex; flex-wrap: wrap; gap: 0.75rem; align-items: end;' })

  const projectInput = document.createElement('um-input')
  projectInput.setAttribute('label', uk ? 'Проєкт (--project)' : 'Project (--project)')
  projectInput.setAttribute('value', project)
  projectInput.addEventListener('um-value-change', (event) => {
    project = (event as CustomEvent<{ value: string }>).detail.value.trim() || 'web'
    render()
  })

  const themeSelect = document.createElement('um-select')
  themeSelect.setAttribute('label', uk ? 'Тема (--theme)' : 'Theme (--theme)')
  themeSelect.setAttribute('value', theme)
  themeSelect.setAttribute('options', JSON.stringify([
    { value: 'system', label: uk ? 'Системна (system)' : 'System' },
    { value: 'light', label: uk ? 'Світла (light)' : 'Light' },
    { value: 'dark', label: uk ? 'Темна (dark)' : 'Dark' },
  ]))
  themeSelect.addEventListener('um-selection-change', (event) => {
    const val = (event as CustomEvent<{ value: string }>).detail.value
    if (val === 'system' || val === 'light' || val === 'dark') {
      theme = val
      render()
    }
  })

  const skipCssBox = document.createElement('um-checkbox')
  skipCssBox.textContent = '--skip-css'
  skipCssBox.addEventListener('um-value-change', (event) => {
    skipCss = Boolean((event as CustomEvent<{ checked: boolean }>).detail.checked)
    render()
  })

  const skipPkgBox = document.createElement('um-checkbox')
  skipPkgBox.textContent = '--skip-package-json'
  skipPkgBox.addEventListener('um-value-change', (event) => {
    skipPackageJson = Boolean((event as CustomEvent<{ checked: boolean }>).detail.checked)
    render()
  })

  controls.append(projectInput, themeSelect, skipCssBox, skipPkgBox)

  const statusAlert = document.createElement('um-alert')
  statusAlert.setAttribute('color', 'primary')

  function render() {
    const flags: string[] = []
    if (project !== 'web') flags.push(`--project=${project}`)
    if (theme !== 'system') flags.push(`--theme=${theme}`)
    if (skipCss) flags.push('--skip-css')
    if (skipPackageJson) flags.push('--skip-package-json')
    cmdCode.textContent = `ng add @umstack/angular${flags.length ? ` ${flags.join(' ')}` : ''}`

    const lines: string[] = []
    if (!skipPackageJson) {
      lines.push('// package.json', '  "dependencies": { "@umstack/core": "^0.1.0" }')
    }
    if (!skipCss) {
      lines.push(
        '',
        `// angular.json -> projects.${project}.architect.build.options.styles`,
        '  "node_modules/@umstack/core/dist/index.css"',
      )
    }
    if (theme !== 'system') {
      lines.push('', '// src/index.html', `  <html lang="en" data-theme="${theme}">`)
    }
    if (lines.length === 0) {
      lines.push(uk ? '// Жодних змін файлів (усі кроки пропущено)' : '// No file edits (all schematic steps skipped)')
    }
    diffCode.textContent = lines.join('\n').trim()
    statusAlert.setAttribute(
      'title',
      uk
        ? `Схематика @umstack/angular налаштує проєкт «${project}» без NgModule та CUSTOM_ELEMENTS_SCHEMA.`
        : `The @umstack/angular schematic configures "${project}" with standalone components — no NgModule or CUSTOM_ELEMENTS_SCHEMA required.`,
    )
  }

  render()
  root.append(controls, cmdPre, diffPre, statusAlert)
  container.append(root)
  return () => clear(container)
}

export function aspnetRazorGuidePreview(container: HTMLElement): () => void {
  const uk = getContentLocale() === 'uk'
  clear(container)

  const wrapper = el('div', { style: 'width: 100%; max-width: 44rem;' })
  wrapper.innerHTML = `
    <um-card>
      <um-card-header>
        <strong>${uk ? 'Симулятор ASP.NET Core Razor Pages (POST + ModelState)' : 'ASP.NET Core Razor Pages Simulator (POST + ModelState)'}</strong>
      </um-card-header>
      <um-card-body>
        <form id="razor-demo-form" method="post" novalidate style="display: grid; gap: 0.875rem;">
          <input type="hidden" name="__RequestVerificationToken" value="CfDJ8-demo-antiforgery-token" />
          <um-input name="FullName" label="${uk ? 'Повне імʼя' : 'Full name'}" placeholder="${uk ? 'Олена Коваль' : 'Olena Koval'}" required></um-input>
          <um-input name="Email" type="email" label="Email" placeholder="olena@example.ua" required></um-input>
          <um-select name="Faculty" label="${uk ? 'Факультет' : 'Faculty'}" value="cs" options='${JSON.stringify(
            uk
              ? [{ value: 'cs', label: 'Компʼютерні науки' }, { value: 'math', label: 'Математика' }, { value: 'law', label: 'Право' }]
              : [{ value: 'cs', label: 'Computer Science' }, { value: 'math', label: 'Mathematics' }, { value: 'law', label: 'Law' }],
          )}'></um-select>
          <um-textarea name="Notes" label="${uk ? 'Примітка' : 'Notes'}" placeholder="${uk ? 'Необовʼязковий коментар' : 'Optional committee note'}"></um-textarea>
          <um-checkbox name="AcceptedTerms" value="true" required>${uk ? 'Підтверджую достовірність даних' : 'I confirm the application details are accurate'}</um-checkbox>
          <div style="display: flex; gap: 0.75rem;">
            <um-button type="submit" color="primary" name="intent" value="submit">${uk ? 'Надіслати POST' : 'Submit POST'}</um-button>
            <um-button type="reset" variant="bordered">${uk ? 'Скинути' : 'Reset'}</um-button>
          </div>
          <div id="razor-demo-status" aria-live="polite"></div>
        </form>
      </um-card-body>
    </um-card>
  `
  container.append(wrapper)

  const form = wrapper.querySelector<HTMLFormElement>('#razor-demo-form')!
  const status = wrapper.querySelector<HTMLDivElement>('#razor-demo-status')!
  const nameField = form.querySelector('um-input[name="FullName"]')!
  const emailField = form.querySelector('um-input[name="Email"]')!

  const onSubmit = (event: SubmitEvent) => {
    event.preventDefault()
    const data = Object.fromEntries(new FormData(form, event.submitter).entries())
    const fullName = String(data.FullName ?? '').trim()
    const email = String(data.Email ?? '').trim()
    const accepted = data.AcceptedTerms === 'true'

    const nameErr = fullName.length < 2 ? (uk ? 'Вкажіть повне імʼя (ModelState).' : 'Full name is required (ModelState).') : ''
    const emailErr = !email.includes('@') ? (uk ? 'Введіть коректний email (ModelState).' : 'Enter a valid email address (ModelState).') : ''

    if (nameErr) {
      nameField.setAttribute('validation-state', 'invalid')
      nameField.setAttribute('error-message', nameErr)
    } else {
      nameField.removeAttribute('validation-state')
      nameField.removeAttribute('error-message')
    }

    if (emailErr) {
      emailField.setAttribute('validation-state', 'invalid')
      emailField.setAttribute('error-message', emailErr)
    } else {
      emailField.removeAttribute('validation-state')
      emailField.removeAttribute('error-message')
    }

    if (nameErr || emailErr || !accepted) {
      const msg = !accepted && !nameErr && !emailErr
        ? (uk ? 'Потрібна згода перед надсиланням.' : 'Please confirm the policy before submitting.')
        : (uk ? 'Сервер повернув return Page() із помилками ModelState.' : 'Server returned Page() with ModelState validation errors.')
      status.replaceChildren(el('um-alert', { color: 'danger', title: msg }))
      return
    }

    status.replaceChildren(
      el('um-alert', { color: 'success', title: uk ? 'Request.Form прийнято на сервері' : 'Request.Form accepted by Razor PageModel' }),
      el('pre', { tabindex: '0', style: 'margin: 0.5rem 0 0; overflow: auto;' }, el('code', null, JSON.stringify(data, null, 2))),
    )
  }

  const onReset = () => {
    for (const field of [nameField, emailField]) {
      field.removeAttribute('validation-state')
      field.removeAttribute('error-message')
    }
    status.replaceChildren()
  }

  form.addEventListener('submit', onSubmit)
  form.addEventListener('reset', onReset)
  return () => {
    form.removeEventListener('submit', onSubmit)
    form.removeEventListener('reset', onReset)
    clear(container)
  }
}

export function astroGuidePreview(container: HTMLElement): () => void {
  const uk = getContentLocale() === 'uk'
  clear(container)

  const wrapper = el('div', { style: 'display: grid; gap: 1rem; width: 100%; max-width: 44rem;' })
  const staticCard = el('section', { className: 'card', 'data-radius': 'lg' },
    el('div', { className: 'card-header' }, el('strong', null, uk ? 'Astro 7 статичний HTML + <um-alert>' : 'Astro 7 Static HTML + <um-alert>')),
    el('div', { className: 'card-body', style: 'display: grid; gap: 0.75rem;' },
      el('p', { style: 'margin: 0;' }, uk
        ? 'Ця картка не потребує коду фреймворку. В Astro форма React нижче завантажується, коли потрапляє в поле зору.'
        : 'This card needs no framework code. In Astro, the React form below loads when it scrolls into view.'),
      el('um-alert', {
        color: 'primary',
        title: uk ? 'Вебкомпонент um-alert працює напряму в розмітці .astro' : 'Zero-framework um-alert rendered directly in .astro markup',
      }),
    ),
  )

  const islandHost = el('div', { className: 'card', 'data-radius': 'lg', style: 'padding: 1rem;' })
  wrapper.append(staticCard, islandHost)
  container.append(wrapper)

  let disposed = false
  let cleanup: (() => void) | undefined
  void import('./react-frameworks-examples').then(({ mountReactFrameworkDemo }) => {
    if (disposed) return
    cleanup = mountReactFrameworkDemo(islandHost, 'astro-island')
  })

  return () => {
    disposed = true
    cleanup?.()
    clear(container)
  }
}

export function cdnStandalonePreview(container: HTMLElement): () => void {
  const uk = getContentLocale() === 'uk'
  clear(container)

  const wrapper = el('div', { style: 'display: grid; gap: 1rem; width: 100%; max-width: 44rem;' })
  let withNonce = false
  const snippetCode = el('code', null)
  const snippetPre = el('pre', { tabindex: '0', style: 'margin: 0; overflow: auto;' }, snippetCode)
  const nonceToggle = document.createElement('um-checkbox')
  nonceToggle.textContent = uk ? 'Додати CSP nonce до <script>' : 'Include CSP nonce on <script>'

  const updateSnippet = () => {
    const nonce = withNonce ? ' nonce="your-csp-nonce"' : ''
    snippetCode.textContent =
      `<script defer${nonce}\n` +
      `  src="https://cdn.jsdelivr.net/npm/@umstack/web@0.1.0/dist/umstack.cdn.js"\n` +
      `  integrity="sha384-…" crossorigin="anonymous"></script>`
  }
  nonceToggle.addEventListener('um-value-change', (event) => {
    withNonce = Boolean((event as CustomEvent<{ checked: boolean }>).detail.checked)
    updateSnippet()
  })
  updateSnippet()

  const card = el('div', null)
  card.innerHTML = `
    <um-card>
      <um-card-header>
        <strong>${uk ? 'Звичайна HTML-сторінка з одним файлом' : 'Plain HTML Page with One-File Bundle'}</strong>
      </um-card-header>
      <um-card-body>
        <form id="cdn-demo-form" style="display: grid; gap: 0.875rem;">
          <um-input name="name" label="${uk ? 'Імʼя' : 'Full name'}" value="${uk ? 'Ірина Бондар' : 'Iryna Bondar'}" required></um-input>
          <um-select name="topic" label="${uk ? 'Тема' : 'Topic'}" value="components" options='${JSON.stringify(
            uk
              ? [{ value: 'docs', label: 'Документація' }, { value: 'components', label: 'Компоненти' }]
              : [{ value: 'docs', label: 'Documentation' }, { value: 'components', label: 'Components' }],
          )}'></um-select>
          <um-checkbox name="subscribe" value="yes" checked>${uk ? 'Повідомляти про релізи' : 'Send release announcements'}</um-checkbox>
          <div style="display: flex; gap: 0.75rem;">
            <um-button type="submit" color="primary" name="intent" value="send">${uk ? 'Надіслати' : 'Send'}</um-button>
            <um-button type="reset" variant="bordered">${uk ? 'Скинути' : 'Reset'}</um-button>
          </div>
          <output id="cdn-demo-output" aria-live="polite"></output>
        </form>
      </um-card-body>
    </um-card>
  `

  wrapper.append(nonceToggle, snippetPre, card)
  container.append(wrapper)

  const form = card.querySelector<HTMLFormElement>('#cdn-demo-form')!
  const output = card.querySelector<HTMLOutputElement>('#cdn-demo-output')!
  const onSubmit = (event: SubmitEvent) => {
    event.preventDefault()
    const payload = Object.fromEntries(new FormData(form, event.submitter).entries())
    output.textContent = JSON.stringify(payload)
  }
  const onReset = () => { output.textContent = '' }
  form.addEventListener('submit', onSubmit)
  form.addEventListener('reset', onReset)

  return () => {
    form.removeEventListener('submit', onSubmit)
    form.removeEventListener('reset', onReset)
    clear(container)
  }
}

export function tanstackFormRecipePreview(container: HTMLElement): () => void {
  return mountAsync(container, async () => {
    const { mountReactFrameworkDemo } = await import('./react-frameworks-examples')
    const host = el('div', { style: 'width: 100%; max-width: 44rem;' })
    clear(container)
    container.append(host)
    return mountReactFrameworkDemo(host, 'tanstack-form')
  })
}

export function angularSignalFormsRecipePreview(container: HTMLElement): () => void {
  return mountAsync(container, async () => {
    const { mountAngularSignalFormsDemo } = await import('./angular-frameworks-examples')
    const host = el('div', { style: 'width: 100%; max-width: 44rem;' })
    clear(container)
    container.append(host)
    return mountAngularSignalFormsDemo(host)
  })
}

export function htmlFormParticipationPreview(container: HTMLElement): () => void {
  const uk = getContentLocale() === 'uk'
  clear(container)

  const wrapper = el('div', { style: 'display: grid; gap: 1rem; width: 100%; max-width: 44rem;' })
  wrapper.innerHTML = `
    <form id="plain-html-inspector" style="display: grid; gap: 0.875rem;">
      <um-input name="student" label="${uk ? 'Студент (обовʼязкове)' : 'Student (required)'}" value="${uk ? 'Марія Коваленко' : 'Maria Kovalenko'}" required></um-input>
      <um-select name="faculty" label="${uk ? 'Факультет' : 'Faculty'}" value="cs" options='${JSON.stringify(
        uk
          ? [{ value: 'cs', label: 'Інформатика' }, { value: 'math', label: 'Математика' }]
          : [{ value: 'cs', label: 'Computer Science' }, { value: 'math', label: 'Mathematics' }],
      )}'></um-select>
      <um-number-input name="credits" label="${uk ? 'Кредити' : 'Credits'}" min="1" max="30" value="6"></um-number-input>
      <um-switch name="notifications" value="yes" checked>${uk ? 'Сповіщення про розклад' : 'Schedule notifications'}</um-switch>
      <um-input name="readonlyCode" label="${uk ? 'Код групи (readonly — надсилається)' : 'Group code (readonly — submitted)'}" value="CS-2026" readonly></um-input>
      <um-input name="disabledNote" label="${uk ? 'Архів (disabled — не надсилається)' : 'Archive (disabled — omitted)'}" value="ignored" disabled></um-input>
      <div style="display: flex; flex-wrap: wrap; gap: 0.75rem;">
        <um-button type="submit" color="primary" name="intent" value="save">${uk ? 'Перевірити FormData' : 'Inspect FormData'}</um-button>
        <um-button type="reset" variant="bordered">${uk ? 'Скинути форму' : 'Reset form'}</um-button>
        <um-button id="inject-error-btn" type="button" variant="flat" color="warning">${uk ? 'Показати серверну помилку' : 'Toggle server error'}</um-button>
      </div>
      <div id="inspector-output" aria-live="polite"></div>
    </form>
  `
  container.append(wrapper)

  const form = wrapper.querySelector<HTMLFormElement>('#plain-html-inspector')!
  const output = wrapper.querySelector<HTMLDivElement>('#inspector-output')!
  const studentField = form.querySelector('um-input[name="student"]')!
  const errorBtn = form.querySelector('#inject-error-btn')!
  let injectedError = false

  const renderSnapshot = (submitter?: HTMLElement | null) => {
    const valid = form.checkValidity()
    const payload = Object.fromEntries(new FormData(form, submitter ?? undefined).entries())
    output.replaceChildren(
      el('um-alert', {
        color: valid ? 'success' : 'danger',
        title: valid
          ? (uk ? 'form.checkValidity() === true' : 'form.checkValidity() === true')
          : (uk ? 'form.checkValidity() === false — заповніть обовʼязкові поля' : 'form.checkValidity() === false — complete required fields'),
      }),
      el('pre', { tabindex: '0', style: 'margin: 0.5rem 0 0; overflow: auto;' }, el('code', null, JSON.stringify(payload, null, 2))),
    )
  }

  const onSubmit = (event: SubmitEvent) => {
    event.preventDefault()
    renderSnapshot(event.submitter)
  }

  const onReset = () => {
    injectedError = false
    studentField.removeAttribute('validation-state')
    studentField.removeAttribute('error-message')
    queueMicrotask(() => renderSnapshot())
  }

  const onToggleError = () => {
    injectedError = !injectedError
    if (injectedError) {
      studentField.setAttribute('validation-state', 'invalid')
      studentField.setAttribute('error-message', uk ? 'Серверна помилка: запис уже існує.' : 'Server error: record already exists.')
    } else {
      studentField.removeAttribute('validation-state')
      studentField.removeAttribute('error-message')
    }
  }

  form.addEventListener('submit', onSubmit)
  form.addEventListener('reset', onReset)
  errorBtn.addEventListener('click', onToggleError)
  renderSnapshot()

  return () => {
    form.removeEventListener('submit', onSubmit)
    form.removeEventListener('reset', onReset)
    errorBtn.removeEventListener('click', onToggleError)
    clear(container)
  }
}
