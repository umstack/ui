import { collectWorkspaceCatalog, componentSlug } from './component-catalog-source.mjs'

const JSX_SCOPES = 'typescriptreact,javascriptreact,vue,svelte'
const HTML_SCOPES = 'html,vue,svelte,typescriptreact,javascriptreact'
const CSS_SCOPES = 'css,scss'
const TS_SCOPES = 'typescript,typescriptreact,javascript,javascriptreact'

/** Rich templates for the most frequently authored components. Every other exported component gets a generated snippet automatically. */
const RICH_JSX_TEMPLATES = {
  Button: {
    body: [
      '<Button variant="${1|solid,bordered,light,flat,faded,shadow,ghost|}" color="${2|primary,default,secondary,success,warning,danger|}" type="${3|button,submit,reset|}">',
      '\t${4:Save}',
      '</Button>$0',
    ],
    description: 'umstack Button with variant, semantic color, and explicit native type',
  },
  Input: {
    body: [
      '<Input',
      '\tlabel="${1:Email}"',
      '\tname="${2:email}"',
      '\ttype="${3|text,email,password,search,url,tel|}"',
      '\tplaceholder="${4:you@example.com}"',
      '\t${5:required}',
      '/>$0',
    ],
    description: 'umstack Input with accessible label and native form name',
  },
  Textarea: {
    body: [
      '<Textarea',
      '\tlabel="${1:Notes}"',
      '\tname="${2:notes}"',
      '\tdescription="${3:Add details}"',
      '/>$0',
    ],
    description: 'umstack Textarea with label and helper description',
  },
  Select: {
    body: [
      '<Select',
      '\tlabel="${1:Select an option}"',
      '\tname="${2:selection}"',
      '\tplaceholder="${3:Choose one}"',
      '\toptions={[',
      "\t\t{ value: '${4:one}', label: '${5:Option one}' },",
      "\t\t{ value: '${6:two}', label: '${7:Option two}' },",
      '\t]}',
      '/>$0',
    ],
    description: 'umstack Select with label and options array',
  },
  Checkbox: {
    body: ['<Checkbox name="${1:agree}" value="${2:yes}">${3:I agree}</Checkbox>$0'],
    description: 'umstack Checkbox with visible child label',
  },
  Switch: {
    body: ['<Switch name="${1:notifications}" value="${2:on}">${3:Enable notifications}</Switch>$0'],
    description: 'umstack Switch with visible child label',
  },
  Modal: {
    body: [
      '<Modal open={${1:open}} onOpenChange={${2:setOpen}}>',
      '\t<ModalHeader>${3:Dialog title}</ModalHeader>',
      '\t<ModalBody>${4:Dialog content}</ModalBody>',
      '\t<ModalFooter>',
      '\t\t<Button type="button" variant="light" data-dialog-close="cancel">${5:Cancel}</Button>',
      '\t\t<Button type="button" color="primary" data-dialog-close="confirm">${6:Confirm}</Button>',
      '\t</ModalFooter>',
      '</Modal>$0',
    ],
    description: 'umstack Modal with Header, Body, Footer, and controlled open state',
  },
  AlertDialog: {
    body: [
      '<AlertDialog open={${1:open}} onOpenChange={${2:setOpen}} dismissable={false} keyboardDismissDisabled>',
      '\t<AlertDialogHeader>',
      '\t\t<AlertDialogHeading>${3:Confirm removal?}</AlertDialogHeading>',
      '\t</AlertDialogHeader>',
      '\t<AlertDialogBody>${4:This action cannot be undone.}</AlertDialogBody>',
      '\t<AlertDialogFooter>',
      '\t\t<Button type="button" variant="light" data-dialog-close="cancel">${5:Cancel}</Button>',
      '\t\t<Button type="button" color="danger" data-dialog-close="confirm">${6:Remove}</Button>',
      '\t</AlertDialogFooter>',
      '</AlertDialog>$0',
    ],
    description: 'umstack AlertDialog with accessible heading and explicit choice actions',
  },
  Drawer: {
    body: [
      '<Drawer open={${1:open}} onOpenChange={${2:setOpen}} placement="${3|right,left,top,bottom|}">',
      '\t<DrawerHeader>${4:Details}</DrawerHeader>',
      '\t<DrawerBody>${5:Panel content}</DrawerBody>',
      '\t<DrawerFooter>',
      '\t\t<Button type="button" variant="light" data-dialog-close="close">${6:Close}</Button>',
      '\t</DrawerFooter>',
      '</Drawer>$0',
    ],
    description: 'umstack Drawer with Header, Body, and Footer',
  },
  Card: {
    body: [
      '<Card>',
      '\t<CardHeader><h2>${1:Title}</h2></CardHeader>',
      '\t<CardBody><p>${2:Card content}</p></CardBody>',
      '\t<CardFooter>${3}</CardFooter>',
      '</Card>$0',
    ],
    description: 'umstack Card with Header, Body, and Footer',
  },
  Tabs: {
    body: [
      '<Tabs defaultSelectedKey="${1:overview}">',
      '\t<TabList aria-label="${2:Sections}">',
      '\t\t<Tab id="${1:overview}">${3:Overview}</Tab>',
      '\t\t<Tab id="${4:details}">${5:Details}</Tab>',
      '\t</TabList>',
      '\t<TabPanel id="${1:overview}">${6:Overview content}</TabPanel>',
      '\t<TabPanel id="${4:details}">${7:Details content}</TabPanel>',
      '</Tabs>$0',
    ],
    description: 'umstack Tabs with accessible TabList and TabPanels',
  },
  Form: {
    body: [
      '<Form onSubmit={${1:handleSubmit}}>',
      '\t${2}',
      '\t<Button type="submit" color="primary">${3:Submit}</Button>',
      '</Form>$0',
    ],
    description: 'umstack Form with explicit submit button',
  },
  Alert: {
    body: [
      '<Alert color="${1|primary,success,warning,danger,default|}" title="${2:Notice}">',
      '\t${3:Details about this status.}',
      '</Alert>$0',
    ],
    description: 'umstack Alert with semantic color and title',
  },
  Link: {
    body: ['<Link href="${1:/path}">${2:Open page}</Link>$0'],
    description: 'umstack Link with href',
  },
  Tooltip: {
    body: ['<Tooltip content="${1:Helpful description}">${2:<Button type="button">Action</Button>}</Tooltip>$0'],
    description: 'umstack Tooltip wrapping a trigger',
  },
}

const SELF_CLOSING_COMPONENTS = new Set([
  'Divider',
  'Spacer',
  'Skeleton',
  'Spinner',
  'Progress',
  'ProgressCircle',
  'Input',
  'Textarea',
  'NumberInput',
  'InputOTP',
  'Calendar',
  'DateInput',
  'DatePicker',
  'ColorPicker',
  'MaskedInput',
  'MoneyField',
  'PhoneField',
  'SearchInput',
  'Slider',
  'Image',
  'Avatar',
  'User',
  'MenuDivider',
])

const KEY_THEME_TOKENS = [
  '--um-primary',
  '--um-primary-foreground',
  '--um-secondary',
  '--um-success',
  '--um-warning',
  '--um-danger',
  '--um-background',
  '--um-foreground',
  '--um-content1',
  '--um-content2',
  '--um-divider',
  '--um-focus',
  '--um-radius-small',
  '--um-radius-medium',
  '--um-radius-large',
]

/**
 * Generates a VS Code `.code-snippets` object directly from the live workspace catalog
 * so newly added components and tokens are covered automatically.
 */
export function buildVsCodeSnippets(catalog = collectWorkspaceCatalog()) {
  const snippets = {}

  // 1. Adapter & CSS import snippets
  const importTargets = [
    ['react', '@umstack/react'],
    ['remix', '@umstack/remix'],
    ['solid', '@umstack/solid'],
    ['vue', '@umstack/vue'],
    ['svelte', '@umstack/svelte'],
    ['angular', '@umstack/angular'],
  ]
  for (const [id, pkg] of importTargets) {
    snippets[`umstack: Import from ${pkg}`] = {
      scope: TS_SCOPES,
      prefix: `um-import-${id}`,
      body: [`import { \${1:Button} } from '${pkg}'$0`],
      description: `Import components from ${pkg}`,
    }
  }
  snippets['umstack: Register Web Components'] = {
    scope: TS_SCOPES,
    prefix: 'um-import-web',
    body: ["import '@umstack/web'$0"],
    description: 'Register all um-* Custom Elements and load shared CSS',
  }
  snippets['umstack: Import shared CSS'] = {
    scope: TS_SCOPES,
    prefix: 'um-import-css',
    body: ["import '@umstack/core/css'$0"],
    description: 'Import umstack shared theme tokens and component styles',
  }

  // 2. JSX / framework component snippets for every exported component
  for (const name of catalog.components) {
    const slug = componentSlug(name)
    const rich = RICH_JSX_TEMPLATES[name]
    if (rich) {
      snippets[`umstack: ${name}`] = {
        scope: JSX_SCOPES,
        prefix: [`um-${slug}`, `um${name}`],
        body: rich.body,
        description: rich.description,
      }
      continue
    }
    const body = SELF_CLOSING_COMPONENTS.has(name)
      ? [`<${name} \${1}/>$0`]
      : [`<${name}\${1}>`, '\t${2}', `</${name}>$0`]
    snippets[`umstack: ${name}`] = {
      scope: JSX_SCOPES,
      prefix: [`um-${slug}`, `um${name}`],
      body,
      description: `umstack ${name} component`,
    }
  }

  // 3. Web Component HTML snippets for every registered um-* element
  for (const [tag, componentName] of Object.entries(catalog.webTags)) {
    const slug = tag.replace(/^um-/, '')
    snippets[`umstack Web: <${tag}>`] = {
      scope: HTML_SCOPES,
      prefix: `um-el-${slug}`,
      body: [`<${tag}\${1}>\${2}</${tag}>$0`],
      description: `umstack Web Component <${tag}> (${componentName})`,
    }
  }

  // 4. CSS theme override & token snippets from core CSS
  snippets['umstack CSS: Theme override block'] = {
    scope: CSS_SCOPES,
    prefix: 'um-theme',
    body: [
      ':root {',
      '\t--um-primary: ${1:#006fee};',
      '\t--um-primary-foreground: ${2:#ffffff};',
      '\t--um-focus: var(--um-primary);',
      '}',
      '',
      '[data-theme="dark"] {',
      '\t--um-primary: ${3:#338ef7};',
      '\t--um-primary-foreground: ${4:#ffffff};',
      '}',
      '$0',
    ],
    description: 'Override umstack light and dark theme tokens in CSS',
  }

  const availableTokens = new Set(catalog.themeTokens)
  const tokenChoices = KEY_THEME_TOKENS.filter(token => availableTokens.has(token))
  if (tokenChoices.length > 0) {
    snippets['umstack CSS: Design token var()'] = {
      scope: `${CSS_SCOPES},${JSX_SCOPES}`,
      prefix: 'um-var',
      body: [`var(\${1|${tokenChoices.join(',')}|})$0`],
      description: 'Insert an umstack CSS custom property from packages/core/src/css/theme.css',
    }
  }

  return snippets
}

export function renderVsCodeSnippetsFile(catalog = collectWorkspaceCatalog()) {
  return `${JSON.stringify(buildVsCodeSnippets(catalog), null, 2)}\n`
}
