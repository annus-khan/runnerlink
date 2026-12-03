const endpoint = '/api/notion/export'
const uuid = /^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i
const loopbackHost = /^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/i

class ExportError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

async function readTask(request) {
  let body = ''
  for await (const chunk of request) {
    body += chunk
    if (Buffer.byteLength(body) > 4096) throw new ExportError(413, 'Task details exceed the export limit.')
  }
  let task
  try { task = JSON.parse(body) } catch { throw new ExportError(400, 'Invalid task details.') }
  if (!task || typeof task.id !== 'string' || !(uuid.test(task.id) || /^example-\d-\d{13}$/.test(task.id)) ||
      typeof task.title !== 'string' || !task.title.trim() || task.title.length > 90 ||
      !Number.isInteger(task.deadline) || !Number.isFinite(new Date(task.deadline).getTime()) ||
      !Number.isInteger(task.duration) || task.duration < 5 || task.duration > 240) {
    throw new ExportError(400, 'The task needs a valid title, duration and deadline.')
  }
  return task
}

export function notionMiddleware({ token, source }, send = fetch) {
  const dataSource = source?.trim().replaceAll('-', '')
  const configured = Boolean(token?.trim() && /^[a-f\d]{32}$/i.test(dataSource ?? ''))
  const pending = new Map()

  async function call(path, payload) {
    const response = await send('https://api.notion.com/v1/' + path, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + token.trim(),
        'Content-Type': 'application/json',
        'Notion-Version': '2026-03-11'
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(10000)
    })
    if (!response.ok) {
      const message = [401,403,404].includes(response.status)
        ? 'Check the Notion token and share the database with your integration.'
        : response.status === 400
          ? 'Check that the Notion data source has Name, Timeline and RunnerLink ID properties with the types listed in the README.'
          : 'Notion is temporarily unavailable. Try exporting again.'
      throw new ExportError(502, message)
    }
    return response.json()
  }

  async function exportTask(task) {
    const existing = await call('data_sources/' + dataSource + '/query', {
      page_size: 1, filter: { property: 'RunnerLink ID', rich_text: { equals: task.id } }
    })
    const page = existing.results[0] ?? await call('pages', {
      parent: { type: 'data_source_id', data_source_id: dataSource },
      properties: {
        Name: { title: [{ text: { content: task.title.trim() } }] },
        Timeline: { date: {
          start: new Date(task.deadline - task.duration * 60000).toISOString(),
          end: new Date(task.deadline).toISOString()
        } },
        'RunnerLink ID': { rich_text: [{ text: { content: task.id } }] }
      }
    })
    const url = new URL(page.url)
    if (url.protocol !== 'https:' || !/(^|\.)notion\.(so|site)$/.test(url.hostname)) {
      throw new ExportError(502, 'Notion did not return a usable page link.')
    }
    return { url: url.href }
  }

  return async (request, response, next) => {
    if (request.url?.split('?')[0] !== endpoint) return next()
    const reply = (status, body) => {
      response.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
      response.end(JSON.stringify(body))
    }
    if (!loopbackHost.test(request.headers.host ?? '') ||
        !['127.0.0.1','::1','::ffff:127.0.0.1'].includes(request.socket.remoteAddress) ||
        (request.headers.origin && !['http://', 'https://'].some(scheme => request.headers.origin === scheme + request.headers.host))) {
      return reply(403, { error: 'Notion export is available from the local RunnerLink server.' })
    }
    if (request.method === 'GET') return reply(200, { configured })
    if (request.method !== 'POST') return reply(405, { error: 'Unsupported request.' })
    if (!request.headers['content-type']?.startsWith('application/json')) return reply(415, { error: 'Expected JSON task details.' })
    if (!configured) return reply(503, { error: 'Configure the Notion integration in RunnerLink’s .env.local file and restart the server.' })
    try {
      const task = await readTask(request)
      let operation = pending.get(task.id)
      if (!operation) {
        operation = exportTask(task).finally(() => pending.delete(task.id))
        pending.set(task.id, operation)
      }
      reply(200, await operation)
    } catch (error) {
      reply(error instanceof ExportError ? error.status : 502, {
        error: error instanceof ExportError ? error.message : 'Could not reach Notion. Try exporting again.'
      })
    }
  }
}
