import { file, testRule } from './support.ts'

const rawColor = [{ messageId: 'rawColor' }]
const react = (jsx: string) => file('react', 'Button, Card, ColorPicker', jsx)

testRule('no-raw-colors', {
  valid: [
    { name: 'design token in style object', code: react(`<Card style={{ backgroundColor: 'var(--um-content1)', color: 'var(--um-foreground)' }} />`) },
    { name: 'design token with CSS fallback', code: react(`<div style={{ border: '1px solid var(--um-default-200, #e4e4e7)', background: 'var(--um-content1, #ffffff)' }} />`) },
    { name: 'CSS keyword values', code: react(`<div style={{ color: 'inherit', backgroundColor: 'transparent', borderColor: 'currentColor' }} />`) },
    { name: 'custom property definition in style', code: react(`<div style={{ '--um-primary': '#006fee' } as never} />`) },
    { name: 'semantic color prop on umstack Button', code: react(`<Button color="primary">Save</Button>`) },
    { name: 'ColorPicker data value hex', code: react(`<ColorPicker label="Accent" defaultValue="#006fee" swatches={[{ value: '#17c964', label: 'Green' }]} />`) },
    { name: 'dynamic style expression', code: react(`<div style={{ color: dynamicColor }} />`) },
    { name: 'non-color style properties', code: react(`<div style={{ display: 'flex', gap: '0.5rem', borderRadius: '8px' }} />`) },
    { name: 'SVG currentColor and none', code: react(`<svg fill="none" stroke="currentColor"><path d="M0 0" /></svg>`) },
    { name: 'Remix string style with token', code: file('remix', 'Card', `<Card style="color: var(--um-foreground); background: var(--um-content1)" />`) },
  ],
  invalid: [
    {
      name: 'hex color in style object',
      code: react(`<div style={{ color: '#006fee' }}>Text</div>`),
      errors: [{ messageId: 'rawColor', suggestions: [{ messageId: 'useToken', output: react(`<div style={{ color: 'var(--um-primary)' }}>Text</div>`) }] }],
    },
    {
      name: 'rgb color in backgroundColor',
      code: react(`<div style={{ backgroundColor: 'rgb(255, 255, 255)' }} />`),
      errors: rawColor,
    },
    {
      name: 'hsl color in border shorthand',
      code: react(`<div style={{ border: '1px solid hsl(212 100% 47%)' }} />`),
      errors: rawColor,
    },
    {
      name: 'named CSS color in style object',
      code: react(`<div style={{ color: 'red' }}>Error</div>`),
      errors: [{ messageId: 'rawColor', suggestions: [{ messageId: 'useToken', output: react(`<div style={{ color: 'var(--um-danger)' }}>Error</div>`) }] }],
    },
    {
      name: 'oklch color in style object',
      code: react(`<div style={{ background: 'oklch(0.6 0.15 240)' }} />`),
      errors: rawColor,
    },
    {
      name: 'Remix / Solid string style with hex',
      code: file('remix', 'Card', `<Card style="background-color: #ffffff; border: 1px solid #d4d4d8" />`),
      errors: [...rawColor, ...rawColor],
    },
    {
      name: 'SVG fill with raw hex',
      code: react(`<svg fill="#ff0000"><circle r="4" /></svg>`),
      errors: [{ messageId: 'rawColor', suggestions: [{ messageId: 'useToken', output: react(`<svg fill="var(--um-foreground)"><circle r="4" /></svg>`) }] }],
    },
    {
      name: 'raw hex passed to color prop',
      code: react(`<Button color={'#006fee' as never}>Save</Button>`),
      errors: rawColor,
    },
  ],
})
