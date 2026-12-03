import { Bike, CircleCheck, HandCoins, MapPin, Plus, Search, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import { categories, type Data } from './model'
import { Card, CategoryIcon, Research, prohibited } from './ui'

export function Landing({data,signedIn}:{data:Data;signedIn:boolean}) {
  const examples = data.tasks.filter(task=>task.status==='OPEN'&&task.deadline>Date.now()).slice(0,2)
  return <>
    <section className="hero"><div className="wrap hero-grid"><div className="hero-copy"><span className="location"><MapPin size={16}/> UCL Bloomsbury, London</span><h1>Your campus.<br/>Your time.<br/><em>Your way.</em></h1><p>Get everyday tasks done by students nearby, or earn money helping others between lectures.</p><div className="actions"><Link className="button primary" to={signedIn?'/post':'/auth?next=/post'}><Plus size={19}/>Post a task</Link><Link className="button secondary" to="/explore">Find tasks and earn</Link></div><div className="hero-note"><ShieldCheck size={18}/> Built for campus life · Hackathon demo</div></div>
    <div className="hero-board"><div className="board-header"><div><h2>Nearby on campus</h2><p>Everyday tasks in Bloomsbury</p></div><MapPin size={23}/></div>{examples.length?<div className="board-cards">{examples.map(task=><Card key={task.id} task={task} student={data.students.find(s=>s.id===task.requester)} preview/>)}</div>:<p className="panel">No open tasks right now. Post the first one.</p>}<Link className="board-link" to="/explore">Explore campus tasks</Link></div></div></section>
    <section className="wrap section" id="how"><p className="eyebrow">Outsource the little things</p><h2>How it works</h2><div className="grid three">{[
      [Plus,'Post a task','Share what you need, choose a public meeting point and set a service fee.'],
      [Search,'Find a campus runner','A student nearby accepts your task and keeps you updated as they go.'],
      [CircleCheck,'Confirm the handover','Check the completion details and confirm to release the simulated payout.']
    ].map(([Icon,title,copy])=>{const StepIcon=Icon as typeof Plus;return <article className="panel" key={String(title)}><span className="category-icon"><StepIcon size={23}/></span><h3>{String(title)}</h3><p>{String(copy)}</p></article>})}</div></section>
    <section className="wrap section"><div className="grid two"><article className="panel forest"><HandCoins/><h2>Get time back</h2><p>Hand off a prepaid collection, printing run or practical errand when your timetable is full.</p><Link className="button light" to={signedIn?'/post':'/auth?next=/post'}>Post a task</Link></article><article className="panel soft"><Bike/><h2>Earn between lectures</h2><p>Choose tasks that fit your schedule and see your payout before accepting. On My Way finds pickups near places you already plan to visit.</p><Link className="button secondary" to="/explore">Browse tasks</Link></article></div></section>
    <section className="wrap section"><h2>Small tasks for campus life</h2><div className="chips">{categories.map(category=><Link className="chip" key={category} to={'/explore?category='+encodeURIComponent(category)}><CategoryIcon category={category}/>{category}</Link>)}</div></section>
    <section className="wrap section"><h2>Why RunnerLink exists</h2><p>Student budgets are tight and shifts can be hard to fit around lectures.</p><Research/></section>
    <section className="wrap section"><div className="grid two"><article className="panel"><ShieldCheck/><h2>Built around trust</h2><p>RunnerLink is designed around student-only accounts, public handovers, completion confirmation and an easy way to report an issue.</p><Link to="/safety">Read the task policy</Link></article><article className="panel"><HandCoins/><h2>Clear pricing</h2><p>On a £6.00 service fee, the runner earns £5.10 and RunnerLink receives £0.90 (15%). Any goods must already be prepaid.</p></article></div></section>
    <section className="wrap section"><div className="panel forest join"><div><h2>Join your campus</h2><p>Request help or earn on your own schedule with one account.</p></div><Link className="button light" to={signedIn?'/home':'/auth?join=1'}>Join your campus</Link></div></section>
  </>
}
export function About() {
  return <div className="wrap page"><p className="eyebrow">Fix London · Live and Connect</p><h1>About RunnerLink</h1><p className="lede">Outsource the little things.</p><div className="grid two">{[
    ['Problem','Students need ways to earn that fit around lectures, and small campus errands can take up time they could spend studying or resting.'],
    ['Solution','A student-to-student marketplace for everyday practical tasks. One account can request help and earn as a runner.'],
    ['Target market','University campus communities, starting with students around UCL Bloomsbury in London.'],
    ['Business model','RunnerLink takes a 15% commission on the service fee when the requester confirms completion. Merchandise is prepaid separately.'],
    ['Campus launch strategy','Start with a small Bloomsbury pilot, recruit through student societies and accommodation communities, and measure repeat use and time to acceptance.'],
    ['Future roadmap','Add verified student accounts, payment authorisation and payouts, moderation, eligibility and insurance processes, then expand to nearby campuses.']
  ].map(([title,copy])=><article className="panel" key={title}><h2>{title}</h2><p>{copy}</p></article>)}</div><h2 className="spaced">Research sources</h2><Research/></div>
}
export function Safety() {
  return <div className="wrap page narrow"><p className="eyebrow">Campus community</p><h1>Trust and safety</h1><section className="panel"><h2>Plan a safe handover</h2><p>Use a public place such as a staffed reception, campus building entrance or busy collection counter. Describe the task accurately, use general locations, and agree the service fee in advance. Prepay any goods and confirm completion after checking the handover.</p><p>Use the report controls on a task or profile for concerns. A disputed task holds the simulated payout. The prototype uses simulated accounts as a model for a future student verification flow.</p></section><section className="panel spaced"><h2>Prohibited tasks</h2><ul>{prohibited.map(item=><li key={item}>{item}</li>)}</ul></section></div>
}
