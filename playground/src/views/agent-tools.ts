import propsManifestRaw from '../../../docs/props-manifest.json?raw'
import evalTasksRaw from '../../../evals/agent-screens/tasks.json?raw'
import {
  checkCode,
  findComponent,
  frameworkIds,
  type FrameworkId,
  type PropsManifest,
} from '../../../packages/mcp/src/tools.js'
import { copyTextToClipboard } from '../clipboard'
import { getLocale } from '../i18n'
import { clear, el } from '../ui'
import { agentToolsText as t } from './agent-tools-messages'
import './agent-tools.css'

interface EvalTask {
  id: string
  title: string
  titleUk: string
  framework: FrameworkId
  requiredGroups: string[][]
  focusRules: string[]
}

const manifest: PropsManifest = JSON.parse(propsManifestRaw)
const evalTasks: EvalTask[] = JSON.parse(evalTasksRaw)

const FINDER_PRESETS = [
  'choose many from 500',
  'confirm destructive delete',
  'enter a phone number with country code',
  'edit invoice money amount in UAH',
  'compare two versions of a file',
  'обрати кілька зі списку на 500 записів',
]

const SAMPLE_SNIPPETS: Record<FrameworkId, { bad: string; good: string }> = {
  react: {
    bad: `import { AlertDialog, AlertDialogHeader, Button, Input } from '@umstack/react'

export function BadExample({ open, setOpen }: { open: boolean; setOpen: (v: boolean) => void }) {
  return (
    <form onSubmit={(e) => e.preventDefault()}>
      <Input isRequired />
      <Button variant="primary" iconOnly><svg /></Button>
      <Button>Save</Button>
      <AlertDialog open={open} onClose={() => setOpen(false)}>
        <AlertDialogHeader>Delete item?</AlertDialogHeader>
      </AlertDialog>
    </form>
  )
}`,
    good: `import { AlertDialog, AlertDialogHeading, Button, Input } from '@umstack/react'
import '@umstack/core/css'

export function GoodExample({ open, setOpen }: { open: boolean; setOpen: (v: boolean) => void }) {
  return (
    <form onSubmit={(e) => e.preventDefault()}>
      <Input name="email" label="Work email" required />
      <Button color="primary" iconOnly aria-label="Help"><svg /></Button>
      <Button type="submit" color="primary">Save</Button>
      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogHeading>Delete item?</AlertDialogHeading>
      </AlertDialog>
    </form>
  )
}`,
  },
  remix: {
    bad: `import { useState } from 'react'
import { Button } from '@umstack/remix/button'

export function BadRemix() {
  const [n] = useState(0)
  return <Button variant="solid" color="primary">Count {n}</Button>
}`,
    good: `import type { Handle } from '@remix-run/component'
import { Button } from '@umstack/remix/button'
import '@umstack/core/css'

export function GoodRemix(_handle: Handle) {
  return () => <Button setup={{ variant: 'solid', color: 'primary', type: 'submit' }}>Save</Button>
}`,
  },
  vue: {
    bad: `<script setup lang="ts">
import { Button, Input } from '@umstack/vue'
</script>
<template>
  <form @submit.prevent>
    <Input />
    <Button variant="primary">Save</Button>
  </form>
</template>`,
    good: `<script setup lang="ts">
import { ref } from 'vue'
import { Button, Input } from '@umstack/vue'
import '@umstack/core/css'
const email = ref('')
</script>
<template>
  <form @submit.prevent>
    <Input v-model="email" label="Email" name="email" />
    <Button type="submit" color="primary">Save</Button>
  </form>
</template>`,
  },
  svelte: {
    bad: `<script lang="ts">
  import { Drawer, DrawerBody, Switch } from '@umstack/svelte'
  let open = $state(false)
</script>
<Drawer open={open}><DrawerBody><Switch /></DrawerBody></Drawer>`,
    good: `<script lang="ts">
  import { Drawer, DrawerBody, DrawerHeader, Switch } from '@umstack/svelte'
  import '@umstack/core/css'
  let open = $state(false)
</script>
<Drawer bind:open>
  <DrawerHeader>Settings</DrawerHeader>
  <DrawerBody><Switch>Notifications</Switch></DrawerBody>
</Drawer>`,
  },
  solid: {
    bad: `import { render } from 'solid-js/web'
import { splitProps } from 'solid-js'
import { Stat } from '@umstack/solid/stat'
export function BadSolid(props: { label: string }) {
  const [local] = splitProps(props, ['label'])
  void render
  return <Stat label={local.label} value="42" unknownProp="x" />
}`,
    good: `import { omit } from 'solid-js'
import { Stat } from '@umstack/solid/stat'
import '@umstack/core/css'
export function GoodSolid(props: { label: string }) {
  const rest = omit(props, 'label')
  void rest
  return <Stat label={props.label} value="42" />
}`,
  },
  angular: {
    bad: `import { Component } from '@angular/core'
import { UmButton } from '@umstack/angular/button'
@Component({
  standalone: true,
  imports: [UmButton],
  template: \`<um-btn [iconOnly]="true" variant="primary"><svg></svg></um-btn>\`,
})
export class BadAngular {}`,
    good: `import { Component } from '@angular/core'
import { UmButton } from '@umstack/angular/button'
@Component({
  standalone: true,
  imports: [UmButton],
  template: \`<um-btn [iconOnly]="true" color="primary" aria-label="Refresh"><svg></svg></um-btn>\`,
})
export class GoodAngular {}`,
  },
  web: {
    bad: `<form action="/save">
  <um-input></um-input>
  <um-button icon-only><svg></svg></um-button>
  <um-button color="primary">Save</um-button>
</form>`,
    good: `<form action="/save">
  <um-input name="title" label="Title"></um-input>
  <um-button icon-only aria-label="Help"><svg></svg></um-button>
  <um-button type="submit" color="primary">Save</um-button>
</form>`,
  },
}

const SKILLS = [
  {
    name: 'umstack-components',
    framework: 'All / Web',
    summaryEn: 'General workflow: adapter choice, MCP tools (find_component, get_component, check_code), shared CSS layers, and Web Components.',
    summaryUk: 'Загальний процес: вибір адаптера, інструменти MCP (find_component, get_component, check_code), шари CSS і вебкомпоненти.',
  },
  {
    name: 'umstack-react',
    framework: 'React 19',
    summaryEn: 'Native HTML React components, controlled value/onValueChange and open/onOpenChange, type="submit" inside forms, and @umstack/react/hooks.',
    summaryUk: 'Нативні React-компоненти, керовані value/onValueChange та open/onOpenChange, type="submit" у формах і @umstack/react/hooks.',
  },
  {
    name: 'umstack-vue',
    framework: 'Vue 3.5+',
    summaryEn: '<script setup lang="ts">, defineModel / v-model:open bindings, emits, named slots (#start, #end, #spinner), and composables.',
    summaryUk: '<script setup lang="ts">, прив’язки defineModel / v-model:open, події emits, іменовані слоти та композиції.',
  },
  {
    name: 'umstack-svelte',
    framework: 'Svelte 5',
    summaryEn: 'Runes ($state, $derived), $bindable bindings (bind:value, bind:open), {#snippet} slots, and lowercase native event props.',
    summaryUk: 'Руни ($state, $derived), прив’язки $bindable (bind:value, bind:open), слоти {#snippet} і події Svelte 5.',
  },
  {
    name: 'umstack-angular',
    framework: 'Angular 22',
    summaryEn: 'Standalone signal components without CUSTOM_ELEMENTS_SCHEMA, exact selectors (um-btn, um-inp, um-mdl), two-way [(open)], and inject* helpers.',
    summaryUk: 'Автономні сигнальні компоненти без CUSTOM_ELEMENTS_SCHEMA, точні селектори (um-btn, um-inp, um-mdl) та inject*-хелпери.',
  },
  {
    name: 'umstack-remix',
    framework: 'Remix 3',
    summaryEn: '@remix-run/component Handle<Props>, setup vs render split, closure state + handle.update(), mix={[on(...)]}, and never importing React.',
    summaryUk: '@remix-run/component Handle<Props>, поділ setup/render, локальний стан + handle.update(), mix={[on(...)]} без React.',
  },
  {
    name: 'umstack-solid',
    framework: 'Solid 2',
    summaryEn: '@solidjs/web runtime, omit() instead of splitProps(), keeping props reactive, and getter-wrapped @umstack/solid/hooks.',
    summaryUk: '@solidjs/web, omit() замість splitProps(), збереження реактивності пропсів і геттери в @umstack/solid/hooks.',
  },
] as const

function copyBlock(text: string): HTMLElement {
  const btn = el('button', {
    type: 'button',
    className: 'agent-tools__copy-btn',
    async onClick() {
      const ok = await copyTextToClipboard(text)
      if (ok) {
        btn.textContent = t('copied')
        window.setTimeout(() => { btn.textContent = t('copy') }, 1400)
      }
    },
  }, t('copy')) as HTMLButtonElement
  return el('div', { className: 'agent-tools__code-wrap' },
    el('pre', { tabindex: '0' }, el('code', null, text)),
    btn,
  )
}

export function renderAgentTools(container: HTMLElement): () => void {
  clear(container)

  // --- Section 1: Component Finder (728) ---
  const needInput = el('input', {
    id: 'agent-finder-input',
    type: 'search',
    className: 'agent-tools__input',
    placeholder: t('finderInputPlaceholder'),
    value: FINDER_PRESETS[0]!,
  }) as HTMLInputElement

  const finderFw = el('select', {
    id: 'agent-finder-framework',
    className: 'agent-tools__select',
  },
    el('option', { value: '' }, t('finderAllFrameworks')),
    ...frameworkIds.map(id => el('option', { value: id }, id)),
  ) as HTMLSelectElement

  const finderStatus = el('p', { className: 'agent-tools__status', role: 'status' })
  const finderResults = el('div', { className: 'agent-tools__matches' })

  function runFinder() {
    const fw = (finderFw.value || undefined) as FrameworkId | undefined
    const matches = findComponent({ need: needInput.value, framework: fw, limit: 6 }, { propsManifest: manifest })
    finderStatus.textContent = matches.length > 0 ? t('finderResultsCount', { count: matches.length }) : t('finderEmpty')
    clear(finderResults)
    for (const match of matches) {
      const card = el('article', { className: 'agent-tools__match-card' },
        el('div', { className: 'agent-tools__match-head' },
          el('div', null,
            el('a', { href: `#${match.slug}`, className: 'agent-tools__match-title' }, match.name),
            el('span', { className: 'agent-tools__pill' }, match.category),
          ),
          el('span', { className: 'agent-tools__score' }, t('finderScore', { score: match.score })),
        ),
        el('p', { className: 'agent-tools__match-desc' }, match.description),
        el('ul', { className: 'agent-tools__reasons' },
          ...match.reasons.map(reason => el('li', null, reason)),
        ),
        match.alternativesNote
          ? el('p', { className: 'agent-tools__note' }, match.alternativesNote)
          : null,
        match.keyProps.length > 0
          ? el('div', { className: 'agent-tools__prop-pills' },
              el('span', { className: 'agent-tools__prop-label' }, `${t('finderKeyProps')}:`),
              ...match.keyProps.map(p => el('code', { className: 'agent-tools__code-pill' }, p)),
            )
          : null,
      )
      finderResults.append(card)
    }
  }

  needInput.addEventListener('input', runFinder)
  finderFw.addEventListener('change', runFinder)

  const presetBar = el('div', { className: 'agent-tools__presets' },
    el('span', { className: 'agent-tools__presets-label' }, t('finderPresetsLabel')),
    ...FINDER_PRESETS.map(preset => el('button', {
      type: 'button',
      className: 'agent-tools__chip-btn',
      onClick() {
        needInput.value = preset
        runFinder()
      },
    }, preset)),
  )

  const finderSection = el('section', { className: 'agent-tools__section', id: 'finder' },
    el('h2', null, t('finderTitle')),
    el('p', { className: 'agent-tools__lead' }, t('finderLead')),
    el('div', { className: 'agent-tools__controls' },
      el('label', { className: 'agent-tools__field', for: needInput.id },
        el('span', null, t('finderInputLabel')), needInput),
      el('label', { className: 'agent-tools__field agent-tools__field--compact', for: finderFw.id },
        el('span', null, t('finderFrameworkLabel')), finderFw),
    ),
    presetBar,
    finderStatus,
    finderResults,
  )

  // --- Section 2: Code Rule Checker (727) ---
  const checkerFw = el('select', {
    id: 'agent-checker-framework',
    className: 'agent-tools__select',
  }, ...frameworkIds.map(id => el('option', { value: id }, id))) as HTMLSelectElement
  checkerFw.value = 'react'

  const codeArea = el('textarea', {
    id: 'agent-checker-code',
    className: 'agent-tools__textarea',
    rows: '11',
    spellcheck: 'false',
  }) as HTMLTextAreaElement
  codeArea.value = SAMPLE_SNIPPETS.react.bad

  const checkerBanner = el('div', { className: 'agent-tools__banner', role: 'status', 'aria-live': 'polite' })
  const checkerDetected = el('div', { className: 'agent-tools__detected' })
  const checkerIssues = el('ul', { className: 'agent-tools__issues' })

  function runChecker() {
    const fw = checkerFw.value as FrameworkId
    const res = checkCode(codeArea.value, fw, manifest)
    checkerBanner.dataset.state = res.ok ? 'ok' : 'error'
    checkerBanner.textContent = res.ok
      ? t('checkerPassed', { components: res.detectedComponents.length, warnings: res.warningCount })
      : t('checkerFailed', { errors: res.errorCount, warnings: res.warningCount, components: res.detectedComponents.length })

    clear(checkerDetected)
    checkerDetected.append(el('span', { className: 'agent-tools__prop-label' }, `${t('checkerDetected')}:`))
    if (res.detectedComponents.length === 0) {
      checkerDetected.append(el('span', { className: 'agent-tools__muted' }, t('checkerNoComponents')))
    } else {
      for (const slug of res.detectedComponents) {
        checkerDetected.append(el('a', { href: `#${slug}`, className: 'agent-tools__code-pill' }, slug))
      }
    }

    clear(checkerIssues)
    if (res.issues.length === 0) {
      checkerIssues.append(el('li', { className: 'agent-tools__issue agent-tools__issue--ok' }, t('checkerNoIssues')))
    } else {
      for (const issue of res.issues) {
        checkerIssues.append(el('li', { className: `agent-tools__issue agent-tools__issue--${issue.severity}` },
          el('div', { className: 'agent-tools__issue-head' },
            el('span', { className: `agent-tools__sev agent-tools__sev--${issue.severity}` }, issue.severity),
            el('code', null, issue.rule),
            el('span', { className: 'agent-tools__loc' }, `L${issue.line}:${issue.column}`),
            issue.component ? el('span', { className: 'agent-tools__pill' }, issue.component) : null,
          ),
          el('p', null, issue.message),
          issue.suggestion
            ? el('p', { className: 'agent-tools__suggestion' }, el('strong', null, `${t('checkerSuggestion')} `), issue.suggestion)
            : null,
        ))
      }
    }
  }

  checkerFw.addEventListener('change', () => {
    const fw = checkerFw.value as FrameworkId
    codeArea.value = SAMPLE_SNIPPETS[fw].bad
    runChecker()
  })
  codeArea.addEventListener('input', runChecker)

  const checkerSection = el('section', { className: 'agent-tools__section', id: 'checker' },
    el('h2', null, t('checkerTitle')),
    el('p', { className: 'agent-tools__lead' }, t('checkerLead')),
    el('div', { className: 'agent-tools__controls' },
      el('label', { className: 'agent-tools__field agent-tools__field--compact', for: checkerFw.id },
        el('span', null, t('checkerFrameworkLabel')), checkerFw),
      el('div', { className: 'agent-tools__btn-row' },
        el('button', {
          type: 'button',
          className: 'agent-tools__chip-btn',
          onClick() {
            codeArea.value = SAMPLE_SNIPPETS[checkerFw.value as FrameworkId].bad
            runChecker()
          },
        }, t('checkerLoadBad')),
        el('button', {
          type: 'button',
          className: 'agent-tools__chip-btn',
          onClick() {
            codeArea.value = SAMPLE_SNIPPETS[checkerFw.value as FrameworkId].good
            runChecker()
          },
        }, t('checkerLoadGood')),
      ),
    ),
    el('label', { className: 'agent-tools__field', for: codeArea.id },
      el('span', null, t('checkerCodeLabel')), codeArea),
    checkerBanner,
    checkerDetected,
    checkerIssues,
  )

  // --- Section 3: Consumer Skills (730) ---
  const isUk = getLocale() === 'uk'
  const skillsGrid = el('div', { className: 'agent-tools__skills-grid' },
    ...SKILLS.map(skill => el('article', { className: 'agent-tools__skill-card' },
      el('div', { className: 'agent-tools__match-head' },
        el('code', { className: 'agent-tools__skill-name' }, skill.name),
        el('span', { className: 'agent-tools__pill' }, skill.framework),
      ),
      el('p', null, isUk ? skill.summaryUk : skill.summaryEn),
    )),
  )

  const installSnippet = `# Codex (copy general + your framework skill)
mkdir -p .agents/skills
cp -R node_modules/@umstack/mcp/dist/skills/umstack-components .agents/skills/
cp -R node_modules/@umstack/mcp/dist/skills/umstack-react .agents/skills/

# Claude Code
mkdir -p .claude/skills
cp -R node_modules/@umstack/mcp/dist/skills/umstack-components .claude/skills/
cp -R node_modules/@umstack/mcp/dist/skills/umstack-react .claude/skills/`

  const skillsSection = el('section', { className: 'agent-tools__section', id: 'skills' },
    el('h2', null, t('skillsTitle')),
    el('p', { className: 'agent-tools__lead' }, t('skillsLead')),
    skillsGrid,
    el('h3', null, t('skillsInstallTitle')),
    copyBlock(installSnippet),
  )

  // --- Section 4: 10-Screen Eval Harness (729) ---
  const evalTable = el('div', { className: 'agent-tools__table-wrap' },
    el('table', { className: 'agent-tools__table' },
      el('thead', null, el('tr', null,
        el('th', { scope: 'col' }, t('evalColTask')),
        el('th', { scope: 'col' }, t('evalColFramework')),
        el('th', { scope: 'col' }, t('evalColComponents')),
        el('th', { scope: 'col' }, t('evalColRules')),
      )),
      el('tbody', null, ...evalTasks.map(task => el('tr', null,
        el('th', { scope: 'row' },
          el('div', { className: 'agent-tools__task-title' }, isUk ? task.titleUk : task.title),
          el('code', { className: 'agent-tools__task-id' }, task.id),
        ),
        el('td', null, el('span', { className: 'agent-tools__pill' }, task.framework)),
        el('td', null, el('div', { className: 'agent-tools__prop-pills' },
          ...task.requiredGroups.map(group => el('code', { className: 'agent-tools__code-pill' }, group.join(' | '))),
        )),
        el('td', null, el('div', { className: 'agent-tools__prop-pills' },
          ...task.focusRules.map(rule => el('code', { className: 'agent-tools__code-pill' }, rule)),
        )),
      ))),
    ),
  )

  const evalCmd = `# Score the saved reference good & bad sample screens
pnpm eval:screens evals/agent-screens/fixtures/good
pnpm eval:screens evals/agent-screens/fixtures/bad

# Score a folder of screens generated by your own agent run
pnpm eval:screens /tmp/umstack-eval-with-mcp --json`

  const evalSection = el('section', { className: 'agent-tools__section', id: 'evals' },
    el('h2', null, t('evalTitle')),
    el('p', { className: 'agent-tools__lead' }, t('evalLead')),
    evalTable,
    el('h3', null, t('evalHowToTitle')),
    copyBlock(evalCmd),
  )

  const header = el('header', { className: 'agent-tools__header' },
    el('div', { className: 'agent-tools__top-links' },
      el('a', { href: '#', className: 'getting-started-link' }, t('back')),
      el('a', { href: '#props-manifest', className: 'getting-started-link' }, t('openManifest')),
    ),
    el('p', { className: 'home__eyebrow' }, t('eyebrow')),
    el('h1', null, t('title')),
    el('p', { className: 'agent-tools__intro' }, t('intro')),
  )

  container.append(el('article', { className: 'agent-tools' },
    header,
    finderSection,
    checkerSection,
    skillsSection,
    evalSection,
  ))

  runFinder()
  runChecker()

  return () => {
    needInput.removeEventListener('input', runFinder)
    finderFw.removeEventListener('change', runFinder)
    codeArea.removeEventListener('input', runChecker)
  }
}
