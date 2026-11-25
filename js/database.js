const DB_NAME = "mi-panel-personal";
const DB_VERSION = 1;
const STORES = ["transactions","categories","debts","payments","settings"];
export function openDB(){
  return new Promise((resolve,reject)=>{
    const req=indexedDB.open(DB_NAME,DB_VERSION);
    req.onupgradeneeded=()=>{
      const db=req.result;
      if(!db.objectStoreNames.contains("transactions")){const s=db.createObjectStore("transactions",{keyPath:"id"});s.createIndex("date","date");s.createIndex("paymentId","paymentId");}
      if(!db.objectStoreNames.contains("categories"))db.createObjectStore("categories",{keyPath:"id"});
      if(!db.objectStoreNames.contains("debts"))db.createObjectStore("debts",{keyPath:"id"});
      if(!db.objectStoreNames.contains("payments")){const s=db.createObjectStore("payments",{keyPath:"id"});s.createIndex("dueDate","dueDate");s.createIndex("debtId","debtId");}
      if(!db.objectStoreNames.contains("settings"))db.createObjectStore("settings",{keyPath:"key"});
    };
    req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
  });
}
export async function getAll(store){const db=await openDB();return new Promise((res,rej)=>{const r=db.transaction(store).objectStore(store).getAll();r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);});}
export async function getOne(store,key){const db=await openDB();return new Promise((res,rej)=>{const r=db.transaction(store).objectStore(store).get(key);r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);});}
export async function put(store,value){const db=await openDB();return new Promise((res,rej)=>{const tx=db.transaction(store,"readwrite");tx.objectStore(store).put(value);tx.oncomplete=()=>res(value);tx.onerror=()=>rej(tx.error);});}
export async function remove(store,key){const db=await openDB();return new Promise((res,rej)=>{const tx=db.transaction(store,"readwrite");tx.objectStore(store).delete(key);tx.oncomplete=()=>res();tx.onerror=()=>rej(tx.error);});}
export async function bulkReplace(data){
  const db=await openDB();
  return new Promise((resolve,reject)=>{
    const tx=db.transaction(STORES,"readwrite");
    for(const name of STORES){const s=tx.objectStore(name);s.clear();for(const item of (data[name]||[]))s.put(item);}
    tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);
  });
}
export async function exportAll(){
  const out={schemaVersion:1,exportedAt:new Date().toISOString()};
  for(const s of STORES)out[s]=await getAll(s);
  return out;
}
export const STORE_NAMES=STORES;