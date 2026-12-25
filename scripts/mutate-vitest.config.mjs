import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const target = process.env.UMSTACK_MUTATE_TARGET ? resolve(process.env.UMSTACK_MUTATE_TARGET) : null
const mutatedFile = process.env.UMSTACK_MUTATE_FILE ? resolve(process.env.UMSTACK_MUTATE_FILE) : null

export default {
  plugins: target && mutatedFile
    ? [{
        name: 'umstack-mutation-override',
        enforce: 'pre',
        load(id) {
          const clean = id.split('?')[0]
          if (clean && resolve(clean) === target) {
            return readFileSync(mutatedFile, 'utf8')
          }
          return null
        },
      }]
    : [],
  test: {
    environment: 'jsdom',
    include: ['src/**/__tests__/**/*.test.ts'],
  },
}
