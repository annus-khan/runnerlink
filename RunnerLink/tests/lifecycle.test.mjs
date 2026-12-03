import test from 'node:test'
import assert from 'node:assert/strict'
import { advance, commission, createTask, demoStudents, earnings, payout } from '../src/model.ts'

const now = Date.now()
const [alex, sam] = demoStudents
const draft = { title:'Grocery pickup', category:'Groceries', description:'Collect a prepaid bag.', pickup:'Supermarket entrance', delivery:'Student Centre entrance', zone:'Supermarket', duration:20, deadline:now+3600000, fee:600 }
const evidence = { note:'Handed over at the entrance.', code:'2468' }
function started() {
  const task = createTask(draft, alex, now)
  return advance(advance(task, sam.id, {type:'accept'}, now), sam.id, {type:'start'}, now)
}

test('£6 task releases £5.10 once, with a £0.90 commission', () => {
  const awaiting = advance(started(), sam.id, {type:'complete', evidence}, now)
  assert.equal(earnings([awaiting], sam.id).pending, 510)
  assert.throws(() => advance(awaiting, sam.id, {type:'confirm'}, now))
  const completed = advance(awaiting, alex.id, {type:'confirm'}, now)
  assert.equal(completed.status, 'COMPLETED')
  assert.throws(() => advance(completed, alex.id, {type:'confirm'}, now))
  assert.throws(() => advance(completed, sam.id, {type:'accept'}, now))
  assert.equal(earnings([completed], sam.id).total, 510)
  assert.equal(earnings([completed], sam.id).pending, 0)
  assert.equal(commission(600), 90)
  assert.equal(commission(110) + payout(110), 110)
})

test('self-acceptance, a second runner and invalid evidence are rejected', () => {
  const task = createTask(draft, alex, now)
  assert.throws(() => advance(task, alex.id, {type:'accept'}, now))
  assert.throws(() => advance(task, sam.id, {type:'accept'}, task.deadline))
  const accepted = advance(task, sam.id, {type:'accept'}, now)
  assert.throws(() => advance(accepted, 'another-runner', {type:'accept'}, now))
  assert.throws(() => advance(accepted, alex.id, {type:'start'}, now))
  assert.throws(() => advance(started(), sam.id, {type:'complete', evidence:{...evidence,code:'1234'}}, now))
})

test('disputes and cancellations block acceptance and payout', () => {
  const task = createTask(draft, alex, now)
  const cancelled = advance(task, alex.id, {type:'cancel'}, now)
  assert.throws(() => advance(cancelled, sam.id, {type:'accept'}, now))
  const awaiting = advance(started(), sam.id, {type:'complete', evidence}, now)
  const disputed = advance(awaiting, alex.id, {type:'report',reason:'Handover issue'}, now)
  assert.throws(() => advance(disputed, alex.id, {type:'confirm'}, now))
  assert.throws(() => advance(disputed, sam.id, {type:'accept'}, now))
  assert.equal(earnings([disputed], sam.id).total, 0)
})
