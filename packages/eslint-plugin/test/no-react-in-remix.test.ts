import plugin from '../dist/index.js'
import { tester } from './support.ts'

tester.run('no-react-in-remix', plugin.rules['no-react-in-remix'], {
  valid: [
    { name: 'Remix only', code: `import { on } from '@remix-run/component'\nimport { Button } from '@umstack/remix/button'` },
    { name: 'React only', code: `import { useState } from 'react'\nimport { Button } from '@umstack/react'` },
    { name: 'React Router is a React package', code: `import { useState } from 'react'\nimport { Link } from '@remix-run/react'` },
    { name: 'similar package names', code: `import { Button } from '@umstack/remix'\nimport x from 'react-is-not-this'` },
  ],
  invalid: [
    { name: 'hook', code: `import { useState } from 'react'\nimport { Button } from '@umstack/remix/button'`, errors: [{ messageId: 'react', data: { source: 'react' }, line: 1 }] },
    { name: 'types', code: `import type { Handle } from '@remix-run/component'\nimport type { ReactNode } from 'react'`, errors: [{ messageId: 'react', line: 2 }] },
    { name: 'other adapter and re-export', code: `import { on } from '@remix-run/component'\nimport { Modal } from '@umstack/react/modal'\nexport { createRoot } from 'react-dom/client'`, errors: [{ messageId: 'react', line: 2 }, { messageId: 'react', line: 3 }] },
  ],
})
