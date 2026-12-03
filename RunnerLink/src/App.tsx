import { Compass, FlaskConical, House, ListChecks, Plus, UserRound } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { Link, NavLink, Navigate, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom'
import { About, Landing, Safety } from './Public'
import { Auth, Dashboard, Earnings, MyTasks, Profile } from './Account'
import { Explore, Post } from './Market'
import { Detail } from './Detail'
import { Logo, notice } from './ui'
import { advance, createTask, initialData, readData, seedTasks, storageKey, type Action, type Data, type Student, type Task } from './model'

const nav = [['/home','Home',House],['/explore','Explore',Compass],['/post','Post',Plus],['/mine','My tasks',ListChecks],['/profile','Profile',UserRound]] as const
const accountKey='runnerlink-account'
const actionMessages={accept:'Task accepted.',start:'Task started.',complete:'Evidence submitted. The requester can now confirm the handover.',confirm:'Handover confirmed and demo payment released.',cancel:'Task cancelled.',report:'Issue reported. Simulated payment is on hold.',rate:'Rating saved.'}
function NotFound() {
  return <div className="wrap page"><h1>Page unavailable</h1><p>That page or task could not be found.</p><Link className="button primary" to="/explore">Explore tasks</Link></div>
}
function TaskPage({data,render}:{data:Data;render:(task:Task)=>ReactNode}) {
  const {id}=useParams()
  const task=data.tasks.find(item=>item.id===id)
  return task?render(task):<NotFound/>
}
function StudentPage({data,render}:{data:Data;render:(student:Student)=>ReactNode}) {
  const {id}=useParams()
  const student=data.students.find(item=>item.id===id)
  return student?render(student):<NotFound/>
}
export function App() {
  const [data,setData]=useState<Data>(()=>{
    try{return readData()}catch{return initialData()}
  })
  const [id,setId]=useState(()=>{try{return sessionStorage.getItem(accountKey)??''}catch{return ''}})
  const [message,setMessage]=useState<{text:string;error:boolean}>()
  const [demo,setDemo]=useState(false)
  const location=useLocation()
  const navigate=useNavigate()
  const student=data.students.find(item=>item.id===id)
  const notify=(text:string,error=false)=>setMessage({text,error})
  useEffect(()=>{
    const listener=(event:StorageEvent)=>{if(event.key===storageKey)try{setData(readData())}catch{notify('Stored data could not be read.',true)}}
    window.addEventListener('storage',listener)
    return ()=>window.removeEventListener('storage',listener)
  },[])
  useEffect(()=>{
    if(location.hash)document.getElementById(location.hash.slice(1))?.scrollIntoView()
    else window.scrollTo(0,0)
  },[location.pathname,location.hash])
  useEffect(()=>{
    if(!message || message.error)return
    const timer=window.setTimeout(()=>setMessage(undefined),5500)
    return ()=>clearTimeout(timer)
  },[message])
  function select(account:string) {
    sessionStorage.setItem(accountKey,account)
    setId(account)
  }
  async function update(change:(current:Data)=>Data, done?:(next:Data)=>void) {
    function persist() {
      const current=localStorage.getItem(storageKey)?readData():data
      const next=change(current)
      localStorage.setItem(storageKey,JSON.stringify(next))
      setData(next)
      return next
    }
    try {
      const next=navigator.locks?await navigator.locks.request(storageKey,persist):persist()
      done?.(next)
    } catch(error) {
      notify(error instanceof DOMException&&error.name==='QuotaExceededError'?'Demo storage is full. Try submitting without a photo.':error instanceof Error?error.message:'The change could not be saved.',true)
    }
  }
  function signIn(account:Student, target='/home') {
    select(account.id)
    navigate(target)
    notify('Signed in as '+account.name+'.')
  }
  function switchAccount(account:string) {
    const target=data.students.find(item=>item.id===account)
    if (!target)return
    select(target.id)
    setDemo(false)
    if (['/','/auth'].includes(location.pathname))navigate('/home')
    notify('Switched to '+target.name+'.')
  }
  const requestedNext=new URLSearchParams(location.search).get('next')??''
  const next=/^\/(post|explore|task\/[\w-]+)$/.test(requestedNext)?requestedNext:'/home'
  const protect=(element:ReactNode)=>student?element:<Navigate replace to={'/auth?next='+encodeURIComponent(location.pathname)}/>
  function changeTask(task:Task, action:Action) {
    if (!student)return
    void update(current=>{
      const latest=current.tasks.find(item=>item.id===task.id)
      if (!latest)throw new Error('This task is no longer available.')
      return {...current,tasks:current.tasks.map(item=>item.id===task.id?advance(latest,student.id,action):item)}
    },()=>notify(actionMessages[action.type]))
  }
  function report(reason:string, taskId?:string, studentId?:string) {
    if(!student)return
    void update(current=>{
      const task=current.tasks.find(item=>item.id===taskId)
      const canDispute=task && (task.requester===student.id||task.runner===student.id) && ['OPEN','ACCEPTED','IN_PROGRESS','AWAITING_CONFIRMATION'].includes(task.status)
      const tasks=canDispute?current.tasks.map(item=>item.id===task.id?advance(item,student.id,{type:'report',reason}):item):current.tasks
      return {...current,tasks,reports:[...current.reports,{by:student.id,reason,task:taskId,student:studentId}]}
    },()=>notify('Demo report saved.'))
  }
  function reset() {
    if (!window.confirm('Clear all local tasks, reports and registered demo accounts?'))return
    void update(()=>initialData(false),()=>{select('alex');setDemo(false);navigate('/home');notify('Demo data cleared. Restore example tasks from Demo controls.')})
  }
  function restore() {
    void update(current=>({...current,tasks:[...seedTasks().filter(seed=>!current.tasks.some(task=>task.id===seed.id)),...current.tasks.map(task=>task.seed&&task.status==='OPEN'&&task.deadline<=Date.now()?{...task,deadline:Date.now()+8*3600000}:task)]}),()=>{setDemo(false);notify('Example tasks restored.')})
  }
  return <>
    <a href="#main" className="skip">Skip to content</a>
    <header className="header"><div className="wrap header-inner"><Logo/>
      {student?<nav className="desktop-nav" aria-label="Student navigation">{nav.map(([to,label])=><NavLink key={to} to={to}>{label}</NavLink>)}</nav>:<nav className="public-nav" aria-label="Public navigation"><Link to="/#how">How it works</Link><Link to="/explore">Find tasks</Link><Link to="/about">About</Link></nav>}
      <div className="header-actions">{student?<><label className="account-picker"><span className="sr-only">Switch demo account</span><select aria-label="Switch demo account" value={id} onChange={e=>switchAccount(e.target.value)}>{!['alex','sam'].includes(id)&&<option value={id}>{student.name}</option>}<option value="alex">Alex · Demo</option><option value="sam">Sam · Demo</option></select></label><button className="icon-link demo-toggle" aria-label="Demo controls" aria-expanded={demo} onClick={()=>setDemo(!demo)}><FlaskConical size={19}/></button></>:<><Link className="sign-in" to="/auth">Sign in</Link><Link className="button primary small" to="/auth?join=1">Join your campus</Link></>}</div>
      {demo&&student&&<section className="demo-panel panel"><h2>Demo controls</h2><button onClick={()=>switchAccount('alex')}>Switch to requester Alex</button><button onClick={()=>switchAccount('sam')}>Switch to runner Sam</button><button onClick={restore}>Restore example tasks</button><button onClick={reset}>Reset demo data</button><button onClick={()=>{select('');setDemo(false);navigate('/')}}>Sign out</button></section>}
    </div></header>
    {message&&<div className={'toast'+(message.error?' error':'')} role={message.error?'alert':'status'}><span>{message.text}</span><button aria-label="Dismiss notification" onClick={()=>setMessage(undefined)}>×</button></div>}
    <main id="main"><Routes>
      <Route path="/" element={<Landing data={data} signedIn={!!student}/>}/>
      <Route path="/auth" element={<Auth onSign={email=>{const account=data.students.find(item=>item.email.toLowerCase()===email.toLowerCase());if(account)signIn(account,next);else notify('No local account uses that email. Create one or choose a demo account.',true)}} onRegister={draft=>{
        const account={...draft,id:crypto.randomUUID(),university:/^(ucl|university college london)$/i.test(draft.university)?'UCL':draft.university}
        void update(current=>{
          if (![draft.name,draft.email,draft.university,draft.area,draft.bio].every(Boolean))throw new Error('Complete all required profile fields.')
          if (current.students.some(item=>item.email.toLowerCase()===draft.email.toLowerCase()))throw new Error('A local account already uses this email.')
          return {...current,students:[...current.students,account]}
        },()=>signIn(account,next))
      }}/>}/>
      <Route path="/home" element={protect(student&&<Dashboard key={student.id} data={data} student={student}/>)}/>
      <Route path="/explore" element={<Explore data={data}/>}/>
      <Route path="/post" element={protect(student&&<Post submit={draft=>{
        let posted:Task
        void update(current=>{posted=createTask(draft,student);return {...current,tasks:[posted,...current.tasks]}},()=>{navigate('/explore');notify('Demo payment authorised. Your task is live in the campus feed.')})
      }}/>)}/>
      <Route path="/mine" element={protect(student&&<MyTasks data={data} student={student}/>)}/>
      <Route path="/profile" element={protect(student&&<Profile key={student.id} data={data} student={student} self/>)}/>
      <Route path="/earnings" element={protect(student&&<Earnings data={data} student={student}/>)}/>
      <Route path="/student/:id" element={<StudentPage data={data} render={target=><Profile key={target.id} data={data} student={target} self={student?.id===target.id} onReport={student?reason=>report(reason,undefined,target.id):undefined}/>}/>}/>
      <Route path="/task/:id" element={<TaskPage data={data} render={task=><Detail key={task.id+':'+id} task={task} data={data} student={student} change={action=>changeTask(task,action)} report={reason=>report(reason,task.id)} notify={text=>notify(text,true)}/>}/>}/>
      <Route path="/about" element={<About/>}/><Route path="/safety" element={<Safety/>}/><Route path="*" element={<NotFound/>}/>
    </Routes></main>
    <footer className="footer"><div className="wrap"><div className="footer-header"><Logo/><nav aria-label="Footer links"><Link to="/about">About</Link><Link to="/safety">Trust and safety</Link><Link to="/explore">Explore</Link></nav></div><p>{notice}</p></div></footer>
    {student&&<nav className="mobile-nav" aria-label="Mobile navigation">{nav.map(([to,label,Icon])=><NavLink key={to} to={to}><Icon size={19}/>{label}</NavLink>)}</nav>}
  </>
}
