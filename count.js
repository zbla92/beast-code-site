import crypto from 'crypto'
import fs from 'fs'

const FOLDER = '/reports'
const KEY_SHA256 = '7d926674570ed1cce168b3538ce6d6fad84a68d384b6ece720781f89c08c9d3b'
const FILE = /^pings-\d{4}-\d\d\.jsonl$/

const day = (time) => new Date(time).toISOString().slice(0, 10)
const monday = (date) => day(Date.parse(date) - ((new Date(date).getUTCDay() + 6) % 7) * 86400000)
const add = (counts, name) => { counts[name] = (counts[name] || 0) + 1 }

function receive(r) {
  if (r.method !== 'POST') return r.return(405)
  let sent
  try {
    sent = JSON.parse(r.requestText)
  } catch (e) {
    return r.return(400)
  }
  if (sent === null || typeof sent !== 'object') return r.return(400)
  if (typeof sent.version !== 'string' || !/^\d{1,4}\.\d{1,4}\.\d{1,4}$/.test(sent.version)) return r.return(400)
  if (!['linux', 'mac'].includes(sent.os) || ['first', 'week', 'month'].some((name) => typeof sent[name] !== 'boolean')) return r.return(400)
  const today = day(Date.now())
  const ping = { day: today, version: sent.version, os: sent.os, first: sent.first, week: sent.week, month: sent.month }
  try {
    fs.appendFileSync(`${FOLDER}/pings-${today.slice(0, 7)}.jsonl`, `${JSON.stringify(ping)}\n`, { mode: 0o600 })
  } catch (e) {
    r.error(`ping not saved: ${e.message}`)
    return r.return(500)
  }
  r.return(204)
}

function show(r) {
  const key = (r.headersIn.Authorization || '').replace('Bearer ', '')
  if (crypto.createHash('sha256').update(key).digest('hex') !== KEY_SHA256) return r.return(404)
  const counts = { days: {}, weeks: {}, months: {}, first: {}, versions: {}, os: {} }
  const today = day(Date.now())
  fs.readdirSync(FOLDER).filter((name) => FILE.test(name)).sort().slice(-13).forEach((name) => {
    fs.readFileSync(`${FOLDER}/${name}`, 'utf8').split('\n').filter((line) => line).forEach((line) => {
      const ping = JSON.parse(line)
      add(counts.days, ping.day)
      if (ping.week) add(counts.weeks, monday(ping.day))
      if (ping.month) add(counts.months, ping.day.slice(0, 7))
      if (ping.first) add(counts.first, ping.day)
      if (ping.day === today) {
        add(counts.versions, ping.version)
        add(counts.os, ping.os)
      }
    })
  })
  r.headersOut['Content-Type'] = 'application/json'
  r.return(200, JSON.stringify(counts))
}

export default { receive, show }
