import {getAll,put,remove} from "./database.js";
import {uid,todayISO} from "./transactions.js";
import {saveTransaction,deleteTransaction} from "./transactions.js";
import {getOne} from "./database.js";
const addDays=(iso,n)=>{const d=new Date(`${iso}T12:00:00`);d.setDate(d.getDate()+n);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;};
const addMonths=(iso,n)=>{const [y,m,d]=iso.split("-").map(Number);const target=new Date(y,m-1+n,1);const last=new Date(target.getFullYear(),target.getMonth()+1,0).getDate();target.setDate(Math.min(d,last));return `${target.getFullYear()}-${String(target.getMonth()+1).padStart(2,"0")}-${String(target.getDate()).padStart(2,"0")}`;};
export async function listPayments(){return (await getAll("payments")).sort((a,b)=>a.dueDate.localeCompare(b.dueDate));}
export async function listDebts(){return getAll("debts");}
export async function saveDebtPlan(plan){
  const id=plan.id||uid(),now=Date.now(),debt={...plan,id,amount:Number(plan.amount),count:Number(plan.count),updatedAt:now};
  await put("debts",debt);
  const existing=(await listPayments()).filter(p=>p.debtId===id);
  const paid=existing.filter(p=>p.status==="paid");
  for(const p of existing.filter(p=>p.status!=="paid"))await remove("payments",p.id);
  for(let i=0;i<debt.count;i++){
    const dueDate=debt.frequency==="weekly"?addDays(debt.firstDate,i*7):debt.frequency==="biweekly"?addDays(debt.firstDate,i*14):debt.frequency==="once"?debt.firstDate:addMonths(debt.firstDate,i);
    const prior=existing.find(p=>p.dueDate===dueDate&&p.status==="paid");
    if(prior)continue;
    await put("payments",{id:uid(),debtId:id,title:debt.title,creditor:debt.creditor,amount:debt.amount,dueDate,color:debt.color,status:"pending",transactionId:null});
  }
  return debt;
}
export async function markPaymentPaid(paymentId,categoryId){
  const p=await getOne("payments",paymentId);if(!p||p.status==="paid")return;
  const tx=await saveTransaction({type:"expense",amount:p.amount,description:`Pago: ${p.title}`,categoryId:categoryId||null,date:todayISO(),paymentId:p.id});
  await put("payments",{...p,status:"paid",paidAt:todayISO(),transactionId:tx.id});
}
export async function markPaymentPending(paymentId){
  const p=await getOne("payments",paymentId);if(!p||p.status!=="paid")return;
  if(p.transactionId)await deleteTransaction(p.transactionId);
  await put("payments",{...p,status:"pending",paidAt:null,transactionId:null});
}
export async function deleteDebt(id){
  const payments=(await listPayments()).filter(p=>p.debtId===id);
  for(const p of payments){if(p.status==="paid"&&p.transactionId)continue;await remove("payments",p.id);}
  await remove("debts",id);
}