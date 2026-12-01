import {renderWeek,renderGauge} from "./charts.js";
import {money,sum,dateLocal,monthKey} from "./transactions.js";
export function renderDashboard(data){
 const {transactions,categories,payments,openingCapital,selectedDate,setSelectedDate}=data;
 const month=monthKey(selectedDate),monthTx=transactions.filter(t=>monthKey(t.date)===month);
 const income=sum(monthTx,"income"),expenses=sum(monthTx,"expense"),capital=Number(openingCapital||0)+income,available=capital-expenses;
 document.querySelector("#monthLabel").textContent=new Intl.DateTimeFormat("es-MX",{month:"long",year:"numeric"}).format(dateLocal(selectedDate));
 document.querySelector("#availableValue").textContent=money(available);document.querySelector("#capitalTotal").textContent=money(capital);
 document.querySelector("#monthExpenses").textContent=money(expenses);document.querySelector("#availableSmall").textContent=money(available);
 document.querySelector("#negativeNotice").classList.toggle("hidden",available>=0);
 // Envía el capital y los gastos reales para que el gauge calcule su balance exacto.
 renderGauge({total:capital,expenses});
 const day=renderWeek(document.querySelector("#weekChart"),transactions,selectedDate,setSelectedDate);
 document.querySelector("#selectedDateLabel").textContent=dateLocal(selectedDate).toLocaleDateString("es-MX",{weekday:"long",day:"numeric",month:"short"});
 document.querySelector("#dayIncome").textContent=money(day.income);document.querySelector("#dayExpense").textContent=money(day.expense);document.querySelector("#dayBalance").textContent=money(day.income-day.expense);
 document.querySelector("#categoryDateLabel").textContent=`Gastos del ${dateLocal(selectedDate).toLocaleDateString("es-MX",{day:"numeric",month:"long"})}`;
 const bars=document.querySelector("#categoryBars");bars.innerHTML="";
 const dayExpenses=transactions.filter(t=>t.date===selectedDate&&t.type==="expense");
 categories.forEach(c=>{const spent=dayExpenses.filter(t=>t.categoryId===c.id).reduce((s,t)=>s+t.amount,0);const budget=Number(c.budget)||0;const pct=budget>0?Math.min(100,spent/budget*100):(spent>0?100:0);const over=Math.max(0,spent-budget);
 const row=document.createElement("div");row.className="category-row";row.innerHTML=`<div class="category-top"><strong>${escapeHTML(c.name)}</strong><span>${money(spent)} / ${money(budget)} · Restante ${money(budget-spent)}</span></div><div class="budget-track"><div class="budget-spent" style="width:${pct}%"></div></div>${over>0?`<small class="budget-over">Exceso: ${money(over)}</small>`:""}`;
 row.addEventListener("click",()=>{
   const old=row.querySelector(".category-movements");
   if(old){old.remove();return;}
   const detail=document.createElement("div");detail.className="category-movements";
   const matches=dayExpenses.filter(t=>t.categoryId===c.id);
   detail.innerHTML=matches.length?matches.map(t=>`<div class="list-row"><div class="list-main"><div><strong>${escapeHTML(t.description)}</strong><small>${t.date} · Gasto</small></div></div><b class="negative">${money(t.amount)}</b></div>`).join(""):'<p class="empty-state">Sin movimientos en esta fecha.</p>';
   row.append(detail);
 });row.style.cursor="pointer";bars.append(row);});
 if(!categories.length)bars.innerHTML='<p class="empty-state">Agrega categorías para controlar tus presupuestos.</p>';
 const future=payments.filter(p=>p.status==="pending"&&p.dueDate>=selectedDate).slice(0,50);
 const next=future[0],nextBox=document.querySelector("#nextPayment");
 if(next){const diff=Math.round((dateLocal(next.dueDate)-dateLocal(selectedDate))/86400000);nextBox.innerHTML=`<div><span>Próximo pago · ${escapeHTML(next.title)}</span><strong>${diff===0?"Vence hoy":`Faltan ${diff} días`}</strong></div><strong>${money(next.amount)}</strong>`;}else nextBox.innerHTML='<span>No hay pagos pendientes próximos.</span>';
 const start=dateLocal(selectedDate),end=new Date(start);end.setDate(end.getDate()+30);
 const timeline=document.querySelector("#timeline");timeline.innerHTML="";
 future.filter(p=>dateLocal(p.dueDate)<=end).forEach(p=>{const diff=(dateLocal(p.dueDate)-start)/86400000;const mark=document.createElement("div");mark.className="timeline-mark";mark.style.left=`${Math.max(1,Math.min(99,diff/30*100))}%`;mark.style.background=p.color;mark.innerHTML=`<span>${p.dueDate.slice(8,10)}</span>`;mark.title=`${p.title}: ${money(p.amount)}`;timeline.append(mark);});
 const list=document.querySelector("#upcomingList");list.innerHTML="";
 future.filter(p=>dateLocal(p.dueDate)<=end).forEach(p=>{const row=document.createElement("div");row.className="list-row";row.innerHTML=`<div class="list-main"><i class="color-dot" style="background:${p.color}"></i><div><strong>${escapeHTML(p.title)}</strong><small>${p.dueDate} · ${escapeHTML(p.creditor||"Sin acreedor")}</small></div></div><div class="row-actions"><b>${money(p.amount)}</b><button data-pay="${p.id}">Pagado</button></div>`;row.querySelector("button").addEventListener("click",()=>document.dispatchEvent(new CustomEvent("pay-payment",{detail:p.id})));list.append(row);});
 if(!list.children.length)list.innerHTML='<p class="empty-state">No hay vencimientos en los próximos 30 días.</p>';
 const recent=transactions.slice().sort((a,b)=>b.date.localeCompare(a.date)||b.createdAt-a.createdAt).slice(0,5);const rec=document.querySelector("#recentTransactions");rec.innerHTML="";
 recent.forEach(t=>{const c=categories.find(x=>x.id===t.categoryId);const row=document.createElement("div");row.className="transaction-row";row.innerHTML=`<div><strong>${escapeHTML(t.description)}</strong><small>${t.date} · ${t.type==="income"?"Ingreso":escapeHTML(c?.name||"Gasto")}</small></div><strong class="${t.type==="income"?"positive":"negative"}">${t.type==="income"?"+":"−"}${money(t.amount)}</strong>`;rec.append(row);});
 if(!recent.length)rec.innerHTML='<p class="empty-state">Todavía no hay movimientos registrados.</p>';
}
function showCategoryMovements(c,items){const matches=items.filter(t=>t.categoryId===c.id);alert(`${c.name}\n\n${matches.length?matches.map(t=>`${t.description}: ${money(t.amount)} (${t.date})`).join("\n"):"Sin movimientos en esta fecha."}`);}
function escapeHTML(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
