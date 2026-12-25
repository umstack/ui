import type { SearchableComponent } from '../shell-search'

interface GuideText {
  title: string
  summary: string
  details: string
  notes: string[]
}

export interface DeveloperToolGuide {
  id: 'doctor' | 'init' | 'lint' | 'snippets' | 'codemods' | 'report' | 'figma'
  en: GuideText
  uk: GuideText
  commands: string[]
  /** What the command prints for a small sample project. */
  outputs: { label: { en: string; uk: string }; text: string }[]
}

export const developerToolGuides: readonly DeveloperToolGuide[] = [
  {
    id: 'doctor',
    en: {
      title: 'CLI doctor',
      summary: 'Find wrong versions, double packages and missing styles in one check.',
      details: 'It works with npm, pnpm, Yarn and Bun, also inside a workspace. The exit code is 1 when something must be fixed, so it can run in CI. Use --json to read the result in a script.',
      notes: [
        'The core package and every adapter must have one version.',
        'React, Vue and the other frameworks must have a version that the adapter supports.',
        'Two copies of umstack in one application and missing @umstack/core/css are reported.',
      ],
    },
    uk: {
      title: 'CLI doctor',
      summary: 'Знаходить неправильні версії, подвійні пакети й непідключені стилі за одну перевірку.',
      details: 'Працює з npm, pnpm, Yarn і Bun, також у монорепозиторії. Якщо щось треба виправити, код завершення дорівнює 1, тому команду можна запускати в CI. Для скриптів є --json.',
      notes: [
        'Основний пакет і всі адаптери повинні мати одну версію.',
        'React, Vue та інші фреймворки повинні мати версію, яку підтримує адаптер.',
        'Команда повідомляє про дві копії umstack в одному застосунку та про відсутній @umstack/core/css.',
      ],
    },
    commands: [
      'npx @umstack/cli doctor',
      'npx @umstack/cli doctor apps/web --json',
    ],
    outputs: [{
      label: { en: 'Output for an application with problems', uk: 'Вивід для застосунку з проблемами' },
      text: `umstack doctor: .

[PASS] Found umstack packages
       @umstack/core@^0.1.0 (not installed), @umstack/react@^0.2.0 (not installed)
[FAIL] Core and adapter versions differ
       @umstack/core@^0.1.0, @umstack/react@^0.2.0
       Fix: Give @umstack/core and every adapter the same version, then install again.
[FAIL] Wrong version of react
       Found react@^18.2.0, but @umstack/react needs ^19.3.1.
       Fix: pnpm add 'react@^19.3.1'
[FAIL] react and react-dom versions differ
       react is ^18.2.0, react-dom is ^19.3.1.
       Fix: Give react and react-dom the same version.
[WARN] Could not look for double packages
       The packages are not installed and there is no lockfile.
       Fix: Install the packages and run doctor again.
[FAIL] The shared styles are not loaded
       No file of the project imports "@umstack/core/css".
       Fix: Run \`library init\`, or add \`import '@umstack/core/css'\` to the first file of the application.

4 to fix, 1 to look at.`,
    }],
  },
  {
    id: 'init',
    en: {
      title: 'CLI init',
      summary: 'Add the shared styles and a theme with your color to a new project.',
      details: 'It finds your adapter and the file where the application starts, creates a theme file and adds the two imports. The text on your color becomes white or black, whichever is easier to read.',
      notes: [
        'Without --write it only shows the changes.',
        'It never changes an existing theme file, and a second run changes nothing.',
        'For Sass, HTML and Svelte it prints the imports, and you add them yourself.',
      ],
    },
    uk: {
      title: 'CLI init',
      summary: 'Додає спільні стилі й тему з вашим кольором до нового проєкту.',
      details: 'Команда знаходить адаптер і файл, з якого стартує застосунок, створює файл теми й додає два імпорти. Текст на вашому кольорі стає білим або чорним — залежно від того, що краще читається.',
      notes: [
        'Без --write команда лише показує зміни.',
        'Наявний файл теми ніколи не змінюється, а повторний запуск нічого не змінює.',
        'Для Sass, HTML і Svelte команда виводить імпорти, а додаєте їх ви самі.',
      ],
    },
    commands: [
      'npx @umstack/cli init --accent 2563eb',
      'npx @umstack/cli init --accent 2563eb --write',
    ],
    outputs: [{
      label: { en: 'Preview for a React application', uk: 'Попередній перегляд для React-застосунку' },
      text: `umstack init, adapter: @umstack/react
  would create src/styles/umstack-theme.css
  would update src/main.tsx
      + import '@umstack/core/css'
      + import './styles/umstack-theme.css'

This was a preview. Run it again with --write to change the files.`,
    }],
  },
  {
    id: 'lint',
    en: {
      title: 'Oxlint rules',
      summary: 'Find direct colors, a button inside a link, and old prop names in React, Remix and Solid code.',
      details: 'The rules are part of @umstack/oxlint-plugin and its recommended config. When a rule cannot be sure, it stays silent.',
      notes: [
        'no-raw-colors warns about colors such as #ffffff or red in styles and SVG, because they ignore the dark theme.',
        'no-nested-interactive reports a button, link or field inside a button or link.',
        'no-deprecated-props warns about names such as isDisabled and offers the current name in the editor. Only names with the same meaning are fixed automatically.',
      ],
    },
    uk: {
      title: 'Правила Oxlint',
      summary: 'Знаходять прямі кольори, кнопку всередині посилання та старі назви пропів у коді React, Remix і Solid.',
      details: 'Правила входять до @umstack/oxlint-plugin і його рекомендованої конфігурації. Якщо правило не впевнене, воно мовчить.',
      notes: [
        'no-raw-colors попереджає про кольори на кшталт #ffffff чи red у стилях і SVG, бо вони не зважають на темну тему.',
        'no-nested-interactive повідомляє про кнопку, посилання чи поле всередині кнопки або посилання.',
        'no-deprecated-props попереджає про назви на кшталт isDisabled і пропонує в редакторі сучасну. Автоматично виправляються лише назви з тим самим значенням.',
      ],
    },
    commands: [
      'pnpm add -D @umstack/oxlint-plugin oxlint',
      'npx oxlint src',
    ],
    outputs: [{
      label: { en: 'Output for a small file', uk: 'Вивід для невеликого файлу' },
      text: `src/view.tsx:4:24: warning @umstack(no-raw-colors): \`#006fee\` in \`color\` stays the same in the dark theme and in your own theme. \`var(--um-primary)\` has this value in the light theme.
src/view.tsx:5:35: warning @umstack(no-deprecated-props): \`Button\` has no \`isDisabled\`. umstack calls it \`disabled\`.
src/view.tsx:5:27: error @umstack(no-nested-interactive): \`Button\` is inside \`Link\`. A button or link cannot hold another control: browsers and screen readers do not reliably reach the inner one.`,
    }],
  },
  {
    id: 'snippets',
    en: {
      title: 'VS Code snippets',
      summary: 'Type um- in VS Code to insert a component, an import or a theme token.',
      details: 'The command creates .vscode/umstack.code-snippets in your project. The snippets cover JSX, Vue, Svelte, HTML and CSS files.',
      notes: [
        'Examples: um-button, um-modal, um-theme.',
        'Run the command again after an update of umstack. It replaces the file only while nobody has changed it.',
        'Keep your own snippets in another file.',
      ],
    },
    uk: {
      title: 'Сніпети VS Code',
      summary: 'Наберіть um- у VS Code, щоб вставити компонент, імпорт або токен теми.',
      details: 'Команда створює .vscode/umstack.code-snippets у вашому проєкті. Сніпети працюють у файлах JSX, Vue, Svelte, HTML і CSS.',
      notes: [
        'Приклади: um-button, um-modal, um-theme.',
        'Запустіть команду ще раз після оновлення umstack. Вона замінить файл, лише якщо його ніхто не змінював.',
        'Власні сніпети тримайте в окремому файлі.',
      ],
    },
    commands: [
      'npx @umstack/cli snippets',
      'npx @umstack/cli snippets --write',
    ],
    outputs: [{
      label: { en: 'Preview', uk: 'Попередній перегляд' },
      text: `Would create .vscode/umstack.code-snippets (558 snippets).
This was a preview. Run it again with --write to write the file.`,
    }],
  },
  {
    id: 'codemods',
    en: {
      title: 'HeroUI and React Aria codemods',
      summary: 'Convert HeroUI, NextUI 2 and React Aria Components code to @umstack/react.',
      details: 'A component is converted only when every use in the file keeps its meaning. Otherwise it stays as it was, and the output names the line and the reason. Both libraries can work side by side, so you can finish step by step.',
      notes: [
        'Without --write the command only shows the changes.',
        '--write stops when the repository has uncommitted changes or a file cannot be read.',
        'Each codemod converts a fixed list of components. The CLI README names them.',
      ],
    },
    uk: {
      title: 'Кодемоди з HeroUI та React Aria',
      summary: 'Кодемоди переводять код з HeroUI, NextUI 2 і React Aria Components на @umstack/react.',
      details: 'Компонент переводиться, лише якщо кожне його використання у файлі зберігає зміст. Інакше він лишається без змін, а у виводі є рядок і причина. Обидві бібліотеки можуть працювати поруч, тож решту можна перевести поступово.',
      notes: [
        'Без --write команда лише показує зміни.',
        '--write зупиняється, якщо в репозиторії є незакомічені зміни або файл не вдається прочитати.',
        'Кожен кодемод переводить визначений перелік компонентів. Він є в README пакета CLI.',
      ],
    },
    commands: [
      'npx @umstack/cli codemod heroui src',
      'npx @umstack/cli codemod heroui src --write',
      'npx @umstack/cli codemod react-aria src',
    ],
    outputs: [
      {
        label: { en: 'Preview for HeroUI', uk: 'Попередній перегляд для HeroUI' },
        text: `form.tsx (heroui)
    1 - import { Button, HeroUIProvider, Input } from '@heroui/react'
      + import { HeroUIProvider } from '@heroui/react'
      + import { Button, Input } from '@umstack/react'
    5 -     <Input label="Email" isRequired isInvalid />
      +     <Input label="Email" required validationState="invalid" noClear labelPlacement="inside" />
    6 -     <Button isLoading onPress={() => save()}>Save</Button>
      +     <Button loading onClick={() => save()}>Save</Button>

Check these by hand:
  form.tsx:1 (heroui)
    \`HeroUIProvider\` was left as it is. umstack needs no provider. Remove it when no HeroUI component is left, and import \`@umstack/core/css\` once.

Checked 1 file. 1 file would change, 1 place to check by hand.
This was a preview. Run it again with --write to change the files.`,
      },
      {
        label: { en: 'Preview for React Aria Components', uk: 'Попередній перегляд для React Aria Components' },
        text: `terms.tsx (react-aria)
    1 - import { Button, Checkbox, DialogTrigger, Separator } from 'react-aria-components'
      + import { Button, DialogTrigger } from 'react-aria-components'
      + import { Checkbox, Divider } from '@umstack/react'
    5 -     <Checkbox isSelected={agreed} onChange={setAgreed}>Agree</Checkbox>
      +     <Checkbox checked={agreed} onValueChange={setAgreed}>Agree</Checkbox>
    6 -     <Separator />
      +     <Divider />

Check these by hand:
  terms.tsx:1 (react-aria)
    \`DialogTrigger\` was left as it is. umstack opens \`Modal\`, \`Drawer\` and \`Popover\` with \`open\` and \`onOpenChange\` instead of a trigger component.
  terms.tsx:7 (react-aria)
    \`Button\` was left as it is. It is inside \`DialogTrigger\`, which stays and may control it.

Checked 1 file. 1 file would change, 2 places to check by hand.
This was a preview. Run it again with --write to change the files.`,
      },
    ],
  },
  {
    id: 'report',
    en: {
      title: 'Usage report',
      summary: 'See which application uses which component, prop and version.',
      details: 'Give one or more folders. The report counts umstack components in JSX, Vue, Svelte, HTML and Angular templates.',
      notes: [
        'It shows where applications use different umstack versions.',
        'It reads only the given folders, without files that Git ignores.',
        'Use --markdown for a document and --json for a script.',
      ],
    },
    uk: {
      title: 'Звіт використання',
      summary: 'Показує, який застосунок використовує які компоненти, пропи й версії.',
      details: 'Вкажіть одну або кілька папок. Звіт рахує компоненти umstack у JSX, Vue, Svelte, HTML і шаблонах Angular.',
      notes: [
        'Видно, де застосунки мають різні версії umstack.',
        'Команда читає лише вказані папки й пропускає файли, які ігнорує Git.',
        '--markdown готує документ, а --json — дані для скрипту.',
      ],
    },
    commands: [
      'npx @umstack/cli report apps/web apps/admin',
      'npx @umstack/cli report apps/web apps/admin --markdown',
    ],
    outputs: [{
      label: { en: 'Report for two applications', uk: 'Звіт для двох застосунків' },
      text: `umstack usage report

Apps:
  web (1 file, 2 components, 2 uses)
    packages: @umstack/core@^0.1.0, @umstack/react@^0.1.0
  admin (1 file, 1 component, 1 use)
    packages: @umstack/core@^0.2.0, @umstack/web@^0.2.0

Components:
  Button     2  apps: admin, web  props: color (2), variant (1)
  Input      1  apps: web  props: label (1), required (1)

Different versions:
  @umstack/core: ^0.1.0 (web) and ^0.2.0 (admin)`,
    }],
  },
  {
    id: 'figma',
    en: {
      title: 'Figma Code Connect',
      summary: 'Show the @umstack/react code of a component when a developer selects it in Figma.',
      details: 'This runs in the umstack repository. Nothing is connected yet: it needs a published component library in Figma, and an Organization or Enterprise plan.',
      notes: [
        'Paste the link of each Figma component into docs/figma/component-urls.json, then run the command.',
        'It writes one file for each link and keeps files that exist.',
        'docs/figma/code-connect.md lists all the steps, including how to publish.',
      ],
    },
    uk: {
      title: 'Figma Code Connect',
      summary: 'Показує код @umstack/react, коли розробник вибирає компонент у Figma.',
      details: 'Команда працює в репозиторії umstack. Поки що нічого не під’єднано: потрібні опублікована бібліотека компонентів у Figma та план Organization або Enterprise.',
      notes: [
        'Вставте посилання на кожен компонент Figma у docs/figma/component-urls.json і запустіть команду.',
        'Вона створює один файл для кожного посилання й не змінює наявних.',
        'Усі кроки, разом із публікацією, описано в docs/figma/code-connect.md.',
      ],
    },
    commands: ['pnpm figma:connect'],
    outputs: [{
      label: { en: 'Output before any link is added', uk: 'Вивід, поки посилань немає' },
      text: 'No component has a Figma link yet. Paste links into docs/figma/component-urls.json first.',
    }],
  },
]

export const developerToolSearchCategory = {
  en: 'Developer Tools',
  uk: 'Інструменти розробника',
} as const

export const developerToolSearchEntries: SearchableComponent[] = developerToolGuides.map(guide => ({
  name: guide.en.title,
  slug: `developer-tools/${guide.id}`,
  category: developerToolSearchCategory.en,
  description: guide.en.summary,
  status: 'stable',
}))

export const developerToolUkDescriptions: Record<string, string> = Object.fromEntries(
  developerToolGuides.map(guide => [guide.en.summary, `${guide.uk.title} — ${guide.uk.summary}`]),
)
