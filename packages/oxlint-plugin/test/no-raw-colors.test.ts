import { file, testRule } from './support.ts'

const rawColor = [{ messageId: 'rawColor' }]
const react = (jsx: string, extra = '') => file('react', 'Button, Card, ColorPicker', jsx, extra)
const withToken = (output: string) => [{ messageId: 'rawColorWithToken', suggestions: [{ messageId: 'useToken', output }] }]

testRule('no-raw-colors', {
  valid: [
    { name: 'design token in style object', code: react(`<Card style={{ backgroundColor: 'var(--um-content1)', color: 'var(--um-foreground)' }} />`) },
    { name: 'design token with CSS fallback', code: react(`<div style={{ border: '1px solid var(--um-default-200, #e4e4e7)', background: 'var(--um-content1, #ffffff)' }} />`) },
    { name: 'nested fallbacks', code: react(`<div style={{ color: 'var(--um-danger, var(--app-danger, rgb(255 0 0)))' }} />`) },
    { name: 'a variable of the application', code: react(`<div style={{ color: 'var(--brand, #ff0000)', background: 'var(--red)' }} />`) },
    { name: 'a color function that gets its value from a variable', code: react(`<div style={{ color: 'rgb(var(--brand-rgb) / 50%)', background: 'rgb(from var(--um-primary) r g b / 20%)' }} />`) },
    { name: 'mixing a token with transparent', code: react(`<div style={{ background: 'color-mix(in srgb, var(--um-primary) 20%, transparent)' }} />`) },
    { name: 'CSS keyword values', code: react(`<div style={{ color: 'inherit', backgroundColor: 'transparent', borderColor: 'currentColor' }} />`) },
    { name: 'custom property definition in style', code: react(`<div style={{ '--um-primary': '#006fee' } as never} />`) },
    { name: 'semantic color prop on umstack Button', code: react(`<Button color="primary">Save</Button>`) },
    { name: 'ColorPicker data value hex', code: react(`<ColorPicker label="Accent" defaultValue="#006fee" swatches={[{ value: '#17c964', label: 'Green' }]} />`) },
    { name: 'dynamic style expression', code: react(`<div style={{ color: dynamicColor }} />`) },
    { name: 'non-color style properties', code: react(`<div style={{ display: 'flex', gap: '0.5rem', borderRadius: '8px', fontFamily: 'Tomato' }} />`) },
    { name: 'SVG currentColor and none', code: react(`<svg fill="none" stroke="currentColor"><path d="M0 0" /></svg>`) },
    { name: 'references whose id looks like a color', code: react(`<svg><path fill="url(#fade)" stroke="url(#add)" /></svg>`) },
    { name: 'a picture whose file name holds a color word', code: react(`<div style={{ background: 'url("/img/red.svg#fff") no-repeat' }} />`) },
    { name: 'a data URI in a style string', code: file('remix', 'Card', `<div style="background: url('data:image/svg+xml;utf8,<svg fill=red style=color:red>')" />`) },
    { name: 'black and white parts of an SVG mask', code: react(`<svg><mask id="hole"><rect fill="white" /><circle fill="#000" /></mask></svg>`) },
    { name: 'a color name that a foreign component may define itself', code: react(`<Tag color="gray" fill="gold" />`, `import { Tag } from 'other-ui'`) },
    { name: 'color of a three.js material, which cannot read CSS', code: react(`<meshStandardMaterial color="#ff0000" />`) },
    { name: 'the color of a pinned tab icon', code: react(`<link rel="mask-icon" color="#5bbad5" href="/icon.svg" />`) },
    { name: 'Remix string style with token', code: file('remix', 'Card', `<Card style="color: var(--um-foreground); background: var(--um-content1)" />`) },
  ],
  invalid: [
    {
      name: 'the value of an accent token',
      code: react(`<div style={{ color: '#006FEE' }}>Text</div>`),
      errors: withToken(react(`<div style={{ color: 'var(--um-primary)' }}>Text</div>`)),
    },
    {
      name: 'the value of an accent step in SVG',
      code: react(`<svg fill="#f31260"><circle r="4" fill="#fdd0df" /></svg>`),
      errors: [
        ...withToken(react(`<svg fill="var(--um-danger)"><circle r="4" fill="#fdd0df" /></svg>`)),
        ...withToken(react(`<svg fill="#f31260"><circle r="4" fill="var(--um-danger-100)" /></svg>`)),
      ],
    },
    { name: 'an accent value inside a longer value gets no suggestion', code: react(`<div style={{ border: '1px solid #006fee' }} />`), errors: [{ messageId: 'rawColorWithToken' }] },
    { name: 'a color without an equal token gets no suggestion', code: react(`<div style={{ color: 'red' }}>Error</div>`), errors: rawColor },
    { name: 'rgb color in backgroundColor', code: react(`<div style={{ backgroundColor: 'rgb(255, 255, 255)' }} />`), errors: rawColor },
    { name: 'hsl color in border shorthand', code: react(`<div style={{ border: '1px solid hsl(212 100% 47%)' }} />`), errors: rawColor },
    { name: 'oklch color in style object', code: react(`<div style={{ background: 'oklch(0.6 0.15 240)' }} />`), errors: rawColor },
    { name: 'gradient', code: react(`<div style={{ backgroundImage: 'linear-gradient(red, var(--um-primary))' }} />`), errors: rawColor },
    { name: 'a direct color next to a token', code: react(`<div style={{ borderInlineStartColor: 'color-mix(in srgb, var(--um-primary), white)' }} />`), errors: rawColor },
    { name: 'both sides of a condition', code: react(`<div style={{ color: failed ? 'red' : 'green' }} />`), errors: [...rawColor, ...rawColor] },
    { name: 'the word primary is not a CSS color, red is', code: react(`<div style={{ color: 'primary', background: 'red' }} />`), errors: rawColor },
    { name: 'Remix / Solid string style with hex', code: file('remix', 'Card', `<Card style="background-color: #ffffff; border: 1px solid #d4d4d8" />`), errors: [...rawColor, ...rawColor] },
    { name: 'gradient stop in SVG', code: react(`<svg><stop stopColor="#ff0000" /></svg>`), errors: rawColor },
    { name: 'hex passed to the color prop of a component', code: react(`<Button color={'#ff0000' as never}>Save</Button>`), errors: rawColor },
  ],
})
