import plugin from '../dist/index.js'
import { file, tester } from './support.ts'

const missing = [{ messageId: 'missing' }]
const react = (jsx: string, extra?: string) => file('react', 'Button, ToggleButton, Link, Tooltip, Spinner, Stack', jsx, extra)

tester.run('button-accessible-name', plugin.rules['button-accessible-name'], {
  valid: [
    { name: 'aria-label', code: react(`<Button iconOnly aria-label="Delete"><svg /></Button>`) },
    { name: 'dynamic aria-label', code: react(`<Button iconOnly aria-label={t('delete')}><svg /></Button>`) },
    { name: 'aria-labelledby', code: react(`<Button iconOnly aria-labelledby="row-1"><svg /></Button>`) },
    { name: 'title', code: react(`<Button iconOnly title="Delete"><svg /></Button>`) },
    { name: 'visible text beside an icon', code: react(`<Button startContent={<svg />}>Delete</Button>`) },
    { name: 'symbol text', code: react(`<Button iconOnly>×</Button>`) },
    { name: 'text in startContent', code: react(`<Button startContent="Delete" />`) },
    { name: 'visually hidden text', code: react(`<Button iconOnly><svg aria-hidden="true" /><span className="sr-only">Delete</span></Button>`) },
    { name: 'svg title', code: react(`<Button iconOnly><svg><title>Delete</title><path /></svg></Button>`) },
    { name: 'image alternative', code: react(`<Button iconOnly><img src="x.png" alt="Delete" /></Button>`) },
    { name: 'unknown expression', code: react(`<Button iconOnly>{children}</Button>`) },
    { name: 'text in one branch', code: react(`<Button>{narrow ? <svg /> : 'Delete'}</Button>`) },
    { name: 'spread props', code: react(`<Button iconOnly {...props}><svg /></Button>`) },
    { name: 'component that may render text', code: react(`<Button iconOnly><DeleteAction /></Button>`, `import { DeleteAction } from './actions'`) },
    { name: 'labelled icon', code: react(`<Button iconOnly><Trash aria-label="Delete" /></Button>`, `import { Trash } from 'lucide-react'`) },
    { name: 'icon defined in this file', code: react(`<Button iconOnly><TrashIcon /></Button>`, `const TrashIcon = () => <svg><title>Delete</title></svg>`) },
    { name: 'own icon without iconOnly', code: react(`<Button><TrashIcon /></Button>`, `import { TrashIcon } from './icons'`) },
    { name: 'spinner with its own label', code: react(`<Button><Spinner /></Button>`) },
    { name: 'inside a label', code: react(`<label>Delete <Button iconOnly><svg /></Button></label>`) },
    { name: 'empty button given to another component', code: react(`<Menu render={<Button variant="flat" />}>Open</Menu>`) },
    { name: 'raw HTML content', code: react(`<Button dangerouslySetInnerHTML={{ __html: label }} />`) },
    { name: 'Button from another library', code: `import { Button } from './button'\nexport const view = () => <Button iconOnly><svg /></Button>` },
    { name: 'shadowed import', code: `import { Button } from '@umstack/react'\nexport const view = ({ Button }) => <Button iconOnly><svg /></Button>` },
    { name: 'Remix label', code: file('remix', 'Button', `<Button setup={{ iconOnly: true }} aria-label="Delete"><svg /></Button>`) },
  ],
  invalid: [
    { name: 'inline svg', code: react(`<Button iconOnly><svg aria-hidden="true"><path d="M0 0" /></svg></Button>`), errors: missing },
    { name: 'icon without the iconOnly prop', code: react(`<Button><svg /></Button>`), errors: missing },
    { name: 'icon package', code: react(`<Button><Trash size={16} /></Button>`, `import { Trash } from 'lucide-react'`), errors: missing },
    { name: 'icon package namespace', code: react(`<Button><Icons.Trash /></Button>`, `import * as Icons from '@tabler/icons-react'`), errors: missing },
    { name: 'own icon with iconOnly', code: react(`<Button iconOnly><TrashIcon /></Button>`, `import { TrashIcon } from './icons'`), errors: missing },
    { name: 'icon in startContent only', code: react(`<Button startContent={<svg />} />`), errors: missing },
    { name: 'icons in both branches', code: react(`<Button iconOnly>{open ? <svg /> : <svg className="closed" />}</Button>`), errors: missing },
    { name: 'image with an empty alternative', code: react(`<Button iconOnly><img src="x.png" alt="" /></Button>`), errors: missing },
    { name: 'blank label', code: react(`<Button iconOnly aria-label=""><svg /></Button>`), errors: missing },
    { name: 'text hidden from assistive technology', code: react(`<Button><span aria-hidden="true">x</span></Button>`), errors: missing },
    { name: 'empty button', code: react(`<Stack><Button iconOnly onClick={close} /></Stack>`), errors: missing },
    { name: 'tooltip is a description', code: react(`<Tooltip content="Delete"><Button iconOnly><svg /></Button></Tooltip>`), errors: missing },
    { name: 'toggle button and link', code: react(`<><ToggleButton iconOnly><svg /></ToggleButton><Link href="/"><svg /></Link></>`), errors: [...missing, ...missing] },
    { name: 'renamed import', code: `import { Button as UmButton } from '@umstack/react/button'\nexport const view = () => <UmButton iconOnly><svg /></UmButton>`, errors: missing },
    { name: 'namespace import', code: `import * as Um from '@umstack/react'\nexport const view = () => <Um.Button iconOnly><svg /></Um.Button>`, errors: missing },
    { name: 'Remix setup', code: file('remix', 'Button', `<Button setup={{ iconOnly: true }}><TrashIcon /></Button>`, `import { TrashIcon } from '../icons'`), errors: missing },
    { name: 'Solid', code: file('solid', 'Button', `<Button iconOnly onClick={close}><svg /></Button>`), errors: missing },
  ],
})
