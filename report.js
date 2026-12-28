import fs from 'fs'

const FOLDER = '/reports'
const DAYS = 90
const REASONS = ['Offensive', 'Harmful or dangerous', 'Something else']
const LIMITS = { note: 1000, answer: 4000, app: 20 }

const day = (time) => new Date(time).toISOString().slice(0, 10)

function receive(r) {
  if (r.method !== 'POST') return r.return(405)
  let sent
  try {
    sent = JSON.parse(r.requestText)
  } catch (e) {
    return r.return(400)
  }
  if (sent === null || typeof sent !== 'object' || !REASONS.includes(sent.reason)) return r.return(400)
  const report = { at: new Date().toISOString(), reason: sent.reason }
  for (const name in LIMITS) {
    if (typeof sent[name] !== 'string' || sent[name].length > LIMITS[name]) return r.return(400)
    report[name] = sent[name]
  }
  if (report.answer === '') return r.return(400)
  try {
    fs.appendFileSync(`${FOLDER}/${day(Date.now())}.jsonl`, `${JSON.stringify(report)}\n`, { mode: 0o600 })
  } catch (e) {
    r.error(`report not saved: ${e.message}`)
    return r.return(500)
  }
  r.return(204)
}

function prune() {
  const oldest = day(Date.now() - DAYS * 86400000)
  fs.readdirSync(FOLDER)
    .filter((name) => /^\d{4}-\d\d-\d\d\.jsonl$/.test(name) && name.slice(0, 10) < oldest)
    .forEach((name) => fs.unlinkSync(`${FOLDER}/${name}`))
}

export default { receive, prune }
