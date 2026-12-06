export const TYPES = Object.freeze({normal:'通常勤務', night:'夜勤', holiday:'休日出勤', off:'公休', paid:'有給休暇', half:'半日有給'})
export const initialData = () => ({entries:[], grants:[], policies:[], theme:'system', lastBackupAt:null})
export const pad = n => String(n).padStart(2,'0')
export const dateKey = d => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`
export const localDate = key => new Date(key+'T12:00:00')
export const today = () => dateKey(new Date())
export function shiftDay(key, offset) {
  const d = localDate(key)
  d.setDate(d.getDate()+offset)
  return dateKey(d)
}
export const fy = key => Number(key.slice(0,4)) - (Number(key.slice(5,7)) < 10 ? 1 : 0)
export const endOfYear = year => (year+1)+'-09-30'
export const leaveDays = type => type==='paid' ? 1 : type==='half' ? 0.5 : 0
export const duration = minutes => Math.floor(minutes/60)+'時間'+(minutes%60)+'分'
export const validDate = key => typeof key==='string' && /^\d{4}-\d{2}-\d{2}$/.test(key) && key>='1000-01-01' && key<='9998-12-31' && dateKey(localDate(key))===key
export const policyFor = (data,year) => data.policies.find(p=>p.year===year) ?? {
  year, target:17, carry:null, carryExpiry:endOfYear(year), opening:null, openingDate:year+'-10-01', openingExpiry:endOfYear(year)
}
export function overtime(entries,prefix,year) {
  return entries.reduce((total,e)=>total+((prefix ? e.date.startsWith(prefix) : fy(e.date)===year) ? e.minutes : 0),0)
}
// Each balance lot retains its own expiry. Replaying events also makes edits to past entries reversible.
export function leaveSummary(data,year,cutoff=today()) {
  const end = cutoff < endOfYear(year) ? cutoff : endOfYear(year)
  const start = year+'-10-01'
  const events = []
  for (const p of data.policies) {
    if (p.carry!==null) events.push({date:p.year+'-10-01', order:0, amount:p.carry, expiry:p.carryExpiry})
    if (p.opening!==null) events.push({date:p.openingDate, order:2, amount:p.opening, expiry:p.openingExpiry})
  }
  for (const g of data.grants) events.push({date:g.date, order:1, amount:g.days, expiry:g.expiry})
  for (const e of data.entries) if (leaveDays(e.type)) events.push({date:e.date, order:3, amount:leaveDays(e.type)})
  events.sort((a,b)=>a.date.localeCompare(b.date)||a.order-b.order)
  let lots=[], used=0, uncovered=0
  for (const event of events) {
    if (event.date>end) break
    lots=lots.filter(l=>l.expiry>=event.date && l.amount>0)
    if (event.order===3) {
      let need=event.amount
      lots.sort((a,b)=>a.expiry.localeCompare(b.expiry))
      for (const lot of lots) {
        const take=Math.min(need,lot.amount)
        lot.amount-=take
        need-=take
        if (!need) break
      }
      if (event.date>=start) { used+=event.amount; uncovered+=need }
    } else {
      if (event.order!==1) lots=[]
      lots.push({amount:event.amount,expiry:event.expiry})
    }
  }
  lots=lots.filter(l=>l.expiry>=end && l.amount>0).sort((a,b)=>a.expiry.localeCompare(b.expiry))
  if(end<start) lots=[]
  const expiry=lots[0]?.expiry ?? null
  const target=policyFor(data,year).target
  return {used, target, remaining:lots.reduce((s,l)=>s+l.amount,0), uncovered, expiry,
    expiring:lots.filter(l=>l.expiry===expiry).reduce((s,l)=>s+l.amount,0),
    toTarget:Math.max(0,target-used), rate:Math.round(100*used/target), asOf:end}
}
export const backupDue = (stamp,now=Date.now()) => !stamp || now-Date.parse(stamp)>=7*86400000
function check(ok, message) { if (!ok) throw new Error(message) }
const days = n => Number.isSafeInteger(n*2) && typeof n==='number' && n>=0 && n<=10000
const plain = v => v!==null && typeof v==='object' && !Array.isArray(v)
function unique(rows,key) { return new Set(rows.map(row=>row[key])).size===rows.length }
export function validateData(data) {
  check(plain(data) && ['system','light','dark'].includes(data.theme),'表示設定が不正です。')
  check(data.lastBackupAt===null || (typeof data.lastBackupAt==='string' && Number.isFinite(Date.parse(data.lastBackupAt))),'バックアップ日時が不正です。')
  check(Array.isArray(data.entries) && data.entries.every(e=>plain(e) && validDate(e.date) && Object.hasOwn(TYPES,e.type) && typeof e.type==='string' && Number.isSafeInteger(e.minutes) && e.minutes>=0 && e.minutes<=1440 && typeof e.body==='string' && typeof e.note==='string') && unique(data.entries,'date'),'勤務記録の日付・区分・残業時間または日付の重複を確認してください。')
  check(Array.isArray(data.grants) && data.grants.every(g=>plain(g) && typeof g.id==='string' && g.id.length>0 && validDate(g.date) && validDate(g.expiry) && g.expiry>=g.date && days(g.days) && g.days>0) && unique(data.grants,'id'),'付与日の範囲・付与日数・有効期限を確認してください。')
  check(Array.isArray(data.policies) && data.policies.every(p=>plain(p) && Number.isInteger(p.year) && p.year>=999 && p.year<=9998 && days(p.target) && p.target>0 && (p.carry===null || days(p.carry)) && validDate(p.carryExpiry) && p.carryExpiry>=p.year+'-10-01' && (p.opening===null || days(p.opening)) && validDate(p.openingDate) && fy(p.openingDate)===p.year && validDate(p.openingExpiry) && p.openingExpiry>=p.openingDate) && unique(data.policies,'year'),'年度設定の取得目標・日数・日付を確認してください。')
  return data
}
export function serialize(data,exportedAt=new Date().toISOString()) {
  return JSON.stringify({format:'my-work-log',version:1,exportedAt,data:validateData(data)},null,2)
}
export function deserialize(text) {
  let obj
  try { obj=JSON.parse(text.replace(/^\uFEFF/,'')) } catch { throw new Error('JSONを読み取れません。元のバックアップを選んでください。') }
  check(obj?.format==='my-work-log' && obj?.version===1,'対応するMy Work Logのバックアップではありません。')
  return validateData(obj.data)
}
export function csv(entries,start,end) {
  check(validDate(start) && validDate(end) && start<=end,'出力期間を確認してください。')
  const rows=[['日付','曜日','勤務区分','残業（分）','残業（時間・分）','有給取得（日）','業務内容','備考']]
  for(const e of entries.filter(e=>e.date>=start && e.date<=end).sort((a,b)=>a.date.localeCompare(b.date))) {
    rows.push([e.date,'日月火水木金土'[localDate(e.date).getDay()],TYPES[e.type],e.minutes,duration(e.minutes),leaveDays(e.type),e.body,e.note])
  }
  // Excel may treat text cells beginning with formula markers as executable formulas.
  const cell = v => {
    let s=String(v)
    if (/^\s*[=+@-]|^[\t\r\n]/.test(s)) s="'"+s
    return '"'+s.replaceAll('"','""')+'"'
  }
  return '\uFEFF'+rows.map(r=>r.map(cell).join(',')).join('\r\n')+'\r\n'
}

