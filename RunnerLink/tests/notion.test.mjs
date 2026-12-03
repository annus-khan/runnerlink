import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { notionMiddleware } from '../server/notion.mjs'

test('exports the date range and reuses the page on a repeat export', async () => {
  const calls = []
  const page = { url:'https://www.notion.so/runnerlink-example' }
  let saved = false
  const mock = async (url, init) => {
    const body = JSON.parse(init.body)
    calls.push({ url, body })
    if (url.endsWith('/query')) return Response.json({results:saved?[page]:[]})
    saved = true
    return Response.json(page)
  }
  const middleware = notionMiddleware({ token:'test-token', source:'10000000-0000-0000-0000-000000000001' }, mock)
  const server = createServer((req,res)=>middleware(req,res,()=>res.writeHead(404).end()))
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  try {
    const url = 'http://127.0.0.1:' + server.address().port + '/api/notion/export'
    const deadline = Date.parse('2026-12-04T12:00:00Z')
    const body = JSON.stringify({ id:'20000000-0000-4000-8000-000000000001', title:'Grocery pickup', deadline, duration:20 })
    const post = () => fetch(url, { method:'POST', headers:{'Content-Type':'application/json'}, body })
    assert.deepEqual(await (await fetch(url)).json(), {configured:true})
    assert.deepEqual(await (await post()).json(), page)
    assert.deepEqual(await (await post()).json(), page)
    assert.equal(calls.filter(call=>call.url.endsWith('/pages')).length, 1)
    assert.deepEqual(calls[1].body.properties.Timeline.date, {
      start:'2026-12-04T11:40:00.000Z',end:'2026-12-04T12:00:00.000Z'
    })
    const blocked = await fetch(url, { method:'POST', headers:{ 'Content-Type':'application/json', Origin:'https://example.test' }, body })
    assert.equal(blocked.status, 403)
    assert.equal(calls.length, 3)
  } finally {
    await new Promise(resolve=>server.close(resolve))
  }
})
