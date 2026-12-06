import {TYPES,today,localDate,shiftDay,fy,pad,leaveSummary,duration,overtime,policyFor,backupDue,endOfYear} from './model.js'
import {icon,typeIcons} from './icons.js'
export const esc = v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const weekdays='日月火水木金土'
const numDate = d=>d.replaceAll('-','/')
export const japaneseDate = d=>localDate(d).toLocaleDateString('ja-JP',{year:'numeric',month:'long',day:'numeric',weekday:'short'})
export const stampText = s=>s ? new Date(s).toLocaleString('ja-JP',{year:'numeric',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'}) : '未作成'
const btn=(action,label,symbol='',cls='',extra='')=>`<button type="button" class="${cls}" data-act="${action}" ${extra}>${symbol?icon(symbol,17):''}${label}</button>`
const navBtn=(action,label,dir)=>btn(action,'',dir,'icon-btn',`aria-label="${label}" title="${label}"`)
const cardTitle=(i,t)=>`<h2 class="card-title">${icon(i)}${t}</h2>`
const heading=(title,sub,extra='')=>`<div class="page-head"><div><h1>${title}</h1><p>${sub}</p></div>${extra}</div>`
const hm=m=>`<strong>${Math.floor(m/60)}</strong><small>時間</small><strong>${m%60}</strong><small>分</small>`
const row=(k,v)=>`<div class="kv"><span>${k}</span><b>${v}</b></div>`
const reminder=(data)=>backupDue(data.lastBackupAt) && (data.lastBackupAt || data.entries.length || data.grants.length || data.policies.length) ? `<aside class="notice">${icon('archive')}<span>${data.lastBackupAt?'最終バックアップから7日以上経過しました。':'まだバックアップがありません。'}記録をファイルに保存しましょう。</span>${btn('to-data','データ管理','','link')}</aside>`:''
export function journalView(data,s) {
  const d=s.date,dt=localDate(d),mon=shiftDay(d,-((dt.getDay()+6)%7)),month=d.slice(0,7),year=fy(d)
  const entry=data.entries.find(e=>e.date===d), type=entry?.type??'normal',m=entry?.minutes??0
  const summary=leaveSummary(data,year,d)
  const monthRows=data.entries.filter(e=>e.date.startsWith(month))
  const week=Array.from({length:7},(_,i)=>{
    const key=shiftDay(mon,i),v=localDate(key),saved=data.entries.some(e=>e.date===key)
    return `<button class="week-day ${d===key?'selected':''} ${i===6?'sunday':''}" data-act="pick-date" data-key="${key}" aria-pressed="${d===key}" aria-label="${japaneseDate(key)}${saved?' 記録あり':''}"><span>${weekdays[v.getDay()]}</span><b>${pad(v.getDate())}</b><i class="${saved?'marked':''}"></i></button>`
  }).join('')
  return heading('業務日誌',`${dt.getFullYear()}年${dt.getMonth()+1}月`,`<div class="head-actions">${btn('today','今日','calendar')}${btn('calendar-at','カレンダー','','')}</div>`)+
  `<section class="week-strip" aria-label="日付を選択">${navBtn('week-prev','前の週','left')}<div class="week-days">${week}</div>${navBtn('week-next','次の週','right')}</section>
  <div class="journal-grid"><section class="card edit-card"><div class="record-head"><div class="date-emblem">${icon('book',24)}</div><div><p class="subtitle">${d===today()?'今日の記録':'選択日の記録'}</p><h2>${dt.getMonth()+1}月${dt.getDate()}日 <span>${weekdays[dt.getDay()]}曜日</span></h2></div><span class="tag" id="edit-status">${entry?'保存済み':'未記録'}</span></div>
  <form id="entry-form"><fieldset><legend>勤務区分</legend><div class="types">${Object.entries(TYPES).map(([k,v])=>`<label class="type"><input type="radio" name="type" value="${k}" ${k===type?'checked':''}><span>${icon(typeIcons[k],19)}${v}</span></label>`).join('')}</div><p class="hint" id="shift-hint">${type==='normal'?'通常勤務時間　8:00〜17:00':''}</p></fieldset>
  <div class="overtime-line"><div><label for="hours">残業時間</label><p class="hint">1分単位で入力</p></div><div class="numbers"><input id="hours" name="hours" aria-label="残業の時間" type="number" inputmode="numeric" step="1" min="0" max="24" value="${Math.floor(m/60)}"><span>時間</span><input name="minutes" aria-label="残業の分" type="number" inputmode="numeric" step="1" min="0" max="59" value="${m%60}"><span>分</span></div></div>
  <label class="field">業務内容<textarea name="body" rows="3" placeholder="今日取り組んだ業務を記入…">${esc(entry?.body)}</textarea></label>
  <label class="field">備考 <span class="optional">任意</span><textarea name="note" rows="2" placeholder="気づきや申し送りなど">${esc(entry?.note)}</textarea></label>
  <div class="form-actions">${entry?btn('delete-entry','削除','trash','danger-link'):'<span></span>'}<button type="submit" class="primary">${icon('check',18)}記録を保存</button></div></form></section>
  <aside class="side-stack"><section class="summary-feature">${cardTitle('clock',month===today().slice(0,7)?'今月の残業':'この月の残業')}<p class="period">${dt.getFullYear()}年${dt.getMonth()+1}月</p><div class="big-time">${hm(overtime(monthRows,month))}</div><div class="feature-foot"><span>記録日数</span><b>${monthRows.length} 日</b></div></section>
  <section class="card side-card">${cardTitle('leaf','有給休暇')}<p class="period">${year}年度 · ${dt.getMonth()+1}/${dt.getDate()}時点</p><div class="ring-row"><div class="ring" style="--progress:${Math.min(100,summary.rate)}%"><b>${summary.rate}<small>%</small></b></div><div><p class="subtitle">年間取得目標</p><strong>${summary.used} <small>/ ${summary.target} 日</small></strong></div></div>${row('有給残日数',summary.remaining+' 日')}${row('目標まで',summary.toTarget+' 日')}${btn('to-stats','集計・有給を開く','chart','wide subtle')}</section>
  <section class="card backup-side">${icon('shield',23)}<div><b>最終バックアップ</b><p>${stampText(data.lastBackupAt)}</p></div>${btn('to-data','','archive','icon-btn','aria-label="バックアップを開く"')}</section></aside></div>`+reminder(data)
}
export function historyView(data,s) {
  const first=s.month+'-01',v=localDate(first)
  const last=new Date(v.getFullYear(),v.getMonth()+1,0).getDate(),offset=(v.getDay()+6)%7
  const map=new Map(data.entries.map(e=>[e.date,e]))
  const query=s.query.trim().toLowerCase()
  const matches=e=>[e.body,e.note,TYPES[e.type],e.date].some(v=>v.toLowerCase().includes(query))
  const cells=Array.from({length:Math.ceil((offset+last)/7)*7},(_,i)=>{
    const n=i-offset+1
    if(n<1 || n>last) return '<span class="cal-blank"></span>'
    const d=s.month+'-'+pad(n),e=map.get(d)
    return `<button class="cal-day ${d===today()?'is-today':''}" data-act="pick-date" data-key="${d}" aria-label="${japaneseDate(d)} ${e?TYPES[e.type]:'未記録'}"><b>${n}</b>${e?`<span class="cal-type ${e.type}">${TYPES[e.type]}</span>`:''}</button>`
  }).join('')
  const list=data.entries.filter(e=>query?matches(e):e.date.startsWith(s.month)).sort((a,b)=>b.date.localeCompare(a.date))
  return heading('記録の履歴','カレンダーの日付を選んで、記録を閲覧・編集できます。')+
  `<section class="card cal-card"><div class="section-top"><h2>${v.getFullYear()}年${v.getMonth()+1}月</h2><div class="head-actions">${navBtn('month-prev','前の月','left')}<label class="sr" for="cal-month">表示月</label><input type="month" id="cal-month" value="${s.month}">${navBtn('month-next','次の月','right')}</div></div>
  <div class="cal-grid">${[...'月火水木金土日'].map(n=>`<span class="dow">${n}</span>`).join('')}${cells}</div></section>
  <section class="card history-list"><div class="section-top"><h2>${query?'検索結果':'この月の記録'} <small>${list.length} 件</small></h2><form id="search-form" class="search"><input aria-label="全期間の記録を検索" type="search" name="query" value="${esc(s.query)}" placeholder="全期間の記録を検索"><button aria-label="検索">${icon('search',18)}</button></form></div>
  ${query?btn('clear-search','検索を解除','close','link'):''}${list.map(e=>`<button class="history-item" data-act="pick-date" data-key="${e.date}"><strong>${numDate(e.date)}（${weekdays[localDate(e.date).getDay()]}）</strong><span class="cal-type ${e.type}">${TYPES[e.type]}</span><span class="snippet">${esc(e.body||e.note||'本文なし')}</span><small>残業 ${duration(e.minutes)}</small></button>`).join('')||'<p class="empty">該当する記録はありません。</p>'}</section>`
}
export function statsView(data,s) {
  const y=s.year,p=policyFor(data,y),stats=leaveSummary(data,y),g=data.grants.filter(g=>fy(g.date)===y).sort((a,b)=>a.date.localeCompare(b.date))
  const months=Array.from({length:12},(_,i)=>(i<3?y:y+1)+'-'+pad((9+i)%12+1))
  const used=stats.used,exp=stats.expiry?numDate(stats.expiry)+' 期限':'対象なし'
  return heading('集計・有給',`管理年度　${y}/10/01 〜 ${y+1}/09/30`,`<div class="head-actions">${navBtn('fy-prev','前の管理年度','left')}<b>${y} 年度</b>${navBtn('fy-next','次の管理年度','right')}</div>`)+
  `<div class="stats-grid"><section class="card block">${cardTitle('leaf','有給休暇の残高')}<p class="period">${stats.asOf < y+'-10-01'?'年度開始前':numDate(stats.asOf)+' 時点'}</p><div class="stat-number">${stats.remaining}<small>日</small></div>${row('次に失効する日数',stats.expiring+' 日')}${row('有効期限（当日まで使用可）',exp)}${stats.uncovered?`<p class="notice">残高に充当できなかった取得が${stats.uncovered}日あります。付与・初期残を確認してください。</p>`:''}</section>
  <section class="card block">${cardTitle('chart','年間取得目標')}<p class="period">全日 1日 · 半日 0.5日</p><div class="ring-row"><div class="ring" style="--progress:${Math.min(100,stats.rate)}%"><b>${stats.rate}<small>%</small></b></div><div><p class="subtitle">取得日数</p><strong>${used}<small> / ${p.target} 日</small></strong></div></div>${row('目標までの残日数',stats.toTarget+' 日')}${btn('policy','年度設定','settings','wide subtle')}</section></div>
  <section class="card block"><div class="section-top">${cardTitle('calendar','この年度の付与')} ${btn('add-grant','付与を登録','plus')}</div>${g.length?g.map(gr=>`<div class="grant-row"><div><b>${numDate(gr.date)} 付与</b><p class="hint">有効期限　${numDate(gr.expiry)}</p></div><b>${gr.days} 日</b>${btn('edit-grant','編集','edit','',`data-id="${esc(gr.id)}"`)}</div>`).join(''):'<p class="empty">付与日・日数・有効期限を登録できます。</p>'}<p class="hint">繰越　${p.carry===null?'有効な残高を自動繰越':p.carry+' 日に設定'}　／　初期残　${p.opening===null?'設定なし':numDate(p.openingDate)+' に '+p.opening+' 日'}</p></section>
  <section class="card block"><div class="section-top">${cardTitle('clock','月別の残業時間')}<b>年度合計　${duration(overtime(data.entries,null,y))}</b></div><table><thead><tr><th>対象月</th><th>記録日数</th><th>残業時間</th></tr></thead><tbody>${months.map(m=>`<tr><th>${m.replace('-','年')}月</th><td>${data.entries.filter(e=>e.date.startsWith(m)).length} 日</td><td>${duration(overtime(data.entries,m))}</td></tr>`).join('')}</tbody></table></section>`
}
export function dataView(data,s) {
  const dates=data.entries.map(e=>e.date).sort()
  return heading('データ管理','この端末の記録を、ファイルに書き出して保管できます。')+reminder(data)+
  `<div class="stats-grid"><section class="card block">${cardTitle('archive','JSONバックアップ')}<p>勤務記録・有給設定・表示設定をまとめて保存します。</p>${row('勤務記録',data.entries.length+' 件')}${row('最終バックアップ',stampText(data.lastBackupAt))}${btn('export-json','バックアップを保存','download','primary wide')}</section>
  <section class="card block">${cardTitle('restore','バックアップの復元')}<p>JSONファイルを選択して内容を確認します。上書き時に現在のデータを端末内に退避します。</p><input id="restore-file" type="file" accept=".json,application/json" hidden>${btn('choose-restore','JSONを選択','file','wide')}${s.safety?btn('export-safety','復元直前の控えを保存','download','wide subtle'):''}</section></div>
  <section class="card block">${cardTitle('file','CSV出力')}<p>指定期間の勤務記録をExcel用CSVに書き出します。</p><form id="csv-form" class="inline-form"><label class="field">開始日<input type="date" required name="start" value="${dates[0]??today()}"></label><label class="field">終了日<input type="date" required name="end" value="${dates.at(-1)??today()}"></label><button>${icon('download',17)}CSVを保存</button></form></section>
  <section class="card block">${cardTitle('settings','アプリ設定')}<div class="setting-line"><label for="theme">表示モード</label><select id="theme">${Object.entries({system:'端末に合わせる',light:'ライト',dark:'ダーク'}).map(([k,v])=>`<option value="${k}" ${data.theme===k?'selected':''}>${v}</option>`).join('')}</select></div>${row('オフライン起動',esc(s.ready))}${row('端末内ストレージ',esc(s.persist))}${btn('persist','永続ストレージをリクエスト','shield','subtle')}<p class="hint">保存許可は端末が判断します。大切な記録はJSONでも保管してください。</p></section>`
}
const dateInput=(name,title,value)=>`<label class="field">${title}<input type="date" required name="${name}" value="${esc(value)}"></label>`
const daysInput=(name,title,value,required=false)=>`<label class="field">${title}<input type="number" inputmode="decimal" min="${required?'0.5':'0'}" max="10000" step="0.5" ${required?'required':''} name="${name}" value="${esc(value)}" placeholder="未設定"></label>`
export function grantFields(grant,year) {
  const d=grant?.date??(fy(today())===year?today():year+'-10-01')
  return dateInput('date','付与日',d)+daysInput('days','付与日数',grant?.days,true)+dateInput('expiry','有効期限',grant?.expiry??endOfYear(year+1))
}
export function policyFields(p) {
  return daysInput('target','年間取得目標（日）',p.target,true)+
  `<h3>繰越日数</h3><p class="hint">空欄で前年の未失効分を自動繰越。入力すると10月1日の付与前残高を置き換えます。</p>`+
  daysInput('carry','手動繰越（日）',p.carry)+dateInput('carryExpiry','手動繰越分の有効期限',p.carryExpiry)+
  `<h3>初期残日数</h3><p class="hint">年度途中に使い始める場合に入力します。基準日朝の残高（当日付与分を含む）を置き換え、その日の取得から差し引きます。</p>`+
  daysInput('opening','初期残（日）',p.opening)+dateInput('openingDate','基準日',p.openingDate)+dateInput('openingExpiry','初期残分の有効期限',p.openingExpiry)
}

