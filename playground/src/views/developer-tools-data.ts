import type { SearchableComponent } from '../shell-search'

export interface DeveloperToolGuide {
  id: 'doctor' | 'init' | 'lint' | 'snippets' | 'codemods' | 'report' | 'figma'
  items: string
  en: {
    title: string
    summary: string
    details: string
    notes: string[]
  }
  uk: {
    title: string
    summary: string
    details: string
    notes: string[]
  }
  commands: string[]
  sampleOutputLabel: { en: string; uk: string }
  sampleOutput: string
  secondaryLabel?: { en: string; uk: string }
  secondaryOutput?: string
}

export const developerToolGuides: readonly DeveloperToolGuide[] = [
  {
    id: 'doctor',
    items: '718',
    en: {
      title: 'CLI doctor',
      summary: 'Verify package versions, peer ranges, duplicate installs, and shared styles in one check.',
      details: 'Scans package.json, node_modules (including nested and .pnpm copies), lockfiles, and entry files. Exits with code 1 when any error is found and supports --json for CI scripts.',
      notes: [
        'Checks lockstep alignment between @umstack/core and all installed @umstack/* adapters.',
        'Verifies framework peer minimums from each adapter manifest, including react/react-dom parity and Remix-vs-React separation.',
        'Finds duplicate @umstack/* versions in nested node_modules or lockfiles and detects missing @umstack/core/css imports.',
      ],
    },
    uk: {
      title: 'CLI doctor',
      summary: 'Перевірка версій пакетів, peer-залежностей, дублікатів у node_modules і підключених стилів.',
      details: 'Сканує package.json, node_modules (включно з вкладеними та .pnpm-копіями), lock-файли й файли входу. Повертає код 1 за наявності помилок і підтримує --json для CI.',
      notes: [
        'Перевіряє узгодженість версій між @umstack/core та всіма встановленими адаптерами @umstack/*.',
        'Звіряє мінімальні версії peer-залежностей із маніфестів, включно з парою react/react-dom і відокремленням Remix від React.',
        'Виявляє подвійні версії @umstack/* у node_modules або lock-файлах та відсутній імпорт @umstack/core/css.',
      ],
    },
    commands: [
      'npx @umstack/cli doctor',
      'npx @umstack/cli doctor ./apps/web --json',
    ],
    sampleOutputLabel: { en: 'Real output on a sample app with issues', uk: 'Реальний вивід на прикладі застосунку з проблемами' },
    sampleOutput: `umstack doctor — /workspace/broken-app

[PASS] Found umstack packages
       @umstack/core@^0.1.0, @umstack/react@^0.2.0
[FAIL] Mismatched @umstack/* declared versions
       0.1.0: @umstack/core (^0.1.0); 0.2.0: @umstack/react (^0.2.0)
       Fix: Keep @umstack/core and all @umstack/* adapters on the same version.
[FAIL] Outdated peer dependency react
       Found react@^18.2.0, but @umstack/react requires ^19.3.1.
       Fix: Upgrade react to ^19.3.1.
[FAIL] react and react-dom versions differ
       react is ^18.2.0 while react-dom is ^19.3.1.
       Fix: Keep react and react-dom on the exact same release.
[PASS] No duplicate @umstack/* packages
       No double installations found in node_modules or lockfiles.
[FAIL] Missing @umstack/core/css import
       No import of "@umstack/core/css" (or "@umstack/web") was found in project source or stylesheets.
       Fix: Run \`library init --write\` or add \`import '@umstack/core/css'\` to your application entry.

Summary: 4 errors, 0 warnings.`,
  },
  {
    id: 'init',
    items: '719',
    en: {
      title: 'CLI init',
      summary: 'Set up @umstack/core/css and a light/dark theme override stylesheet with a dry run by default.',
      details: 'Detects your adapter and entry file automatically, creates a commented theme CSS file with --um-* tokens, and adds the missing imports without duplicating lines on a second run.',
      notes: [
        'Dry run by default (or pass --dry-run explicitly); pass --write to create and update files.',
        'Safe to run twice: skips an existing theme stylesheet and leaves entry files untouched when imports are already present.',
        'Validates --accent hex values strictly and preserves leading directives such as "use client".',
      ],
    },
    uk: {
      title: 'CLI init',
      summary: 'Налаштування @umstack/core/css і файлу теми (світлої й темної) з попереднім переглядом за замовчуванням.',
      details: 'Автоматично визначає адаптер і файл входу, створює файл перевизначень --um-* токенів і додає імпорти без дублювання при повторному запуску.',
      notes: [
        'За замовчуванням працює в режимі dry run (або з --dry-run); додайте --write, щоб записати файли.',
        'Безпечно запускати двічі: наявний файл теми не перезаписується, а вже додані імпорти пропускаються.',
        'Суворо перевіряє hex-колір у --accent і зберігає директиви на кшталт "use client".',
      ],
    },
    commands: [
      'npx @umstack/cli init --accent #2563eb',
      'npx @umstack/cli init --accent #2563eb --write',
    ],
    sampleOutputLabel: { en: 'Real dry-run output on a sample React app', uk: 'Реальний вивід dry run на прикладі React-застосунку' },
    sampleOutput: `umstack init — adapter: @umstack/react
  would create src/styles/umstack-theme.css
  would update src/main.tsx
      1 - import { createRoot } from 'react-dom/client'
        + import '@umstack/core/css'
        + import './styles/umstack-theme.css'
        + import { createRoot } from 'react-dom/client'

This was a dry run. Run again with --write to apply these changes.`,
  },
  {
    id: 'lint',
    items: '720–722',
    en: {
      title: 'Oxlint rules',
      summary: 'Catch raw CSS colors, nested buttons/links, and legacy props with quick fixes in @umstack/oxlint-plugin.',
      details: 'Extends the existing @umstack/oxlint-plugin with three source-backed rules: no-raw-colors, no-nested-interactive, and no-deprecated-props. Component and token lists are read from workspace source at build time.',
      notes: [
        '@umstack/no-raw-colors flags hex, rgb(), hsl(), oklch(), and named CSS colors in inline styles or presentation attributes while allowing var(--um-...) tokens (including fallbacks), semantic color="primary" props, and ColorPicker data values.',
        '@umstack/no-nested-interactive prevents nesting buttons, links, or native inputs inside any button or link — including new *Button and *Link components.',
        '@umstack/no-deprecated-props warns on legacy aliases (React noDismiss/noKeyboardDismiss) and HeroUI-style is*/onPress props with automatic quick fixes where behavior is preserved.',
      ],
    },
    uk: {
      title: 'Правила Oxlint',
      summary: 'Виявлення прямих кольорів, вкладених кнопок/посилань і застарілих пропів зі швидким виправленням у @umstack/oxlint-plugin.',
      details: 'Розширює наявний @umstack/oxlint-plugin трьома правилами, що читають перелік компонентів і токенів із вихідного коду під час збірки: no-raw-colors, no-nested-interactive і no-deprecated-props.',
      notes: [
        '@umstack/no-raw-colors повідомляє про hex, rgb(), hsl(), oklch() та іменовані кольори в інлайн-стилях, але дозволяє var(--um-...) (разом із фолбеком), семантичні color="primary" і значення ColorPicker.',
        '@umstack/no-nested-interactive забороняє вкладати кнопки, посилання або нативні поля всередину кнопок чи посилань, включно з новими *Button і *Link компонентами.',
        '@umstack/no-deprecated-props попереджає про старі аліаси (React noDismiss/noKeyboardDismiss) і пропи is*/onPress у стилі HeroUI та пропонує швидке виправлення.',
      ],
    },
    commands: [
      'pnpm add -D @umstack/oxlint-plugin oxlint',
      'npx oxlint --fix src/',
    ],
    sampleOutputLabel: { en: 'Real Oxlint output on a sample TSX file', uk: 'Реальний вивід Oxlint на прикладі TSX-файлу' },
    sampleOutput: `x @umstack(no-raw-colors): Avoid direct color \`#ff0000\` in \`color\`. Use an umstack design token such as \`var(--um-foreground)\` so light, dark, and custom themes stay consistent.
   ,-[src/view.tsx:4:26]
 4 |     <div style={{ color: "#ff0000" }}>
   :                          ^^^^^^^^^
   \`----

x @umstack(no-deprecated-props): Prop \`isDisabled\` on Button is deprecated or legacy. umstack uses the native \`disabled\` prop instead of \`isDisabled\`.
   ,-[src/view.tsx:5:37]
 5 |       <Link href="/courses"><Button isDisabled onPress={() => {}}>Open</Button></Link>
   :                                     ^^^^^^^^^^
   \`----

x @umstack(no-deprecated-props): Prop \`onPress\` on Button is deprecated or legacy. umstack uses the native \`onClick\` handler instead of \`onPress\`.
   ,-[src/view.tsx:5:48]
 5 |       <Link href="/courses"><Button isDisabled onPress={() => {}}>Open</Button></Link>
   :                                                ^^^^^^^^^^^^^^^^^^
   \`----

x @umstack(no-nested-interactive): Do not nest Button inside Link. Interactive controls inside a button or link produce invalid HTML and break keyboard and screen reader activation.
   ,-[src/view.tsx:5:29]
 5 |       <Link href="/courses"><Button isDisabled onPress={() => {}}>Open</Button></Link>
   :                             ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
   \`----

Found 0 warnings and 4 errors.`,
  },
  {
    id: 'snippets',
    items: '723',
    en: {
      title: 'VS Code snippets',
      summary: 'Generated autocomplete snippets for every exported component, Web Component tag, adapter import, and theme token.',
      details: 'Reads adapter barrels and theme.css directly so new components are automatically included. Checked into .vscode/umstack.code-snippets for contributors and installable in consumer apps via the CLI.',
      notes: [
        'Prefixes: um-<slug> for JSX components (e.g. um-button, um-modal), um-el-<slug> for Web Components (um-el-button), um-import-<adapter> for imports, and um-theme / um-var for CSS tokens.',
        'Install or refresh in any project with dry-run preview first and idempotent --write.',
        'Verified in CI with pnpm snippets:vscode --check.',
      ],
    },
    uk: {
      title: 'Сніпети VS Code',
      summary: 'Згенеровані сніпети автодоповнення для кожного експортованого компонента, Web Component тегу, імпорту й токена теми.',
      details: 'Читає експорти адаптерів і theme.css напряму, тому нові компоненти потрапляють до сніпетів автоматично. Збережено в .vscode/umstack.code-snippets і доступно через CLI для застосунків.',
      notes: [
        'Префікси: um-<slug> для JSX-компонентів (наприклад, um-button, um-modal), um-el-<slug> для Web Components, um-import-<adapter> для імпортів і um-theme / um-var для CSS-токенів.',
        'Установлення чи оновлення в будь-якому проєкті з попереднім переглядом і безпечним повторним --write.',
        'Перевіряється в CI командою pnpm snippets:vscode --check.',
      ],
    },
    commands: [
      'npx @umstack/cli snippets',
      'npx @umstack/cli snippets --write',
      'pnpm snippets:vscode --check',
    ],
    sampleOutputLabel: { en: 'Real CLI dry-run output', uk: 'Реальний вивід dry run команди CLI' },
    sampleOutput: `Would create .vscode/umstack.code-snippets (285 snippets).
This was a dry run. Run again with --write to write the file.`,
  },
  {
    id: 'codemods',
    items: '724–725',
    en: {
      title: 'HeroUI & React Aria codemods',
      summary: 'AST-based migrations from @heroui/*, @nextui-org/*, and react-aria-components to umstack.',
      details: 'Powered by @babel/parser inside @umstack/cli. Previews diffs by default, checks Git cleanliness before --write, verifies idempotency on every file, and prints line-numbered manual notes for anything that cannot be rewritten safely.',
      notes: [
        'HeroUI codemod rewrites imports, renames CircularProgress to ProgressCircle, maps is* props and zero-arg onPress, preserves Tooltip isDisabled and ToggleButton isSelected, and reports HeroUIProvider, ModalContent, classNames, and useDisclosure differences.',
        'React Aria codemod maps ListBox, Column, Separator, NumberField, ProgressBar, SearchField, TextField, and Checkbox onChange -> onValueChange while reporting DialogTrigger, Switch onChange, and render-prop children/className.',
        'Also runnable via library migrate --only from-heroui or --only from-react-aria.',
      ],
    },
    uk: {
      title: 'Кодемоди з HeroUI та React Aria',
      summary: 'AST-міграції з @heroui/*, @nextui-org/* та react-aria-components на umstack.',
      details: 'Працюють на базі @babel/parser у @umstack/cli. За замовчуванням показують diff без запису, перевіряють чистоту Git перед --write, перевіряють ідемпотентність кожного файлу й виводять ручні нотатки з номерами рядків.',
      notes: [
        'Кодемод HeroUI оновлює імпорти, перейменовує CircularProgress у ProgressCircle, замінює пропи is* і onPress без аргументів, зберігає Tooltip isDisabled і ToggleButton isSelected та повідомляє про HeroUIProvider, ModalContent, classNames і useDisclosure.',
        'Кодемод React Aria переносить ListBox, Column, Separator, NumberField, ProgressBar, SearchField, TextField і Checkbox onChange -> onValueChange та повідомляє про DialogTrigger, Switch onChange і render-пропи.',
        'Також доступні через library migrate --only from-heroui або --only from-react-aria.',
      ],
    },
    commands: [
      'npx @umstack/cli codemod --list',
      'npx @umstack/cli codemod heroui src',
      'npx @umstack/cli codemod heroui src --write',
      'npx @umstack/cli codemod react-aria src --write',
    ],
    sampleOutputLabel: { en: 'Real HeroUI codemod preview output', uk: 'Реальний попередній перегляд кодемоду HeroUI' },
    sampleOutput: `src/form.tsx (codemod:heroui)
    1 - import { Button, CircularProgress, HeroUIProvider, Input } from '@heroui/react'
      + import { Button, ProgressCircle, Input } from '@umstack/react'
      + import { HeroUIProvider } from '@heroui/react'
    4 -     <Input label="Email" isRequired isInvalid />
      +     <Input label="Email" required validationState="invalid" />
    5 -     <Button isLoading onPress={() => {}}>Save</Button>
      +     <Button loading onClick={() => {}}>Save</Button>
    6 -     <CircularProgress aria-label="Loading" />
      +     <ProgressCircle aria-label="Loading" />

Check these by hand:
  src/form.tsx:1 (codemod:heroui)
    Remove \`HeroUIProvider\`. umstack needs no root provider — import \`@umstack/core/css\` once in your application entry.

Checked 1 file. 1 file would change, 1 place to check by hand.
This was a dry run. Run again with --write to change the files.`,
    secondaryLabel: { en: 'Real React Aria Components codemod preview output', uk: 'Реальний попередній перегляд кодемоду React Aria Components' },
    secondaryOutput: `src/aria.tsx (codemod:react-aria)
    1 - import { Button, Checkbox, ListBox, ListBoxItem, Separator } from 'react-aria-components'
      + import { Button, Checkbox, Listbox, ListboxItem, Divider } from '@umstack/react'
    4 -     <Checkbox isSelected onChange={onPick}>Agree</Checkbox>
      +     <Checkbox checked onValueChange={onPick}>Agree</Checkbox>
    5 -     <Separator />
      +     <Divider />
    6 -     <ListBox><ListBoxItem>Kyiv</ListBoxItem></ListBox>
      +     <Listbox><ListboxItem>Kyiv</ListboxItem></Listbox>
    7 -     <Button isDisabled onPress={() => {}}>Submit</Button>
      +     <Button disabled onClick={() => {}}>Submit</Button>

Checked 1 file. 1 file would change, 0 places to check by hand.
This was a dry run. Run again with --write to change the files.`,
  },
  {
    id: 'report',
    items: '726',
    en: {
      title: 'Usage report',
      summary: 'See which apps use which umstack components, props, and package versions — plus version drift.',
      details: 'Scans one or more application folders using Babel AST for JSX imports (including renamed, namespace, and Remix setup props) and HTML/Vue/Svelte/Angular scanning for um-* custom elements.',
      notes: [
        'Recognizes all components and um-* tags read from workspace source so new components are counted automatically.',
        'Outputs human-readable text, --json for dashboards, or --markdown for release reviews.',
        'Highlights package version drift across multiple apps.',
      ],
    },
    uk: {
      title: 'Звіт використання',
      summary: 'Показує, які застосунки використовують які компоненти, пропи та версії umstack, а також розбіжності версій.',
      details: 'Сканує один або кілька застосунків через Babel AST для JSX-імпортів (включно з перейменуваннями, namespace і Remix setup) та знаходить елементи um-* у HTML, Vue, Svelte і Angular.',
      notes: [
        'Читає список компонентів і тегів um-* із вихідного коду, тому нові компоненти враховуються автоматично.',
        'Підтримує текстовий формат, --json для дашбордів і --markdown для звітів релізу.',
        'Виявляє розбіжність версій пакетів між різними застосунками.',
      ],
    },
    commands: [
      'npx @umstack/cli report apps/web apps/admin',
      'npx @umstack/cli report apps/web apps/admin --markdown',
      'npx @umstack/cli report apps/web apps/admin --json',
    ],
    sampleOutputLabel: { en: 'Real report output across two sample apps', uk: 'Реальний звіт по двох тестових застосунках' },
    sampleOutput: `umstack usage report

Apps:
  portal-web (1 files, 2 components, 2 usages)
    packages: @umstack/core@^0.1.0, @umstack/react@^0.1.0
  portal-admin (1 files, 1 components, 1 usages)
    packages: @umstack/core@^0.2.0, @umstack/web@^0.2.0

Components:
  Button                  2  apps: portal-admin, portal-web  props: color(2), variant(2)
  Input                   1  apps: portal-web  props: label(1), required(1)

Version drift across apps:
  @umstack/core: ^0.1.0 (portal-web) vs ^0.2.0 (portal-admin)`,
  },
  {
    id: 'figma',
    items: '732',
    en: {
      title: 'Figma Code Connect',
      summary: 'Connect Figma library components to @umstack/react code snippets in Dev Mode.',
      details: 'Generates docs/figma/figma.config.json and docs/figma/code-connect.manifest.json from live exports, validates Figma component node URLs, and emits TypeScript-checked .figma.tsx files. Publishing requires your Figma Organization/Enterprise account.',
      notes: [
        'Prepared and tested locally: 100% component coverage from packages/react/src/index.ts, strict URL validation, and Babel TSX parse verification on all generated .figma.tsx files.',
        'Owner action needed: paste published Figma component URLs into docs/figma/component-urls.json, run pnpm figma:connect --emit, verify with npx @figma/code-connect connect parse, and publish with FIGMA_ACCESS_TOKEN set in your shell.',
      ],
    },
    uk: {
      title: 'Figma Code Connect',
      summary: 'Зв’язування компонентів бібліотеки Figma з прикладами коду @umstack/react у Dev Mode.',
      details: 'Генерує docs/figma/figma.config.json і docs/figma/code-connect.manifest.json із живих експортів, перевіряє URL-и вузлів Figma й створює синтаксично перевірені файли .figma.tsx. Публікація потребує облікового запису Figma Organization або Enterprise.',
      notes: [
        'Підготовлено й протестовано локально: 100% покриття компонентів із packages/react/src/index.ts, сувора валідація URL та перевірка парсингу всіх згенерованих .figma.tsx через Babel.',
        'Дії власника: вставте URL опублікованих компонентів у docs/figma/component-urls.json, запустіть pnpm figma:connect --emit, перевірте через npx @figma/code-connect connect parse і опублікуйте з FIGMA_ACCESS_TOKEN у змінній середовища.',
      ],
    },
    commands: [
      'pnpm figma:connect --check',
      'pnpm figma:connect --emit',
      'npx @figma/code-connect connect parse --config docs/figma/figma.config.json',
      'FIGMA_ACCESS_TOKEN="<token>" npx @figma/code-connect connect publish --config docs/figma/figma.config.json',
    ],
    sampleOutputLabel: { en: 'Real local verification output (no Figma account needed)', uk: 'Реальний вивід локальної перевірки (без облікового запису Figma)' },
    sampleOutput: `Figma Code Connect files match source (137 components: 0 linked, 137 awaiting Figma URLs).`,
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
