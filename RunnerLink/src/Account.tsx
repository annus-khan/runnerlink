import { CircleCheck, MapPin, Plus, Wallet } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { campusFor, dateLabel, earnings, money, payout, type Data, type Student } from './model'
import { activeDeadline, TaskGrid, TaskRows } from './Market'

export function Auth({onSign,onRegister}:{onSign:(email:string)=>void;onRegister:(student:Omit<Student,'id'>)=>void}) {
  const [params,setParams]=useSearchParams()
  const joining=params.has('join')
  function send(event:FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const values=new FormData(event.currentTarget)
    const get=(key:string)=>String(values.get(key)??'').trim()
    if (joining) onRegister({name:get('name'),email:get('email'),university:get('university'),area:get('area'),bio:get('bio'),skills:get('skills').split(',').map(skill=>skill.trim()).filter(Boolean)})
    else onSign(get('email'))
  }
  return <div className="wrap page narrow"><p className="eyebrow">Student community</p><h1>{joining?'Join your campus':'Sign in'}</h1><p className="lede">Demo accounts work in this browser. Email and student verification are simulated. Use a fictional university email.</p>
    <div className="grid two"><button className="button secondary" onClick={()=>onSign('alex@example.test')}>Try Alex · requester</button><button className="button secondary" onClick={()=>onSign('sam@example.test')}>Try Sam · runner</button></div>
    <form key={String(joining)} className="panel form-stack spaced" onSubmit={send}>
      {joining&&<label>First name<input name="name" required maxLength={40} autoComplete="off"/></label>}
      <label>University email<input name="email" required type="email" maxLength={100} autoComplete="off" placeholder="name@university.ac.uk"/></label>
      {joining&&<><label>University<input name="university" required maxLength={80} defaultValue="UCL"/></label><label>Accommodation or general campus area<input name="area" required maxLength={80} placeholder="Bloomsbury"/></label><label>Profile description<textarea name="bio" required maxLength={400}/></label><label>Task skills (optional, comma separated)<input name="skills" maxLength={140}/></label></>}
      <button className="button primary">{joining?'Create demo account':'Sign in to demo account'}</button>
      <button type="button" className="link-button" onClick={()=>{const next=new URLSearchParams(params);if(joining)next.delete('join');else next.set('join','1');setParams(next)}}>{joining?'Already have a local account? Sign in':'Create a demo account'}</button></form></div>
}
export function Dashboard({data,student}:{data:Data;student:Student}) {
  const [mode,setMode]=useState<'requester'|'runner'>(student.id==='sam'?'runner':'requester')
  const tasks=data.tasks.filter(task=>mode==='requester'?task.requester===student.id:task.runner===student.id)
  const deadlines=tasks.filter(activeDeadline).sort((a,b)=>a.deadline-b.deadline)
  const recent=[...tasks].sort((a,b)=>b.changed-a.changed).slice(0,4)
  const nearby=data.tasks.filter(task=>task.campus===campusFor(student)&&task.status==='OPEN'&&task.deadline>Date.now()&&task.requester!==student.id).slice(0,3)
  const pay=earnings(data.tasks,student.id)
  return <div className="wrap page"><div className="section-head"><div><p className="location"><MapPin size={16}/>{campusFor(student)}</p><h1>Hi, {student.name}.</h1><p className="lede">Make campus life fit your day.</p></div><div className="actions"><Link className="button primary" to="/post"><Plus size={19}/>Post a task</Link><Link className="button secondary" to="/explore">Browse nearby tasks</Link></div></div>
  <div className="segmented" aria-label="Dashboard mode">{(['requester','runner'] as const).map(role=><button key={role} aria-pressed={mode===role} onClick={()=>setMode(role)}>{role==='runner'?'Runner':'Requester'}</button>)}</div>
  <div className="grid two"><section className="panel"><h2>Active tasks</h2><TaskRows tasks={deadlines.slice(0,4)}/><Link to="/mine">View my tasks</Link></section><section className="panel"><Wallet size={23}/><h2>Demo earnings</h2><p className="big-number">{money(pay.total)}</p><p>{money(pay.pending)} pending</p><Link to="/earnings">View earnings</Link></section><section className="panel"><h2>Recent activity</h2><TaskRows tasks={recent}/></section><section className="panel"><h2>Upcoming deadlines</h2><TaskRows tasks={deadlines.slice(0,3)}/></section></div>
  <div className="section-head spaced"><h2>Nearby tasks</h2><Link to="/explore">Explore all</Link></div><TaskGrid tasks={nearby} data={data}/></div>
}
export function MyTasks({data,student}:{data:Data;student:Student}) {
  const order=(a:{changed:number},b:{changed:number})=>b.changed-a.changed
  return <div className="wrap page"><h1>My tasks</h1><p className="lede">Follow the tasks you posted and the ones you accepted.</p><div className="grid two"><section className="panel"><h2>Requested</h2><TaskRows tasks={data.tasks.filter(t=>t.requester===student.id).sort(order)}/><Link to="/post">Post a task</Link></section><section className="panel"><h2>Running</h2><TaskRows tasks={data.tasks.filter(t=>t.runner===student.id).sort(order)}/><Link to="/explore">Find a task</Link></section></div></div>
}
export function Earnings({data,student}:{data:Data;student:Student}) {
  const info=earnings(data.tasks,student.id)
  return <div className="wrap page"><p className="eyebrow">Runner</p><h1>Demo earnings</h1><p className="lede">All payments in RunnerLink are simulated.</p><div className="grid three">{[['Released',money(info.total)],['Pending',money(info.pending)],['Completed tasks',String(info.released.length)]].map(([label,value])=><section className="panel" key={label}><h2>{label}</h2><p className="big-number">{value}</p></section>)}</div>
  <section className="panel spaced"><h2>Transaction history</h2>{info.released.length?<div className="task-rows">{[...info.released].sort((a,b)=>b.released!-a.released!).map(task=><Link key={task.id} to={'/task/'+task.id}><div><strong>{task.title}</strong><small>{dateLabel(task.released!)} · Simulated release</small></div><strong>{money(payout(task.fee))}</strong></Link>)}</div>:<p>No released demo payments yet.</p>}</section></div>
}
export function Profile({data,student,self,onReport}:{data:Data;student:Student;self:boolean;onReport?: (reason:string)=>void}) {
  const [reason,setReason]=useState('')
  const completed=data.tasks.filter(task=>task.status==='COMPLETED'&&(task.runner===student.id||task.requester===student.id))
  const ratings=completed.flatMap(task=>task.runner===student.id&&task.rating?[task.rating]:[])
  return <div className="wrap page narrow"><section className="panel"><span className="avatar large">{student.name[0]}</span><h1>{student.name}</h1><p><MapPin size={16}/> {student.university} · {student.area}</p><span className="status"><CircleCheck size={15}/> Simulated verification</span><p>{student.bio}</p><h2>Skills</h2><div className="chips">{student.skills.length?student.skills.map((skill,index)=><span className="chip" key={index}>{skill}</span>):<span className="hint">No skills listed.</span>}</div><p>{completed.length} completed {completed.length===1?'task':'tasks'} · {ratings.length?(ratings.reduce((a,b)=>a+b,0)/ratings.length).toFixed(1)+' / 5 runner rating':'No runner ratings yet'}</p>{self&&<Link className="button primary" to="/earnings">View demo earnings</Link>}</section>
  {self&&<section className="panel spaced"><h2>Completed tasks</h2><TaskRows tasks={completed}/></section>}
  {onReport&&!self&&<details className="panel spaced"><summary>Report this profile</summary><form className="form-stack spaced" onSubmit={e=>{e.preventDefault();if(reason.trim()){onReport(reason.trim());setReason('')}}}><label>Reason<textarea required maxLength={500} value={reason} onChange={e=>setReason(e.target.value)}/></label><button className="button secondary">Submit demo report</button></form></details>}</div>
}
