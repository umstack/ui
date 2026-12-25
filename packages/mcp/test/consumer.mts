// This is checked separately with NodeNext resolution to protect the published declarations.
import { createServer, stderrLogger } from '../dist/server.js'
import type { Catalog, CreateServerOptions, SdkLogger } from '../dist/server.js'
import { checkCode, findComponent } from '../dist/tools.js'
import type { CodeCheckResult, ComponentMatch, PropsManifest } from '../dist/tools.js'

const catalog: Catalog = { version: '0.1.0', frameworks: [], components: [], guides: [] }
const logger: SdkLogger = stderrLogger
const options: CreateServerOptions = { logger }
const server = createServer(catalog, options)
const check: CodeCheckResult = checkCode('<Button>Save</Button>', 'react')
const matches: ComponentMatch[] = findComponent({ need: 'choose many from 500' }, { propsManifest: undefined as PropsManifest | undefined })
void check
void matches
void server.close()
