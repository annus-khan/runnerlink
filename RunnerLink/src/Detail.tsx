import { Clock3, MapPin, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { commission, dateLabel, isActive, money, payout, statusLabel, type Action, type Data, type Student, type Task } from './model'
import { NotionExport } from './NotionExport'
import { Breakdown } from './Market'
import { CategoryIcon } from './ui'

export function Detail({task,data,student,change,report,notify}:{task:Task;data:Data;student?:Student;change:(action:Action)=>void;report:(reason:string)=>void;notify:(message:string)=>void}) {
  const [note,setNote]=useState('')
  const [code,setCode]=useState('')
  const [photo,setPhoto]=useState<File>()
  const [rating,setRating]=useState('5')
  const [reason,setReason]=useState('')
  const [busy,setBusy]=useState(false)
  const owner=student?.id===task.requester
  const runner=student?.id===task.runner && Boolean(student)
  const available=task.status==='OPEN'&&task.deadline>Date.now()
  const name=(id:string)=>data.students.find(item=>item.id===id)?.name ?? 'Student'
  async function complete() {
    if (!note.trim() || code!=='2468') {notify('Enter a completion note and the demo handover code 2468.');return}
    if (photo && (!['image/jpeg','image/png','image/webp'].includes(photo.type) || photo.size>500000)) {notify('Choose a JPG, PNG or WebP image under 500 KB.');return}
    setBusy(true)
    try {
      const image=photo?await new Promise<string>((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=()=>reject(new Error('The image could not be read.'));reader.readAsDataURL(photo)}):undefined
      change({type:'complete',evidence:{note:note.trim(),code,photo:image}})
    } catch(error) {notify(error instanceof Error?error.message:'The image could not be read.')}
    finally {setBusy(false)}
  }
  return <div className="wrap page"><Link to="/explore">Explore campus tasks</Link><div className="detail-title"><CategoryIcon category={task.category}/><span className="status">{task.status==='OPEN'&&!available?'Expired':statusLabel[task.status]}</span>{task.seed&&<span className="hint">Demo listing</span>}</div><h1>{task.title}</h1><p className="lede">{task.category} · {task.campus}</p>
  <div className="form-layout"><div className="form-stack"><section className="panel"><h2>Task details</h2><p className="preserve">{task.description}</p><div className="detail-facts"><div><MapPin size={20}/><span><strong> pickup </strong>{task.pickup}</span></div><div><MapPin size={20}/><span><strong> handover </strong>{task.delivery}</span></div><div><Clock3 size={20}/><span><strong>{task.duration} minutes</strong>Due {dateLabel(task.deadline)}</span></div></div><p>Requested by <Link to={'/student/'+task.requester}>{name(task.requester)}</Link></p>{task.runner&&<p>Assigned runner <Link to={'/student/'+task.runner}>{name(task.runner)}</Link></p>}</section>
  {(owner||runner)&&task.evidence&&<section className="panel"><h2>Completion evidence</h2><p className="preserve">{task.evidence.note}</p><p>Demo handover code {task.evidence.code}</p>{task.evidence.photo&&<img className="evidence" src={task.evidence.photo} alt="Runner’s completion evidence"/>}</section>}
  {runner&&task.status==='IN_PROGRESS'&&<form className="panel form-stack" onSubmit={e=>{e.preventDefault();void complete()}}><h2>Submit completion evidence</h2><p className="hint">For the demo, use handover code 2468.</p><button type="button" className="button secondary" onClick={()=>{setNote('Collected the prepaid order and handed it over at the agreed meeting point.');setCode('2468')}}>Use demo evidence</button><label>Completion note<textarea required maxLength={500} value={note} onChange={e=>setNote(e.target.value)}/></label><label>Handover code<input required inputMode="numeric" maxLength={4} value={code} onChange={e=>setCode(e.target.value)}/></label><label>Photo (optional, up to 500 KB)<input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>setPhoto(e.target.files?.[0])}/></label><button className="button primary" disabled={busy}>{busy?'Reading photo…':'Submit completion'}</button></form>}
  {(owner||runner)&&task.runner&&<NotionExport task={task}/>}
  {student&&<details className="panel"><summary>Report a task or issue</summary><form className="form-stack spaced" onSubmit={e=>{e.preventDefault();if(reason.trim()){report(reason.trim());setReason('')}}}><label>Reason<textarea required maxLength={500} value={reason} onChange={e=>setReason(e.target.value)}/></label><button className="button secondary">Submit demo report</button></form></details>}</div>
  <section className="panel form-stack payment"><div><small>Runner payout</small><p className="big-number">{money(payout(task.fee))}</p></div><Breakdown fee={task.fee}/><p className="hint"><ShieldCheck size={16}/> Demo payments only. Any goods are prepaid.</p>
  {!student&&available&&<Link className="button primary" to={'/auth?next='+encodeURIComponent('/task/'+task.id)}>Sign in to accept</Link>}
  {student&&!owner&&available&&<button className="button primary" onClick={()=>change({type:'accept'})}>Accept task</button>}
  {owner&&task.status==='OPEN'&&<button className="button secondary" onClick={()=>{if(window.confirm('Cancel this open task?'))change({type:'cancel'})}}>Cancel task</button>}
  {runner&&task.status==='ACCEPTED'&&<button className="button primary" onClick={()=>change({type:'start'})}>Start task</button>}
  {owner&&task.status==='AWAITING_CONFIRMATION'&&<button className="button primary" onClick={()=>change({type:'confirm'})}>Confirm handover and release demo payment</button>}
  {task.status==='DISPUTED'&&<p className="callout">This task is disputed. Simulated payment is on hold.</p>}
  {isActive(task)&&task.status==='AWAITING_CONFIRMATION'&&!owner&&<p className="callout">Waiting for requester confirmation.</p>}
  {task.released!==undefined&&<p className="callout">{money(payout(task.fee))} released to the runner in the demo ledger. RunnerLink commission {money(commission(task.fee))}.</p>}
  {owner&&task.status==='COMPLETED'&&(task.rating?<p>Runner rating {task.rating} / 5</p>:<form className="form-stack" onSubmit={e=>{e.preventDefault();change({type:'rate',rating:Number(rating)})}}><label>Rate the runner (optional)<select value={rating} onChange={e=>setRating(e.target.value)}>{[5,4,3,2,1].map(value=><option key={value} value={value}>{value} / 5</option>)}</select></label><button className="button secondary">Save rating</button></form>)}</section></div></div>
}
