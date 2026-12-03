export const categories = ['Groceries', 'Parcel collection and returns', 'Printing and supplies', 'Laundry and dry cleaning', 'Moving assistance', 'Basic practical help', 'Other permitted tasks'] as const
export const zones = ['Supermarket', 'Main campus', 'Parcel collection point', 'Student accommodation'] as const
export type Zone = typeof zones[number]
export type Category = typeof categories[number]
export type Status = 'OPEN' | 'ACCEPTED' | 'IN_PROGRESS' | 'AWAITING_CONFIRMATION' | 'COMPLETED' | 'CANCELLED' | 'DISPUTED'
export interface Student { id: string; name: string; email: string; university: string; area: string; bio: string; skills: string[] }
export interface Evidence { note: string; code: string; photo?: string }
export interface Draft { title: string; category: Category; description: string; pickup: string; delivery: string; zone: Zone; duration: number; deadline: number; fee: number }
export interface Task extends Draft { id: string; campus: string; requester: string; runner?: string; status: Status; changed: number; seed?: boolean; evidence?: Evidence; released?: number; rating?: number }
export interface Report { by: string; task?: string; student?: string; reason: string }
export interface Data { tasks: Task[]; students: Student[]; reports: Report[] }
export const demoStudents: Student[] = [
  { id:'alex', name:'Alex', email:'alex@example.test', university:'UCL', area:'Bloomsbury', bio:'Usually around the main campus between lectures.', skills:['Campus errands'] },
  { id:'sam', name:'Sam', email:'sam@example.test', university:'UCL', area:'Bloomsbury', bio:'Happy to help with errands on my way across campus.', skills:['Collection', 'Moving help'] }
]
export const campusFor = (student: Student) => student.university === 'UCL' ? 'UCL Bloomsbury' : student.university
export const money = (pence: number) => new Intl.NumberFormat('en-GB', { style:'currency', currency:'GBP' }).format(pence / 100)
export const commission = (fee: number) => Math.floor((fee * 15 + 50) / 100)
export const payout = (fee: number) => fee - commission(fee)
export const statusLabel: Record<Status,string> = { OPEN:'Open', ACCEPTED:'Accepted', IN_PROGRESS:'In progress', AWAITING_CONFIRMATION:'Awaiting confirmation', COMPLETED:'Completed', CANCELLED:'Cancelled', DISPUTED:'Disputed' }
export const isActive = (task: Task) => ['ACCEPTED','IN_PROGRESS','AWAITING_CONFIRMATION'].includes(task.status)
export const dateLabel = (ms: number) => new Intl.DateTimeFormat('en-GB', { dateStyle:'medium', timeStyle:'short' }).format(ms)
export function seedTasks(now = Date.now()): Task[] {
  const examples: [string, Category, Zone, string, number, number, string][] = [
    ['Collect a prepaid grocery order','Groceries','Supermarket','Tottenham Court Road supermarket',20,600,'Collect one prepaid grocery bag from the collection desk. Meet me outside the Student Centre.'],
    ['Pick up a parcel','Parcel collection and returns','Parcel collection point','Russell Square parcel counter',15,500,'Collect a small parcel from an authorised pickup point using the collection permission I provide.'],
    ['Collect lecture printing','Printing and supplies','Main campus','UCL Student Centre',10,450,'Pick up prepaid copies of public revision materials from the print desk.'],
    ['Drop off a laundry bag','Laundry and dry cleaning','Student accommodation','Gower Street residence entrance',25,750,'Collect a small bag at the public entrance and drop it at the prepaid laundry counter.'],
    ['Help move a few boxes','Moving assistance','Student accommodation','Endsleigh Gardens residence entrance',45,1400,'Help carry three light boxes between public lobbies. No stairs or room access required.'],
    ['Collect a stationery order','Printing and supplies','Main campus','Gower Street stationery shop',20,650,'Collect a prepaid order of notebooks and pens and meet outside the Student Centre.']
  ]
  return examples.map(([title,category,zone,pickup,duration,fee,description],i) => ({
    id:'example-'+i, title, category, zone, pickup, duration, fee, description,
    delivery:i===3?'Marchmont Street laundry counter':'Bloomsbury public meeting point', deadline:now+(i+1)*8*3600000,
    campus:'UCL Bloomsbury', requester:i%2?'sam':'alex', status:'OPEN', changed:now-i, seed:true
  }))
}
export const initialData = (withExamples = true): Data => ({ students:demoStudents, tasks:withExamples?seedTasks():[], reports:[] })
export type Action = { type:'accept'|'start'|'confirm'|'cancel' } | {type:'complete'; evidence:Evidence} | {type:'report'; reason:string} | {type:'rate'; rating:number}
export function advance(task: Task, actor: string, action: Action, now = Date.now()): Task {
  const owner = task.requester === actor
  const runner = task.runner === actor
  switch (action.type) {
    case 'accept':
      if (task.status === 'OPEN' && !owner && !task.runner && task.deadline > now) return {...task, runner:actor, status:'ACCEPTED', changed:now}
      break
    case 'start':
      if (runner && task.status === 'ACCEPTED') return {...task,status:'IN_PROGRESS',changed:now}
      break
    case 'complete':
      if (runner && task.status === 'IN_PROGRESS' && action.evidence.note.trim() && action.evidence.code === '2468') return {...task,evidence:action.evidence,status:'AWAITING_CONFIRMATION',changed:now}
      break
    case 'confirm':
      if (owner && task.runner && task.status === 'AWAITING_CONFIRMATION' && task.released === undefined) return {...task,status:'COMPLETED',released:now,changed:now}
      break
    case 'cancel':
      if (owner && task.status === 'OPEN') return {...task,status:'CANCELLED',changed:now}
      break
    case 'report':
      if ((owner || runner) && (task.status === 'OPEN' || isActive(task)) && action.reason.trim()) return {...task,status:'DISPUTED',changed:now}
      break
    case 'rate':
      if (owner && task.status === 'COMPLETED' && task.rating === undefined && Number.isInteger(action.rating) && action.rating >= 1 && action.rating <= 5) return {...task,rating:action.rating}
  }
  throw new Error('This action is unavailable for the current task. Refresh the page if you switched browser tabs.')
}
export function createTask(draft: Draft, student: Student, now = Date.now()): Task {
  if (![draft.title,draft.description,draft.pickup,draft.delivery].every(value=>value.trim()) ||
      !categories.includes(draft.category) || !zones.includes(draft.zone) ||
      !Number.isInteger(draft.duration) || draft.duration < 5 || draft.duration > 240 ||
      !Number.isInteger(draft.fee) || draft.fee < 100 || draft.fee > 10000 ||
      !Number.isFinite(draft.deadline) || draft.deadline <= now) throw new Error('Check the task details, fee and future deadline.')
  return {...draft,id:crypto.randomUUID(),campus:campusFor(student),requester:student.id,status:'OPEN',changed:now}
}
export const storageKey = 'runnerlink-v1'
export function readData(): Data {
  const saved = localStorage.getItem(storageKey)
  return saved ? JSON.parse(saved) as Data : initialData()
}
export function earnings(tasks: Task[], id: string) {
  const assigned = tasks.filter(task=>task.runner===id)
  const released = assigned.filter(task=>task.status==='COMPLETED' && task.released!==undefined)
  return { released, total:released.reduce((sum,task)=>sum+payout(task.fee),0), pending:assigned.filter(isActive).reduce((sum,task)=>sum+payout(task.fee),0) }
}
