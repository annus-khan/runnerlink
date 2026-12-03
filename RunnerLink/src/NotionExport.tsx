import { CalendarRange } from 'lucide-react'
import { useEffect, useState } from 'react'
import { dateLabel, type Task } from './model'

const endpoint = '/api/notion/export'
export function NotionExport({ task }: { task: Task }) {
  const [configured, setConfigured] = useState<boolean>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [url, setUrl] = useState('')
  const start = task.deadline - task.duration * 60000

  useEffect(() => {
    const controller = new AbortController()
    fetch(endpoint, { signal: controller.signal })
      .then(response => response.json())
      .then(result => setConfigured(result.configured === true))
      .catch(() => { if (!controller.signal.aborted) setConfigured(false) })
    return () => controller.abort()
  }, [])

  async function exportTask() {
    setBusy(true)
    setError('')
    try {
      const { id, title, duration, deadline } = task
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: id.startsWith('example-') ? id + '-' + deadline : id, title, duration, deadline })
      })
      const result = await response.json()
      if (!response.ok || !result.url) throw new Error(result.error || 'Notion export failed. Try again.')
      setUrl(result.url)
    } catch (error) {
      setError(error instanceof Error && !(error instanceof SyntaxError) ? error.message : 'Notion export failed. Try again.')
    } finally {
      setBusy(false)
    }
  }

  return <section className="panel form-stack">
    <h2><CalendarRange size={20}/> Notion timeline</h2>
    <dl className="breakdown">
      <div><dt>Suggested start</dt><dd>{dateLabel(start)}</dd></div>
      <div><dt>Deadline</dt><dd>{dateLabel(task.deadline)}</dd></div>
    </dl>
    {configured === undefined && <p className="hint" role="status">Checking Notion setup…</p>}
    {configured === false && <p className="hint">Notion export is off. Set up the shared Notion database using the project README.</p>}
    {configured && <p className="hint">Send the task title and time window to the shared Notion database. The export is a snapshot.</p>}
    {error && <p className="callout" role="alert">{error}</p>}
    {url ? <a className="button secondary" href={url} target="_blank" rel="noreferrer">Open in Notion</a>
      : configured && <button className="button secondary" disabled={busy} onClick={()=>void exportTask()}>{busy?'Exporting…':'Export to Notion'}</button>}
  </section>
}
