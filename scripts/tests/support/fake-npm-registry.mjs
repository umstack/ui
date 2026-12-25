import { createServer } from 'node:http'
import { parentPort, workerData } from 'node:worker_threads'

// Runs in a worker because publish-tarballs.mjs blocks its own thread while pnpm uploads.
// Models npm's documented staging rules: one version index shared by staged and published
// versions, trusted publishing only for packages that exist, and approval by a person.

const published = new Map(Object.entries(workerData.published ?? {}).map(([name, versions]) => [name, new Set(versions)]))
const staged = new Map((workerData.staged ?? []).map(key => [key, 'stage-id-from-an-earlier-run']))
const failStaging = new Set(workerData.failStaging ?? [])
const uploads = []
let nextStageId = 1

function send(res, status, body) {
  res.writeHead(status, { 'content-type': 'application/json' })
  res.end(JSON.stringify(body))
}

async function readJson(req) {
  const chunks = []
  for await (const chunk of req) chunks.push(chunk)
  return chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {}
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url, 'http://127.0.0.1')
  const pathname = decodeURIComponent(url.pathname)

  if (pathname === '/github-id-token') return send(res, 200, { value: 'fake-github-id-token' })

  const exchange = /^\/-\/npm\/v1\/oidc\/token\/exchange\/package\/(.+)$/.exec(pathname)
  if (exchange) {
    if (!published.has(exchange[1])) return send(res, 404, { message: 'OIDC token exchange error - package not found' })
    return send(res, 201, { token: `trusted-${exchange[1]}` })
  }

  const stage = /^\/-\/stage\/package\/(.+)$/.exec(pathname)
  const name = stage ? stage[1] : pathname.slice(1)
  if ((stage && req.method === 'POST') || (!stage && req.method === 'PUT')) {
    const [version] = Object.keys((await readJson(req)).versions)
    const key = `${name}@${version}`
    uploads.push({ key, stage: Boolean(stage), authorization: req.headers.authorization })
    if (failStaging.has(key)) return send(res, 400, { error: 'Fake registry rejected this upload' })
    if (staged.has(key)) {
      return send(res, 409, { success: false, error: `Cannot publish over previously staged version "${version}".` })
    }
    if (published.get(name)?.has(version)) {
      return send(res, 403, { error: `You cannot publish over the previously published versions: ${version}.` })
    }
    if (stage) {
      const stageId = `00000000-0000-4000-8000-${String(nextStageId++).padStart(12, '0')}`
      staged.set(key, stageId)
      return send(res, 201, { stageId })
    }
    published.set(name, (published.get(name) ?? new Set()).add(version))
    return send(res, 201, { ok: true })
  }

  const versions = published.get(name)
  if (req.method === 'GET' && versions) {
    return send(res, 200, { name, versions: Object.fromEntries([...versions].map(version => [version, { name, version }])) })
  }
  return send(res, 404, { error: 'Not found' })
})

parentPort.on('message', message => {
  if (message.type === 'approve') {
    const { name, version } = message
    staged.delete(`${name}@${version}`)
    published.set(name, (published.get(name) ?? new Set()).add(version))
  } else if (message.type === 'allow-staging') {
    failStaging.clear()
  }
  parentPort.postMessage({ uploads: [...uploads], staged: [...staged.keys()] })
})

server.listen(0, '127.0.0.1', () => parentPort.postMessage({ port: server.address().port }))
