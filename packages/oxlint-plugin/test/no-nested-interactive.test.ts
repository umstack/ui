import { file, testRule } from './support.ts'

const nested = [{ messageId: 'nested' }]
const react = (jsx: string) => file('react', 'Button, ButtonGroup, CopyButton, Link, NavLink, ToggleButton, Stack, Tooltip, Card, Modal', jsx)

testRule('no-nested-interactive', {
  valid: [
    { name: 'sibling buttons in ButtonGroup', code: react(`<ButtonGroup><Button>One</Button><Button>Two</Button></ButtonGroup>`) },
    { name: 'button inside Tooltip', code: react(`<Tooltip content="Save"><Button>Save</Button></Tooltip>`) },
    { name: 'button and link side by side in Card', code: react(`<Card><Link href="/a">View</Link><Button>Edit</Button></Card>`) },
    { name: 'non-interactive anchor without href', code: react(`<Button><a>Label</a></Button>`) },
    { name: 'hidden input inside button', code: react(`<Button><input type="hidden" name="x" value="1" />Submit</Button>`) },
    { name: 'button inside callback prop', code: react(`<Button onClick={() => render(<Button>Modal</Button>)}>Open</Button>`) },
    { name: 'button inside Modal nested in JSX', code: react(`<Link href="/"><Modal open><Button>Close</Button></Modal></Link>`) },
    { name: 'plain span inside Link', code: react(`<Link href="/courses"><span>Courses</span></Link>`) },
  ],
  invalid: [
    { name: 'Button inside Button', code: react(`<Button><Button>Inner</Button></Button>`), errors: nested },
    { name: 'Button inside Link', code: react(`<Link href="/courses"><Button>Open</Button></Link>`), errors: nested },
    { name: 'Link inside Button', code: react(`<Button><Link href="/help">Help</Link></Button>`), errors: nested },
    { name: 'native button inside Link', code: react(`<Link href="/a"><button type="button">Copy</button></Link>`), errors: nested },
    { name: 'Button inside native anchor with href', code: react(`<a href="/a"><Button>Go</Button></a>`), errors: nested },
    { name: 'CopyButton inside native button through Stack', code: react(`<button type="button"><Stack><CopyButton text="hi" /></Stack></button>`), errors: nested },
    { name: 'NavLink inside ToggleButton', code: react(`<ToggleButton><NavLink href="/home">Home</NavLink></ToggleButton>`), errors: nested },
    { name: 'Button inside startContent of Button', code: react(`<Button startContent={<Button>X</Button>}>Label</Button>`), errors: nested },
    { name: 'native input inside Button', code: react(`<Button><input type="checkbox" />Choose</Button>`), errors: nested },
    { name: 'Remix nested Button in Link', code: file('remix', 'Button, Link', `<Link href="/a"><Button>Click</Button></Link>`), errors: nested },
    { name: 'Solid nested Link in Button', code: file('solid', 'Button, Link', `<Button><Link href="/a">Click</Link></Button>`), errors: nested },
  ],
})
