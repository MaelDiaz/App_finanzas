import {money,dateLocal} from "./transactions.js";
export function renderWeek(container,transactions,selected,onSelect){
  const now=dateLocal(selected),monday=new Date(now);const offset=(monday.getDay()+6)%7;monday.setDate(monday.getDate()-offset);
  const days=Array.from({length:7},(_,i)=>{const d=new Date(monday);d.setDate(monday.getDate()+i);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;});
  const sums=days.map(date=>({date,income:transactions.filter(t=>t.date===date&&t.type==="income").reduce((s,t)=>s+t.amount,0),expense:transactions.filter(t=>t.date===date&&t.type==="expense").reduce((s,t)=>s+t.amount,0)}));
  const max=Math.max(1,...sums.map(x=>x.income));const names=["L","M","M","J","V","S","D"];
  container.innerHTML="";
  // Inserta primero el gasto para que el layout flex lo coloque arriba del verde, que queda anclado abajo.
  sums.forEach((x,i)=>{const col=document.createElement("button");col.className=`day-column ${x.date===selected?"selected":""}`;col.innerHTML=`<div class="day-stack"><div class="day-red" style="height:${Math.min(100,x.expense/max*100)}%"></div><div class="day-green" style="height:${Math.max(0,(x.income-x.expense)/max*100)}%"></div></div><b>${names[i]}</b><small>${Number(x.date.slice(-2))}</small>`;col.title=`${x.date} · Ingresos ${money(x.income)} · Egresos ${money(x.expense)}`;col.addEventListener("click",()=>onSelect(x.date));container.append(col);});
  return sums.find(x=>x.date===selected)||{date:selected,income:0,expense:0};
}
// Dibuja el gauge usando el capital total y el gasto acumulado del mes.
export function renderGauge({total,expenses}){
  // Convierte ambos valores a números no negativos para evitar proporciones inválidas.
  const safeTotal=Math.max(0,Number(total)||0),safeExpenses=Math.max(0,Number(expenses)||0);
  // Calcula la fracción gastada y la limita al arco completo cuando el gasto supera el capital.
  const spent=safeTotal>0?Math.min(1,safeExpenses/safeTotal):(safeExpenses>0?1:0);
  // Calcula la fracción disponible como el segmento restante del arco.
  const available=1-spent;
  // Dibuja el segmento verde desde el inicio izquierdo hasta el punto exacto de balance.
  document.querySelector("#gaugeAvailable").setAttribute("stroke-dasharray",`${available*100} ${100-available*100}`);
  // Define la longitud del segmento rojo que representa el gasto total del mes.
  document.querySelector("#gaugeSpent").setAttribute("stroke-dasharray",`${spent*100} 100`);
  // Desplaza el segmento rojo hasta que comience justo donde termina el segmento verde.
  document.querySelector("#gaugeSpent").setAttribute("stroke-dashoffset",`${-available*100}`);
  // Convierte la proporción disponible en el ángulo real del arco, desde la izquierda hacia la derecha pasando por arriba.
  const angle=(180+available*180)*Math.PI/180;
  // Define el centro geométrico y el radio de la aguja dentro del SVG.
  const cx=160,cy=160,r=112;
  // Calcula las coordenadas del extremo de la aguja usando el ángulo de balance.
  const x=cx+r*Math.cos(angle),y=cy+r*Math.sin(angle);
  // Obtiene la aguja y actualiza su extremo para que apunte a la frontera gasto-disponible.
  const needle=document.querySelector("#gaugeNeedle");
  // Actualiza la coordenada horizontal del extremo de la aguja.
  needle.setAttribute("x2",x);
  // Actualiza la coordenada vertical del extremo de la aguja.
  needle.setAttribute("y2",y);
}
