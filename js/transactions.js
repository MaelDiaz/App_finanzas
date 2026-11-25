import {getAll,put,remove} from "./database.js";
export const uid=()=>crypto.randomUUID?crypto.randomUUID():`${Date.now()}-${Math.random().toString(16).slice(2)}`;
export const todayISO=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;};
export const money=n=>new Intl.NumberFormat("es-MX",{style:"currency",currency:"MXN",maximumFractionDigits:2}).format(Number(n)||0);
export const dateLocal=(iso)=>{const [y,m,d]=iso.split("-").map(Number);return new Date(y,m-1,d);};
export async function listTransactions(){return (await getAll("transactions")).sort((a,b)=>b.date.localeCompare(a.date)||b.createdAt-a.createdAt);}
export async function saveTransaction(t){const now=Date.now();return put("transactions",{...t,id:t.id||uid(),createdAt:t.createdAt||now,updatedAt:now,amount:Math.round(Number(t.amount)*100)/100});}
export async function deleteTransaction(id){return remove("transactions",id);}
export function sum(items,kind){return items.filter(x=>!kind||x.type===kind).reduce((a,x)=>a+Number(x.amount||0),0);}
export function monthKey(iso){return iso.slice(0,7);}
