import {getAll,getOne,put,remove,exportAll,bulkReplace} from "./database.js";
import {listTransactions,saveTransaction,deleteTransaction,todayISO,money,dateLocal} from "./transactions.js";
import {listCategories,saveCategory,deleteCategory,seedCategories} from "./categories.js";
import {listPayments,listDebts,saveDebtPlan,markPaymentPaid,markPaymentPending,deleteDebt} from "./debts.js";
import {renderDashboard} from "./dashboard.js";

let selectedDate=todayISO(),state={transactions:[],categories:[],payments:[],openingCapital:0};
const $=s=>document.querySelector(s),dialogs=["movementDialog","categoriesDialog","debtsDialog","settingsDialog","historyDialog"];
// Crea el botón de inicio dentro de la barra flotante sin duplicar el menú inferior.
const floatingHome=document.createElement("button");
// Asigna un identificador para aplicar estilos y localizar el botón con accesibilidad.
floatingHome.id="floatingHomeBtn";
// Define el tipo de control para evitar envíos accidentales de formularios.
floatingHome.type="button";
// Describe la acción del botón para lectores de pantalla.
floatingHome.setAttribute("aria-label","Volver al inicio");
// Agrega el botón al extremo izquierdo de la barra flotante.
$("#addMovementBtn").before(floatingHome);
// Hace que el botón regrese suavemente al inicio del dashboard.
floatingHome.onclick=()=>window.scrollTo({top:0,behavior:"smooth"});
function toast(msg){const el=$("#toast");el.textContent=msg;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),2200);}
function open(id){$(id).showModal();}
function closeDialogs(){$$("dialog").forEach(d=>d.close());}
function $$(s){return [...document.querySelectorAll(s)];}
function escapeHTML(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
async function refresh(){
 state.transactions=await listTransactions();state.categories=await listCategories();state.payments=await listPayments();
 // Obtiene el capital inicial correspondiente al mes calendario actual del indicador.
 const key=`capital-${todayISO().slice(0,7)}`;state.openingCapital=(await getOne("settings",key))?.value||0;
 renderDashboard({...state,selectedDate,setSelectedDate:d=>{selectedDate=d;refresh();}});
}
function resetMovement(){ $("#movementForm").reset();$("#movementId").value="";$("#movementDate").value=todayISO();$("#movementType").value="expense";$("#movementTitle").textContent="Nuevo movimiento";populateCategories();}
function populateCategories(){const sel=$("#movementCategory");sel.innerHTML=state.categories.map(c=>`<option value="${c.id}">${escapeHTML(c.name)}</option>`).join("");}
function movementDialog(t){resetMovement();if(t){$("#movementId").value=t.id;$("#movementType").value=t.type;$("#movementAmount").value=t.amount;$("#movementDescription").value=t.description;$("#movementCategory").value=t.categoryId||"";$("#movementDate").value=t.date;$("#movementTitle").textContent="Editar movimiento";}toggleCategory();}
function toggleCategory(){$("#categoryField").classList.toggle("hidden",$("#movementType").value==="income");}
$("#movementType").addEventListener("change",toggleCategory);
// Conecta el botón flotante de movimiento sin depender de la navegación inferior eliminada.
$("#addMovementBtn").onclick=()=>{movementDialog();open("#movementDialog");};
$("#movementForm").addEventListener("submit",async e=>{e.preventDefault();const type=$("#movementType").value,amount=Number($("#movementAmount").value),description=$("#movementDescription").value.trim(),categoryId=$("#movementCategory").value||null,date=$("#movementDate").value;
 if(!Number.isFinite(amount)||amount<=0||!date||!description||(type==="expense"&&!categoryId)){toast("Revisa los datos del movimiento.");return;}
 const id=$("#movementId").value||undefined;await saveTransaction({id,type,amount,description,categoryId:type==="expense"?categoryId:null,date});closeDialogs();await refresh();toast("Movimiento guardado.");});
$("#manageCategoriesBtn").onclick=async()=>{renderCategories();open("#categoriesDialog");};
async function renderCategories(){const list=$("#categoriesList");list.innerHTML="";for(const c of state.categories){const row=document.createElement("div");row.className="list-row";row.innerHTML=`<div class="list-main"><div><strong>${escapeHTML(c.name)}</strong><small>Presupuesto mensual: ${money(c.budget)}</small></div></div><div class="row-actions"><button data-edit="${c.id}">Editar</button><button data-delete="${c.id}">Eliminar</button></div>`;row.querySelector("[data-edit]").onclick=()=>{$("#categoryId").value=c.id;$("#categoryName").value=c.name;$("#categoryBudget").value=c.budget;};row.querySelector("[data-delete]").onclick=async()=>{const used=state.transactions.some(t=>t.categoryId===c.id);if(!confirm(used?"Esta categoría tiene movimientos históricos. Se eliminará la categoría, pero los movimientos conservarán su registro. ¿Continuar?":"¿Eliminar categoría?"))return;await deleteCategory(c.id);await refresh();renderCategories();};list.append(row);}}
$("#categoryForm").onsubmit=async e=>{e.preventDefault();await saveCategory({id:$("#categoryId").value||undefined,name:$("#categoryName").value.trim(),budget:Number($("#categoryBudget").value)});e.target.reset();$("#categoryId").value="";await refresh();renderCategories();toast("Categoría guardada.");};
$("#manageDebtsBtn").onclick=$("#addDebtBtn").onclick=async()=>{renderPayments();$("#debtForm").reset();$("#debtId").value="";$("#debtFirstDate").value=todayISO();open("#debtsDialog");};
$("#debtForm").onsubmit=async e=>{e.preventDefault();const plan={id:$("#debtId").value||undefined,title:$("#debtTitle").value.trim(),creditor:$("#debtCreditor").value.trim(),amount:Number($("#debtAmount").value),firstDate:$("#debtFirstDate").value,frequency:$("#debtFrequency").value,count:Number($("#debtCount").value),color:$("#debtColor").value};if(!plan.title||plan.amount<=0||!plan.firstDate||plan.count<1){toast("Revisa los datos del pago.");return;}await saveDebtPlan(plan);e.target.reset();$("#debtFirstDate").value=todayISO();await refresh();renderPayments();toast("Vencimientos generados.");};
async function renderPayments(){const list=$("#allPayments");list.innerHTML="";for(const p of state.payments){const row=document.createElement("div");row.className="list-row";row.innerHTML=`<div class="list-main"><i class="color-dot" style="background:${p.color}"></i><div><strong>${escapeHTML(p.title)} · ${money(p.amount)}</strong><small>${p.dueDate} · ${p.status==="paid"?"Pagado":"Pendiente"} · ${escapeHTML(p.creditor||"")}</small></div></div><div class="row-actions">${p.status==="paid"?`<button data-pending="${p.id}">Revertir</button>`:`<button data-pay="${p.id}">Pagado</button>`}</div>`;const pay=row.querySelector("[data-pay]");if(pay)pay.onclick=async()=>{await markPaymentPaid(p.id,state.categories[0]?.id);await refresh();renderPayments();toast("Pago registrado como egreso.");};const pending=row.querySelector("[data-pending]");if(pending)pending.onclick=async()=>{if(!confirm("Revertir el pago también eliminará el egreso vinculado. ¿Continuar?"))return;await markPaymentPending(p.id);await refresh();renderPayments();};list.append(row);}}
document.addEventListener("pay-payment",async e=>{await markPaymentPaid(e.detail,state.categories[0]?.id);await refresh();toast("Pago registrado.");});
// Abre la configuración usando siempre el capital inicial del mes calendario actual.
$("#settingsBtn").onclick=async()=>{const key=`capital-${todayISO().slice(0,7)}`;$("#openingCapital").value=(await getOne("settings",key))?.value||0;open("#settingsDialog");};
// Guarda el capital inicial en el mes actual aunque el usuario esté consultando una semana histórica.
$("#settingsForm").onsubmit=async e=>{e.preventDefault();await put("settings",{key:`capital-${todayISO().slice(0,7)}`,value:Number($("#openingCapital").value)});await refresh();closeDialogs();toast("Capital inicial actualizado.");};
$("#allTransactionsBtn").onclick=()=>{const list=$("#historyList");list.innerHTML="";state.transactions.forEach(t=>{const row=document.createElement("div");row.className="list-row";row.innerHTML=`<div class="list-main"><div><strong>${escapeHTML(t.description)} · ${money(t.amount)}</strong><small>${t.date} · ${t.type==="income"?"Ingreso":"Gasto"}</small></div></div><div class="row-actions"><button data-edit="${t.id}">Editar</button><button data-del="${t.id}">Borrar</button></div>`;row.querySelector("[data-edit]").onclick=()=>{movementDialog(t);closeDialogs();open("#movementDialog");};row.querySelector("[data-del]").onclick=async()=>{if(confirm("¿Eliminar este movimiento? Si corresponde a un pago, el pago también quedará pendiente.")){if(t.paymentId)await markPaymentPending(t.paymentId);else await deleteTransaction(t.id);await refresh();$("#allTransactionsBtn").click();}};list.append(row);});open("#historyDialog");};
$("#exportBtn").onclick=async()=>{const data=await exportAll(),blob=new Blob([JSON.stringify(data,null,2)],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=`mi-panel-respaldo-${todayISO()}.json`;a.click();URL.revokeObjectURL(url);toast("Respaldo exportado.");};
$("#importFile").onchange=async e=>{const file=e.target.files[0];if(!file)return;try{const data=JSON.parse(await file.text());if(data.schemaVersion!==1)throw new Error("Versión de respaldo no compatible.");if(!confirm("Importar reemplazará todos los datos actuales de esta aplicación. ¿Continuar?"))return;await bulkReplace(data);await refresh();toast("Respaldo importado.");}catch(err){alert(`No se pudo importar: ${err.message}`);}e.target.value="";};
$$("[data-close]").forEach(b=>b.onclick=()=>b.closest("dialog").close());
$$("dialog").forEach(d=>d.addEventListener("click",e=>{if(e.target===d)d.close();}));
// La configuración continúa disponible desde el botón superior de ajustes.
// El botón flotante de Inicio gestiona directamente el regreso al inicio del dashboard.
await seedCategories();
if("serviceWorker" in navigator)navigator.serviceWorker.register("./service-worker.js").catch(console.error);
await refresh();
