import {today,localDate,dateKey,shiftDay,fy,policyFor,deserialize,serialize,validateData,csv,validDate} from './model.js'
import {read,commit} from './db.js'
import {icon} from './icons.js'
import {esc,journalView,historyView,statsView,dataView,grantFields,policyFields,japaneseDate} from './views.js'
const $=selector=>document.querySelector(selector)
const s={page:'journal',date:today(),month:today().slice(0,7),year:fy(today()),query:'',dirty:false,safety:null,ready:'準備中',persist:'確認中'}
const pages={journal:['book','日誌',journalView],history:['calendar','履歴',historyView],stats:['chart','集計・有給',statsView],data:['archive','データ管理',dataView]}
let current, busy=false, dialogTask, toastTimer, lastDay=today()
const dialog=$('#dialog')
function toast(message,error=false) {
  clearTimeout(toastTimer)
  const el=$('#toast')
  el.textContent=message
  el.className=error?'visible error':'visible'
  toastTimer=setTimeout(()=>el.className='',error?9500:3400)
}
function report(e) { toast(e?.message||'処理を完了できませんでした。',true) }
function applyTheme() {document.documentElement.dataset.theme=current.data.theme}
function status() {
  $('#device').innerHTML=icon('shield',15)+'<span>'+(!navigator.onLine?'オフライン':s.ready==='準備完了'?'オフライン対応':s.ready==='準備中'?'起動準備中':'端末内保存')+'</span>'
}
function render() {
  applyTheme()
  $('#nav').innerHTML=Object.entries(pages).map(([key,[symbol,text]])=>`<button data-nav="${key}" ${s.page===key?'aria-current="page"':''}>${icon(symbol,18)}${text}</button>`).join('')
  $('#main').innerHTML=pages[s.page][2](current.data,s)
  document.title=pages[s.page][1]+'｜My Work Log'
  status()
}
function showDialog(title,fields,submitText,fn,{cancel='キャンセル',danger=false,extra=''}={}) {
  if(dialog.open) dialog.close()
  $('#dialog-content').innerHTML=`<div class="dialog-head"><h2 id="dialog-title">${title}</h2><button type="button" data-act="close-dialog" class="icon-btn" aria-label="閉じる">${icon('close')}</button></div><form id="modal-form">${fields}<p id="dialog-error" role="alert"></p><div class="dialog-actions">${extra}<button type="button" data-act="close-dialog">${cancel}</button><button class="${danger?'danger':'primary'}" type="submit">${submitText}</button></div></form>`
  dialogTask=fn
  dialog.showModal()
}
function navigate(page,change=()=>{}) {
  if(s.dirty && !window.confirm('未保存の入力があります。入力を破棄して移動しますか？')) return
  s.dirty=false
  change()
  s.page=page
  render()
  window.scrollTo(0,0)
}
async function storeData(data,options) {
  current=await commit(current.revision,data,options)
}
function mutate(change) {
  const next=structuredClone(current.data)
  change(next)
  return storeData(next)
}
async function run(action) {
  if(busy) return
  busy=true
  try { await action() }
  catch(e) {if(dialog.open && $('#dialog-error')) $('#dialog-error').textContent=e.message; else report(e)}
  finally {busy=false}
}
async function persist(request=false) {
  try {
    if(request && navigator.storage?.persist) await navigator.storage.persist()
    s.persist=navigator.storage?.persisted ? (await navigator.storage.persisted()?'永続化が許可されています':'標準保存') : '標準保存（永続化API非対応）'
  } catch { s.persist='標準保存（許可を確認できません）' }
  if(s.page==='data' && !dialog.open && !busy && current) render()
}
async function enableOffline() {
  try {
    if(!('serviceWorker' in navigator)) throw new Error()
    const reg=await navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'})
    const installing=reg.installing
    installing?.addEventListener('statechange',()=>{
      if(installing.state==='redundant' && !reg.active) {s.ready='準備に失敗（オンラインで再起動）'; refreshStatus()}
      if(installing.state==='installed' && reg.active) toast('更新を準備しました。すべてのアプリ画面を閉じた後に反映します。')
    })
    await navigator.serviceWorker.ready
    s.ready='準備完了'
    refreshStatus()
  } catch {s.ready='準備に失敗（HTTPS接続を確認）'; refreshStatus()}
}
function refreshStatus() { status(); if(current && s.page==='data' && !dialog.open && !busy) render() }
async function deliver(file) {
  if(navigator.canShare?.({files:[file]})) {
    try {await navigator.share({files:[file],title:file.name}); return true}
    catch(e) {if(e.name==='AbortError') return false; if(e.name!=='NotAllowedError' && e.name!=='TypeError') throw e}
  }
  const url=URL.createObjectURL(file),a=document.createElement('a')
  a.href=url; a.download=file.name
  document.body.append(a); a.click(); a.remove()
  setTimeout(()=>URL.revokeObjectURL(url),60000)
  return true
}
function backupFile(data,stamp,tag='backup') {
  return new File([serialize(data,stamp)],'my-work-log-'+tag+'-'+stamp.replace(/[:.]/g,'-')+'.json',{type:'application/json'})
}
async function exportJson() {
  const stamp=new Date().toISOString()
  const data={...current.data,lastBackupAt:stamp}
  if(!await deliver(backupFile(data,stamp))) return
  showDialog('バックアップの保存確認','<p>「ファイル」でJSONの保存を確認できたら、最終バックアップ日時を更新してください。</p>','保存を確認した',async()=>{
    await storeData(data); dialog.close(); render(); toast('最終バックアップ日時を更新しました。')
  },{cancel:'まだ保存していない'})
}
async function stageRestore(file) {
  if(!file) return
  const incoming=deserialize(await file.text())
  showDialog('バックアップから復元',`<p><b>${esc(file.name)}</b></p><p>勤務記録 ${incoming.entries.length} 件・付与 ${incoming.grants.length} 件・年度設定 ${incoming.policies.length} 件で、現在のデータ（勤務記録 ${current.data.entries.length} 件）をすべて上書きします。</p><p>現在のデータは復元直前の控えとして端末内に保存します。前回の控えは置き換わります。</p>`,'控えを作成して上書き',async()=>{
    await storeData(incoming,{restore:true})
    s.safety=await read('beforeRestore')
    dialog.close(); render(); toast('バックアップを復元しました。')
  },{danger:true})
}
function editGrant(id) {
  const grant=current.data.grants.find(g=>g.id===id)
  showDialog(grant?'付与の編集':'付与の登録',grantFields(grant,s.year),'保存',async f=>{
    if(fy(f.date)!==s.year) throw new Error('表示中の管理年度内の付与日を指定してください。')
    await mutate(data=>{
      const g={id:grant?.id??crypto.randomUUID(),date:f.date,days:Number(f.days),expiry:f.expiry}
      data.grants=data.grants.filter(row=>row.id!==g.id).concat(g)
    })
    dialog.close(); render(); toast('付与を保存しました。')
  },{extra:grant?`<button class="danger-link" data-act="delete-grant" data-id="${esc(id)}" type="button">削除</button>`:''})
}
const actions={
 'pick-date':el=>navigate('journal',()=>{s.date=el.dataset.key}),
 'today':()=>navigate('journal',()=>{s.date=today()}),
 'week-prev':()=>navigate('journal',()=>{s.date=shiftDay(s.date,-7)}),
 'week-next':()=>navigate('journal',()=>{s.date=shiftDay(s.date,7)}),
 'calendar-at':()=>navigate('history',()=>{s.month=s.date.slice(0,7);s.query=''}),
 'to-stats':()=>navigate('stats',()=>{s.year=fy(s.date)}),
 'to-data':()=>navigate('data'),
 'month-prev':()=>changeMonth(-1),'month-next':()=>changeMonth(1),
 'fy-prev':()=>changeYear(-1),'fy-next':()=>changeYear(1),
 'clear-search':()=>{s.query='';render()},
 'close-dialog':()=>dialog.close(),
 'export-json':exportJson,
 'choose-restore':()=>$('#restore-file').click(),
 'export-safety':()=>deliver(backupFile(s.safety.data,s.safety.at,'before-restore')),
 'persist':async()=>{await persist(true);render()},
 'add-grant':()=>editGrant(), 'edit-grant':el=>editGrant(el.dataset.id),
 'delete-grant':el=>showDialog('付与を削除','<p>この付与を削除して有給残高を再計算します。</p>','削除する',async()=>{
   await mutate(d=>{d.grants=d.grants.filter(g=>g.id!==el.dataset.id)})
   dialog.close();render();toast('付与を削除しました。')
 },{danger:true}),
 'delete-entry':()=>showDialog('記録を削除',`<p>${japaneseDate(s.date)}の勤務記録を削除します。残業・有給の集計にも反映されます。</p>`,'削除する',async()=>{
   await mutate(d=>{d.entries=d.entries.filter(e=>e.date!==s.date)})
   s.dirty=false;dialog.close();render();toast('記録を削除しました。')
 },{danger:true}),
 'policy':()=>showDialog(s.year+'年度の設定',policyFields(policyFor(current.data,s.year)),'年度設定を保存',async f=>{
   const n=v=>v===''?null:Number(v)
   const p={year:s.year,target:n(f.target),carry:n(f.carry),carryExpiry:f.carryExpiry,opening:n(f.opening),openingDate:f.openingDate,openingExpiry:f.openingExpiry}
   await mutate(d=>{d.policies=d.policies.filter(a=>a.year!==s.year).concat(p)})
   dialog.close();render();toast('年度設定を保存しました。')
 })
}
function changeMonth(n) {
  const d=localDate(s.month+'-01')
  d.setMonth(d.getMonth()+n)
  if(validDate(dateKey(d))) {s.month=dateKey(d).slice(0,7);render()}
}
function changeYear(n) {if(s.year+n>=1000 && s.year+n<=9997) {s.year+=n;render()}}
document.addEventListener('click',event=>{
  const el=event.target.closest('[data-act],[data-nav]')
  if(!el || !current) return
  run(()=>{
    if(el.dataset.nav) return navigate(el.dataset.nav,()=>{
      if(el.dataset.nav==='history') s.month=s.date.slice(0,7)
      if(el.dataset.nav==='stats') s.year=fy(s.date)
    })
    return actions[el.dataset.act]?.(el)
  })
})
document.addEventListener('input',event=>{
  if(!event.target.closest('#entry-form')) return
  s.dirty=true; $('#edit-status').textContent='未保存'
  if(event.target.name==='type') $('#shift-hint').textContent=event.target.value==='normal'?'通常勤務時間　8:00〜17:00':''
})
document.addEventListener('change',event=>{
  const el=event.target
  if(el.id==='cal-month' && validDate(el.value+'-01')) {s.month=el.value;render()}
  if(el.id==='theme') run(async()=>{try {await mutate(d=>{d.theme=el.value})} finally {render()}})
  if(el.id==='restore-file') {const file=el.files[0];el.value='';run(()=>stageRestore(file))}
})
document.addEventListener('submit',event=>{
  event.preventDefault()
  const form=event.target,f=Object.fromEntries(new FormData(form))
  run(async()=>{
    switch(form.id) {
      case 'modal-form': await dialogTask(f); break
      case 'search-form': s.query=f.query;render();break
      case 'csv-form': {
        const file=new File([csv(current.data.entries,f.start,f.end)],'work-log-'+f.start+'_'+f.end+'.csv',{type:'text/csv;charset=utf-8'})
        if(await deliver(file)) toast('CSVを書き出しました。')
        break
      }
      case 'entry-form': {
        const minutes=Number(f.hours)*60+Number(f.minutes)
        if(minutes>1440) throw new Error('1日の残業時間は24時間以内で入力してください。')
        const entry={date:s.date,type:f.type,minutes,body:f.body,note:f.note}
        const first=!current.data.entries.length
        await mutate(d=>{d.entries=d.entries.filter(e=>e.date!==s.date).concat(entry)})
        s.dirty=false;render();toast('勤務記録を保存しました。')
        if(first) void persist(true)
        break
      }
    }
  })
})
window.addEventListener('beforeunload',e=>{if(s.dirty){e.preventDefault();e.returnValue=''}})
for(const event of ['online','offline']) window.addEventListener(event,status)
document.addEventListener('visibilitychange',async()=>{
  if(document.hidden || !current || busy || dialog.open || s.dirty) return
  const now=today(),rolled=lastDay!==now
  if(rolled && s.date===lastDay) s.date=now
  lastDay=now
  try {
    const latest=await read()
    if(busy || dialog.open || s.dirty) return
    if(latest.revision!==current.revision || rolled) {current=latest;s.safety=await read('beforeRestore');render()}
  } catch(e){report(e)}
})
async function start() {
  $('#brand-icon').innerHTML=icon('book',23)
  try {
    current=await read()
    validateData(current.data)
    s.safety=await read('beforeRestore')
    render();void persist();void enableOffline()
  } catch(e) {
    current=null
    $('#main').innerHTML='<h1>保存領域を開けませんでした</h1><p>同じURLを通常のSafariで開き直し、空き容量を確認してください。</p><p>'+esc(e.message)+'</p>'
  }
}
start()

