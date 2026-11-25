import {money,dateLocal} from "./transactions.js";
export function renderWeek(container,transactions,selected,onSelect){
  const now=dateLocal(selected),monday=new Date(now);const offset=(monday.getDay()+6)%7;monday.setDate(monday.getDate()-offset);
  const days=Array.from({length:7},(_,i)=>{const d=new Date(monday);d.setDate(monday.getDate()+i);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;});
  const sums=days.map(date=>({date,income:transactions.filter(t=>t.date===date&&t.type==="income").reduce((s,t)=>s+t.amount,0),expense:transactions.filter(t=>t.date===date&&t.type==="expense").reduce((s,t)=>s+t.amount,0)}));
  const max=Math.max(1,...sums.map(x=>x.income));const names=["L","M","M","J","V","S","D"];
  container.innerHTML="";
  sums.forEach((x,i)=>{const col=document.createElement("button");col.className=`day-column ${x.date===selected?"selected":""}`;col.innerHTML=`<div class="day-stack"><div class="day-green" style="height:${Math.max(0,(x.income-x.expense)/max*100)}%"></div><div class="day-red" style="height:${Math.min(100,x.expense/max*100)}%"></div></div><b>${names[i]}</b><small>${Number(x.date.slice(-2))}</small>`;col.title=`${x.date} · Ingresos ${money(x.income)} · Egresos ${money(x.expense)}`;col.addEventListener("click",()=>onSelect(x.date));container.append(col);});
  return sums.find(x=>x.date===selected)||{date:selected,income:0,expense:0};
}
export function renderGauge({total,available}){
  const safeTotal=Math.max(0,total),ratio=safeTotal>0?Math.max(0,Math.min(1,available/safeTotal)):0;
  const spent=1-ratio;
  document.querySelector("#gaugeAvailable").setAttribute("stroke-dasharray",`${ratio*100} 100`);
  document.querySelector("#gaugeSpent").setAttribute("stroke-dasharray",`${spent*100} 100`);
  const angle=(-90+ratio*180)*Math.PI/180,cx=160,cy=160,r=112;
  const x=cx+r*Math.cos(angle),y=cy+r*Math.sin(angle);
  const needle=document.querySelector("#gaugeNeedle");needle.setAttribute("x2",x);needle.setAttribute("y2",y);
}