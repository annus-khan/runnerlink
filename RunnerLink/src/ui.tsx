import { Eye, Box, Clock3, HandHelping, MapPin, Package, Printer, Shirt, ShoppingBasket, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import { categories, dateLabel, money, payout, statusLabel, type Student, type Task } from './model'

const icons = [ShoppingBasket, Package, Printer, Shirt, Box, HandHelping, Sparkles]
export function CategoryIcon({category}:{category:Task['category']}) {
  const Icon = icons[categories.indexOf(category)]
  return <span className="category-icon"><Icon size={22} aria-hidden="true"/></span>
}
export function Logo() {
  return <Link className="logo" to="/" aria-label="RunnerLink home"><svg width="38" height="38" viewBox="0 0 40 40" aria-hidden="true"><rect width="40" height="40" rx="11" fill="#36552B"/><path d="M20 34s11-9 11-17a11 11 0 0 0-22 0c0 8 11 17 11 17Z" fill="none" stroke="#BFE09E" strokeWidth="1.6"/><circle cx="22" cy="12" r="2" fill="white"/><path d="m16 16 4-2 3 4 4 1m-7-4-3 6 5 2-2 4m-3-6-4 4h-3" fill="none" stroke="white" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/></svg><span>Runner<span>Link</span></span></Link>
}
export function Card({task, student, preview=false}:{task:Task;student?:Student;preview?:boolean}) {
  return <article className={'task-card'+(preview?' preview-card':'')}><div className="card-top"><CategoryIcon category={task.category}/><span className="status">{task.deadline<=Date.now()&&task.status==='OPEN'?'Expired':statusLabel[task.status]}</span></div>
    <h3>{task.title}</h3><div className="metadata"><span><MapPin size={15}/>{task.campus} · {task.pickup}</span><span><Clock3 size={15}/>{task.duration} min · {dateLabel(task.deadline)}</span></div>
    <div className="card-bottom"><div><small>Runner earns</small><strong>{money(payout(task.fee))}</strong></div>{preview?<Link className="icon-link" aria-label={'View '+task.title} to={'/task/'+task.id}><Eye size={19}/></Link>:<Link className="button secondary small" to={'/task/'+task.id}>View task</Link>}</div>
    <div className="card-person"><span className="avatar">{student?.name[0] ?? '?'}</span><Link to={'/student/'+task.requester}>{student?.name ?? 'Student'}</Link>{task.seed&&<small>Demo listing</small>}</div></article>
}
export const notice = 'Hackathon prototype. Payments, student and identity verification, insurance and work eligibility checks are simulated or unavailable. RunnerLink is independent of UCL.'
export const prohibited = ['Academic cheating','Alcohol and tobacco purchases','Controlled substances','Dangerous activities','Harassment','Electrical, gas or other regulated repairs','Unauthorised access to accommodation','Tasks involving confidential documents','Work requiring a professional licence']
export const research = [
  ['65%','of full-time undergraduates worked for pay during term time','HEPI / Advance HE, 2026','https://www.hepi.ac.uk/reports/the-student-academic-experience-survey-2026/'],
  ['£498','monthly gap between the average maintenance loan and living costs','Save the Student, 2026 (updated calculation)','https://www.savethestudent.org/money/surveys/student-money-survey-2026-results.html'],
  ['2.86m','students enrolled at UK higher education providers in 2024/25','HESA, 2024/25','https://www.hesa.ac.uk/data-and-analysis/students/table-4']
]
export function Research() {
  return <div className="grid three research">{research.map(([amount,copy,source,url])=><article key={amount}><strong>{amount}</strong><p>{copy}</p><a href={url} target="_blank" rel="noreferrer">{source}</a></article>)}</div>
}
