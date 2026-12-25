import assert from 'node:assert/strict'
import { cp, mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'

const { JSDOM } = createRequire(new URL('../packages/web/package.json', import.meta.url))('jsdom')

async function request(url, options) {
  const response = await fetch(url, { redirect: 'manual', ...options })
  return { status: response.status, headers: response.headers, document: new JSDOM(await response.text()).window.document }
}

async function openPage(url) {
  const answer = await request(url)
  assert.equal(answer.status, 200, `GET ${url} answered ${answer.status}`)
  return answer
}

const selectedValue = (document, name) => document.querySelector(`select[name="${name}"]`)?.value

/** Every file under a folder whose name ends with one of the extensions, joined into one text. */
async function readAll(directory, ...extensions) {
  const files = (await readdir(directory, { recursive: true })).filter(file => extensions.some(extension => file.endsWith(extension)))
  assert.ok(files.length, `${directory} has no ${extensions.join(' or ')} files`)
  return (await Promise.all(files.map(file => readFile(join(directory, file), 'utf8')))).join('\n')
}

async function until(condition, description) {
  for (let attempt = 0; attempt < 250; attempt++) {
    if (condition()) return
    await new Promise(resolve => setTimeout(resolve, 20))
  }
  assert.fail(`The built page never showed ${description}`)
}

/** Runs the built script of a client-only application in jsdom, then sends its registration form wrong and right. */
async function useBuiltRegistrationForm(htmlFile) {
  const html = await readFile(htmlFile, 'utf8')
  const source = html.match(/<script[^>]+src="\/?([^"]+\.js)"/)?.[1]
  assert.ok(source, `${htmlFile} loads no script`)
  const code = await readFile(join(dirname(htmlFile), source), 'utf8')
  assert.doesNotMatch(code, /^\s*import[\s{*"']/, 'The build has more than one chunk, which this check cannot run')

  const { window } = new JSDOM(html, { runScripts: 'outside-only', pretendToBeVisual: true, url: 'http://localhost/' })
  const { document } = window
  const text = () => document.body.textContent
  const type = (selector, value) => {
    const field = document.querySelector(selector)
    Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set.call(field, value)
    field.dispatchEvent(new window.Event('input', { bubbles: true }))
  }
  const press = label => [...document.querySelectorAll('button')].find(button => button.textContent.trim() === label).click()
  const submit = () => document.querySelector('button[type="submit"]').click()
  const nameError = /at least 2 characters|Full name is required/
  try {
    window.eval(`(() => {${code}\n})()`)
    await until(() => document.querySelector('button[type="submit"]'), 'its form')
    assert.doesNotMatch(text(), nameError)

    submit()
    await until(() => nameError.test(text()), 'the error of the empty name')
    assert.equal(document.querySelector('input[type="email"]').getAttribute('aria-invalid'), 'true')
    assert.doesNotMatch(text(), /Saved/)

    press('Reset')
    await until(() => !nameError.test(text()), 'the form without errors after a reset')

    type('input[type="text"], input:not([type])', 'Олена Коваль')
    type('input[type="email"]', 'olena@example.ua')
    document.querySelector('input[type="checkbox"]').click()
    submit()
    await until(() => text().includes('Saved Олена Коваль (olena@example.ua'), 'the saved values')
  } finally {
    window.close()
  }
}

/**
 * How each folder in examples/ is built, started and checked. `proves` is the sentence the command prints,
 * so it must name only what `build` and `visit` really do.
 */
export const recipes = {
  nextjs: {
    proves: '"next build" passed; the server sent the card and the form, and no browser script holds the server component',
    build: ({ run }) => run('npm', ['run', 'build']),
    start: port => ['node_modules/.bin/next', 'start', '-H', '127.0.0.1', '-p', String(port)],
    async visit(url, { cwd }) {
      const { document } = await openPage(url)
      assert.match(document.querySelector('.card .chip').textContent, /Autumn 2026/)
      assert.ok(document.querySelector('input[name="studentName"]'))
      assert.equal(selectedValue(document, 'course'), 'cs-101')
      const scripts = await readAll(join(cwd, '.next/static'), '.js')
      assert.ok(scripts.includes('Confirm the attendance policy'))
      assert.ok(!scripts.includes('seats are still open'))
      assert.match(await readAll(join(cwd, '.next/static'), '.css'), /--um-primary/)
    },
  },
  nuxt: {
    proves: '"nuxt typecheck" and "nuxt build" passed; the server sent components that the page never imports, and unused ones are left out',
    async build({ run }) {
      await run('npm', ['run', 'typecheck'])
      await run('npm', ['run', 'build'])
    },
    start: () => ['node', '.output/server/index.mjs'],
    startEnv: () => ({ NITRO_HOST: '127.0.0.1' }),
    async visit(url, { cwd }) {
      const { document } = await openPage(url)
      assert.ok(document.querySelector('.card input[name="studentName"]'))
      assert.equal(selectedValue(document, 'department'), 'cs')
      assert.equal(document.querySelector('umbutton, um-button, uminput'), null)
      const scripts = await readAll(join(cwd, '.output/public/_nuxt'), '.js')
      assert.ok(scripts.includes('input-wrapper'))
      assert.ok(!scripts.includes('signature-pad'), 'An unused component is in the browser scripts')
    },
  },
  sveltekit: {
    proves: '"svelte-check" and "vite build" passed; without JavaScript the action returned errors with the typed values, then registered',
    async build({ run }) {
      await run('npm', ['run', 'check'])
      await run('npm', ['run', 'build'])
    },
    start: () => ['node', 'build'],
    startEnv: port => ({ ORIGIN: `http://127.0.0.1:${port}` }),
    async visit(url) {
      const { document } = await openPage(url)
      assert.equal(selectedValue(document, 'track'), 'frontend')
      const send = values => request(url, { method: 'POST', headers: { origin: url, accept: 'text/html' }, body: new URLSearchParams(values) })

      const wrong = await send({ fullName: 'Богдан', track: 'cooking' })
      assert.equal(wrong.status, 400)
      assert.equal(wrong.document.querySelector('input[name="fullName"]').value, 'Богдан')
      assert.match(wrong.document.body.textContent, /Choose a track from the list\.[\s\S]*Confirm that you will attend\./)

      const right = await send({ fullName: 'Богдан', track: 'systems', accepted: 'on' })
      assert.equal(right.status, 200)
      assert.match(right.document.body.textContent, /Registered Богдан for Systems Programming\./)
    },
  },
  astro: {
    proves: '"astro build" passed; the page has static HTML, the um-alert script and a React form rendered on the server',
    build: ({ run }) => run('npm', ['run', 'build']),
    // Without --ignore-lock the preview moves to the background when a coding agent runs it, and would stay there.
    start: port => ['node_modules/.bin/astro', 'preview', '--ignore-lock', '--host', '127.0.0.1', '--port', String(port)],
    async visit(url, { cwd }) {
      const { document } = await openPage(url)
      assert.ok(document.querySelector('.card um-alert[title]'))
      assert.ok(document.querySelector('astro-island[client="visible"] input[name="email"]'))
      assert.match(await readAll(join(cwd, 'dist'), '.html', '.js'), /customElements/)
      assert.match(await readAll(join(cwd, 'dist'), '.css'), /--um-primary/)
    },
  },
  'tanstack-form': {
    proves: '"tsc" and "vite build" passed; the built form showed errors, cleared them on reset and saved valid values (in jsdom)',
    async build({ cwd, run }) {
      await run('npm', ['run', 'build'])
      await useBuiltRegistrationForm(join(cwd, 'dist/index.html'))
    },
  },
  'angular-signal-forms': {
    proves: '"ng build" passed; the built form showed errors, cleared them on reset and saved valid values (in jsdom)',
    async build({ cwd, run }) {
      await run('npm', ['run', 'build'])
      await useBuiltRegistrationForm(join(cwd, 'dist/signal-forms/browser/index.html'))
    },
  },
  'aspnet-razor': {
    proves: '"dotnet publish" passed; the server refused a post without a token, returned errors with the typed values, then saved',
    npm: false,
    async build({ cwd, run, tarballs }) {
      const packageDir = join(cwd, '../aspnet-razor-web')
      await mkdir(packageDir)
      await run('tar', ['-xzf', tarballs.get('@umstack/web'), '-C', packageDir])
      await cp(join(packageDir, 'package/dist/umstack.cdn.js'), join(cwd, 'wwwroot/lib/umstack/umstack.cdn.js'))
      await run('dotnet', ['publish', '-c', 'Release', '-o', 'out', '--nologo'])
    },
    start: port => ['dotnet', 'UmstackRazorExample.dll', '--urls', `http://127.0.0.1:${port}`],
    startIn: 'out',
    async visit(url) {
      const { document, headers } = await openPage(url)
      const options = JSON.parse(document.querySelector('um-select').getAttribute('options'))
      assert.deepEqual(options[0], { value: 'cs', label: 'Computer Science' })
      const script = await fetch(new URL(document.querySelector('script[src*="umstack.cdn"]').getAttribute('src'), url))
      assert.equal(script.status, 200)

      const cookies = answer => answer.getSetCookie().map(cookie => cookie.split(';')[0]).join('; ')
      const cookie = cookies(headers)
      const token = document.querySelector('input[name="__RequestVerificationToken"]').value
      const send = values => request(url, { method: 'POST', headers: { cookie }, body: new URLSearchParams(values) })

      assert.equal((await send({ FullName: 'Олена' })).status, 400)

      const wrong = await send({ FullName: 'Олена "Коваль"', Email: 'olena', Faculty: 'cooking', __RequestVerificationToken: token })
      assert.equal(wrong.status, 200)
      const field = name => wrong.document.querySelector(`[name="${name}"]`)
      assert.equal(field('FullName').getAttribute('value'), 'Олена "Коваль"')
      assert.equal(field('FullName').hasAttribute('error-message'), false)
      assert.equal(field('Email').getAttribute('error-message'), 'Enter a valid email address.')
      assert.equal(field('Faculty').getAttribute('error-message'), 'Choose a faculty from the list.')
      assert.equal(field('AcceptedTerms').hasAttribute('checked'), false)
      assert.equal(wrong.document.querySelector('um-alert').getAttribute('title'), 'Confirm the details before you submit.')

      const right = await send({ FullName: 'Олена', Email: 'olena@example.ua', Faculty: 'law', AcceptedTerms: 'true', __RequestVerificationToken: token })
      assert.equal(right.status, 302)
      const saved = await request(url, { headers: { cookie: `${cookie}; ${cookies(right.headers)}` } })
      assert.equal(saved.document.querySelector('um-alert').getAttribute('title'), 'Saved the application of Олена (Law).')
    },
  },
  'ng-add': {
    proves: '"ng add @umstack/angular" set up one of two applications, changed nothing the second time, and "ng build" passed',
    source: false,
    npm: false,
    async build({ cwd, run, tarballs }) {
      await run('npx', ['--yes', '@angular/cli@^22.3.2', 'new', 'shop', '--directory', 'workspace', '--defaults', '--skip-git', '--skip-install'])
      const workspace = join(cwd, 'workspace')
      const inWorkspace = (command, args) => run(command, args, { cwd: workspace })
      await inWorkspace('npm', ['install', '--no-audit', '--no-fund', tarballs.get('@umstack/angular'), tarballs.get('@umstack/core')])
      const cli = (...args) => inWorkspace('node_modules/.bin/ng', args)
      await cli('generate', 'application', 'admin', '--defaults', '--skip-install')

      const read = async () => (await Promise.all(['angular.json', 'package.json', 'src/index.html', 'projects/admin/src/index.html']
        .map(file => readFile(join(workspace, file), 'utf8'))))
      const add = () => cli('add', '@umstack/angular', '--project', 'admin', '--theme', 'dark', '--skip-confirmation', '--defaults')
      await add()
      const first = await read()
      const { projects } = JSON.parse(first[0])
      const stylesheet = 'node_modules/@umstack/core/dist/index.css'
      assert.deepEqual(projects.admin.architect.build.options.styles, [stylesheet, 'projects/admin/src/styles.css'])
      assert.deepEqual(projects.shop.architect.build.options.styles, ['src/styles.css'])
      assert.doesNotMatch(first[2], /data-theme/)
      assert.match(first[3], /<html[^>]*data-theme="dark"/)

      await add()
      assert.deepEqual(await read(), first)

      await writeFile(join(workspace, 'projects/admin/src/main.ts'), `
        import { Component } from '@angular/core'
        import { bootstrapApplication } from '@angular/platform-browser'
        import { UmButton } from '@umstack/angular/button'
        @Component({ selector: 'app-root', imports: [UmButton], template: '<um-btn color="primary">Save</um-btn>' })
        class App {}
        bootstrapApplication(App)
      `)
      await cli('build', 'admin')
      assert.match(await readAll(join(workspace, 'dist/admin/browser'), '.css'), /--um-primary/)
    },
  },
}
