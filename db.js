import {initialData,validateData} from './model.js'
let connection
export async function database() {
  if (!connection) connection=new Promise((resolve,reject)=>{
    // Keep the name, store and keys stable across app-shell releases.
    const scope=new URL('.',import.meta.url).pathname
    const request=indexedDB.open('my-work-log:'+scope,1)
    request.onupgradeneeded=()=>{request.result.createObjectStore('journal')}
    request.onblocked=()=>reject(new Error('ほかの画面のMy Work Logを閉じてから開き直してください。'))
    request.onerror=()=>reject(request.error)
    request.onsuccess=()=>{
      const db=request.result
      db.onversionchange=()=>{db.close(); connection=null}
      resolve(db)
    }
  }).catch(error=>{connection=null; throw error})
  return connection
}
export async function read(key='current') {
  const db=await database()
  return new Promise((resolve,reject)=>{
    const req=db.transaction('journal').objectStore('journal').get(key)
    req.onsuccess=()=>resolve(req.result ?? (key==='current' ? {revision:0,data:initialData()} : null))
    req.onerror=()=>reject(req.error)
  })
}
export async function commit(revision,data,{restore=false}={}) {
  validateData(data)
  const db=await database()
  return new Promise((resolve,reject)=>{
    const tx=db.transaction('journal','readwrite')
    const store=tx.objectStore('journal')
    const req=store.get('current')
    let conflict=false
    req.onsuccess=()=>{
      const old=req.result ?? {revision:0,data:initialData()}
      if(old.revision!==revision) { conflict=true; tx.abort(); return }
      if(restore) store.put({at:new Date().toISOString(),data:old.data},'beforeRestore')
      store.put({revision:revision+1,data},'current')
    }
    tx.oncomplete=()=>resolve({revision:revision+1,data})
    tx.onabort=()=>reject(conflict ? new Error('別の画面で更新されました。入力を控えてから、この画面を開き直してください。') : tx.error ?? new Error('保存を完了できませんでした。空き容量を確認してください。'))
  })
}

