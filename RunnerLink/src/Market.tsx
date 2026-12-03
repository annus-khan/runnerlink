import { Bike, Clock3, MapPin, Search } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { categories, dateLabel, isActive, money, payout, statusLabel, zones, commission, type Data, type Draft, type Task, type Category, type Zone } from './model'
import { Card } from './ui'

export function TaskGrid({tasks,data}:{tasks:Task[];data:Data}) {
  return tasks.length?<div className="grid three">{tasks.map(task=><Card key={task.id} task={task} student={data.students.find(s=>s.id===task.requester)}/>)}</div>:<div className="panel empty"><Search/><h3>No tasks to show</h3><p>Try widening your search or check back for new campus tasks.</p></div>
}
export function Explore({data}:{data:Data}) {
  const [params,setParams] = useSearchParams()
  const [query,setQuery]=useState('')
  const [campus,setCampus]=useState('')
  const [price,setPrice]=useState('')
  const [duration,setDuration]=useState('')
  const [urgent,setUrgent]=useState('')
  const [sort,setSort]=useState('new')
  const [zone,setZone]=useState('')
  const category=params.get('category') ?? ''
  const now=Date.now()
  const open=data.tasks.filter(task=>task.status==='OPEN' && task.deadline>now)
  const campuses=[...new Set(['UCL Bloomsbury',...data.tasks.map(task=>task.campus)])]
  const matchingZones: Record<Zone,Zone[]> = {
    Supermarket:['Supermarket'],
    'Main campus':['Main campus','Parcel collection point'],
    'Parcel collection point':['Parcel collection point','Main campus'],
    'Student accommodation':['Student accommodation']
  }
  const matches=open.filter(task=>
    (!query || [task.title,task.category,task.description,task.pickup].some(value=>value.toLowerCase().includes(query.trim().toLowerCase()))) &&
    (!category || task.category===category) && (!campus || task.campus===campus) &&
    (!price || payout(task.fee)>=Number(price)) && (!duration || task.duration<=Number(duration)) &&
    (!urgent || task.deadline-now<=Number(urgent)*3600000) &&
    (!zone || matchingZones[zone as Zone].includes(task.zone))
  ).sort((a,b)=>sort==='pay'?payout(b.fee)-payout(a.fee):sort==='deadline'?a.deadline-b.deadline:sort==='duration'?a.duration-b.duration:b.changed-a.changed)
  return <div className="wrap page"><p className="eyebrow">Campus marketplace</p><h1>Explore nearby tasks</h1><p className="lede">Find a quick task that fits your day.</p>
    <section className="way panel"><div className="way-title"><span className="category-icon"><Bike/></span><div><h2>On My Way</h2><p>Earn on a journey you already planned. Matches use preset campus pickup zones.</p></div></div><label>Your destination<select value={zone} onChange={e=>setZone(e.target.value)}><option value="">Any destination</option>{zones.map(item=><option key={item}>{item}</option>)}</select></label></section>
    <div className="panel filters"><label className="search-label">Search tasks<input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search titles, categories or locations"/></label><label>Category<select value={category} onChange={e=>setParams(e.target.value?{category:e.target.value}:{})}><option value="">All categories</option>{categories.map(item=><option key={item}>{item}</option>)}</select></label>
    <label>Campus<select value={campus} onChange={e=>setCampus(e.target.value)}><option value="">All campuses</option>{campuses.map(item=><option key={item}>{item}</option>)}</select></label>
    <label>Minimum payout<select value={price} onChange={e=>setPrice(e.target.value)}><option value="">Any payout</option><option value="500">£5+</option><option value="800">£8+</option><option value="1000">£10+</option></select></label>
    <label>Duration<select value={duration} onChange={e=>setDuration(e.target.value)}><option value="">Any duration</option><option value="15">Up to 15 min</option><option value="30">Up to 30 min</option><option value="60">Up to 1 hour</option></select></label>
    <label>Urgency<select value={urgent} onChange={e=>setUrgent(e.target.value)}><option value="">Any deadline</option><option value="6">Next 6 hours</option><option value="24">Next 24 hours</option></select></label>
    <label>Sort by<select value={sort} onChange={e=>setSort(e.target.value)}><option value="new">Newest</option><option value="pay">Highest payout</option><option value="deadline">Soonest deadline</option><option value="duration">Shortest duration</option></select></label></div>
    <div className="results"><strong aria-live="polite">{matches.length} {matches.length===1?'task':'tasks'} available</strong><button className="link-button" onClick={()=>{setParams({});setQuery('');setCampus('');setPrice('');setDuration('');setUrgent('');setZone('');setSort('new')}}>Clear filters</button></div>
    <TaskGrid tasks={matches} data={data}/></div>
}
export function Breakdown({fee}:{fee:number}) {
  return <dl className="breakdown"><div><dt>Requester service fee</dt><dd>{money(fee)}</dd></div><div><dt>Runner earnings</dt><dd>{money(payout(fee))}</dd></div><div><dt>RunnerLink commission (15%)</dt><dd>{money(commission(fee))}</dd></div></dl>
}
const grocery = {title:'Collect my prepaid groceries',category:categories[0],description:'Collect one prepaid grocery bag from the counter and meet me outside the Student Centre.',pickup:'Tottenham Court Road supermarket',delivery:'UCL Student Centre entrance',zone:zones[0],duration:'20',fee:'6.00'}
function localDeadline() {
  const date=new Date(Date.now()+3*3600000)
  return new Date(date.getTime()-date.getTimezoneOffset()*60000).toISOString().slice(0,16)
}
export function Post({submit}:{submit:(draft:Draft)=>void}) {
  const [fields,setFields]=useState({...grocery,title:'',description:'',pickup:'',delivery:'',fee:'',deadline:''})
  const [prepaid,setPrepaid]=useState('')
  const [safe,setSafe]=useState(false)
  const change=(key:keyof typeof fields,value:string)=>setFields(current=>({...current,[key]:value}))
  const fee=/^\d{1,3}(\.\d{1,2})?$/.test(fields.fee)?Number(fields.fee.split('.')[0])*100+Number((fields.fee.split('.')[1]??'').padEnd(2,'0')):0
  function post(event:FormEvent) {
    event.preventDefault()
    if (!safe || prepaid==='no' || !prepaid) return
    submit({...fields,category:fields.category as Category,zone:fields.zone as Zone,fee,duration:Number(fields.duration),deadline:new Date(fields.deadline).getTime()})
  }
  return <div className="wrap page"><div className="section-head"><div><p className="eyebrow">Requester</p><h1>Post a task</h1></div><button className="button secondary" onClick={()=>{setFields({...grocery,deadline:localDeadline()});setPrepaid('yes');setSafe(false)}}>Use £6 grocery example</button></div><p className="lede">Tell nearby students what you need and where to meet.</p>
    <form className="form-layout" onSubmit={post}><section className="panel form-stack"><h2>Task details</h2><label>Task title<input required maxLength={90} value={fields.title} onChange={e=>change('title',e.target.value)}/></label><label>Category<select value={fields.category} onChange={e=>change('category',e.target.value)}>{categories.map(item=><option key={item}>{item}</option>)}</select></label>
    <label>Description<textarea required maxLength={1000} value={fields.description} onChange={e=>change('description',e.target.value)}/></label><div className="grid two"><label>General pickup location<input required maxLength={100} value={fields.pickup} onChange={e=>change('pickup',e.target.value)}/></label><label>General delivery location<input required maxLength={100} value={fields.delivery} onChange={e=>change('delivery',e.target.value)}/></label></div><p className="hint">Use public landmarks or staffed entrances. Leave out private addresses, room numbers and access codes.</p>
    <label>Pickup zone<select value={fields.zone} onChange={e=>change('zone',e.target.value)}>{zones.map(item=><option key={item}>{item}</option>)}</select></label>
    <div className="grid two"><label>Expected duration (minutes)<input type="number" required min="5" max="240" value={fields.duration} onChange={e=>change('duration',e.target.value)}/></label><label>Deadline<input type="datetime-local" required value={fields.deadline} onChange={e=>change('deadline',e.target.value)}/></label></div></section>
    <section className="panel form-stack payment"><h2>Service fee</h2><label>Total fee (£)<input required inputMode="decimal" pattern="[0-9]{1,3}([.][0-9]{1,2})?" value={fields.fee} onChange={e=>change('fee',e.target.value)} placeholder="6.00"/></label><Breakdown fee={fee}/>
    <label>Are the goods prepaid?<select required value={prepaid} onChange={e=>setPrepaid(e.target.value)}><option value="">Choose an option</option><option value="yes">Yes, already prepaid</option><option value="none">No goods are involved</option><option value="no">No, payment is still due</option></select></label>
    <p className="hint">{prepaid==='no'?'Pay for the goods before posting this task.':'Merchandise costs are separate. Runners never pay for goods upfront.'}</p>
    <label className="check"><input type="checkbox" required checked={safe} onChange={e=>setSafe(e.target.checked)}/><span>I confirm this task follows the <Link to="/safety" target="_blank">task safety policy</Link> and uses public locations.</span></label><button className="button primary" disabled={prepaid==='no'}>Authorise demo payment and post</button><p className="hint">Simulated authorisation. No payment details are collected.</p></section></form></div>
}
export function TaskRows({tasks}:{tasks:Task[]}) {
  return tasks.length?<div className="task-rows">{tasks.map(task=><Link key={task.id} to={'/task/'+task.id}><div><strong>{task.title}</strong><small><MapPin size={14}/> {task.campus} <Clock3 size={14}/> {dateLabel(task.deadline)}</small></div><span className="status">{statusLabel[task.status]}</span></Link>)}</div>:<p className="hint">No tasks here yet.</p>
}
export const activeDeadline = (task:Task) => isActive(task) || (task.status==='OPEN' && task.deadline>Date.now())
