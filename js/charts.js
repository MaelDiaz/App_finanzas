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
// Renderiza las semanas completas anteriores a la semana de la fecha seleccionada.
export function renderPastWeeks(container,transactions,selected){
  // Obtiene el lunes de la semana que contiene la fecha seleccionada.
  const currentMonday=dateLocal(selected);
  // Normaliza la fecha seleccionada al lunes de su semana.
  currentMonday.setDate(currentMonday.getDate()-((currentMonday.getDay()+6)%7));
  // Guarda las semanas anteriores que tienen al menos un movimiento registrado.
  const previousWeekKeys=new Set();
  // Recorre todos los movimientos para identificar sus semanas correspondientes.
  transactions.forEach(transaction=>{
    // Convierte la fecha del movimiento a una fecha local segura.
    const transactionDate=dateLocal(transaction.date);
    // Calcula el lunes de la semana a la que pertenece el movimiento.
    const transactionMonday=new Date(transactionDate);
    // Ajusta el movimiento al inicio de su semana de lunes a domingo.
    transactionMonday.setDate(transactionMonday.getDate()-((transactionMonday.getDay()+6)%7));
    // Convierte el lunes calculado en una clave comparable con formato ISO.
    const weekKey=`${transactionMonday.getFullYear()}-${String(transactionMonday.getMonth()+1).padStart(2,"0")}-${String(transactionMonday.getDate()).padStart(2,"0")}`;
    // Conserva solamente semanas anteriores a la semana actualmente seleccionada.
    if(transactionMonday<currentMonday)previousWeekKeys.add(weekKey);
  });
  // Ordena las semanas pasadas desde la más reciente hasta la más antigua.
  const previousWeeks=[...previousWeekKeys].sort((a,b)=>b.localeCompare(a));
  // Limpia el contenedor antes de dibujar el historial actualizado.
  container.innerHTML="";
  // Muestra un mensaje claro cuando todavía no existen semanas anteriores con movimientos.
  if(!previousWeeks.length){container.innerHTML='<p class="empty-state">Todavía no hay semanas anteriores con movimientos.</p>';return;}
  // Usa las mismas abreviaturas de lunes a domingo que el gráfico de la semana actual.
  const names=["L","M","M","J","V","S","D"];
  // Dibuja una gráfica independiente para cada semana pasada encontrada.
  previousWeeks.forEach(weekKey=>{
    // Convierte la clave de la semana en una fecha local.
    const weekMonday=dateLocal(weekKey);
    // Genera las siete fechas que forman la semana histórica.
    const dates=Array.from({length:7},(_,index)=>{const day=new Date(weekMonday);day.setDate(weekMonday.getDate()+index);return `${day.getFullYear()}-${String(day.getMonth()+1).padStart(2,"0")}-${String(day.getDate()).padStart(2,"0")}`;});
    // Calcula ingresos y gastos diarios para la semana histórica.
    const sums=dates.map(date=>({date,income:transactions.filter(t=>t.date===date&&t.type==="income").reduce((sum,t)=>sum+t.amount,0),expense:transactions.filter(t=>t.date===date&&t.type==="expense").reduce((sum,t)=>sum+t.amount,0)}));
    // Usa el ingreso máximo de esa semana como escala común para sus barras.
    const max=Math.max(1,...sums.map(day=>day.income));
    // Calcula el domingo que cierra el periodo mostrado.
    const weekSunday=new Date(weekMonday);weekSunday.setDate(weekMonday.getDate()+6);
    // Crea el bloque visual que contiene el rango y la gráfica diaria.
    const block=document.createElement("div");
    // Separa visualmente cada semana histórica de la siguiente.
    block.style.marginBottom="22px";
    // Crea el encabezado con el rango exacto de fechas de la semana.
    const heading=document.createElement("div");
    // Reutiliza el estilo de encabezado existente en las tarjetas del dashboard.
    heading.className="section-heading";
    // Presenta el rango de lunes a domingo para evitar confundir periodos.
    heading.innerHTML=`<strong>${weekMonday.toLocaleDateString("es-MX",{day:"numeric",month:"short"})} – ${weekSunday.toLocaleDateString("es-MX",{day:"numeric",month:"short",year:"numeric"})}</strong>`;
    // Crea la rejilla de siete días reutilizando el estilo del gráfico actual.
    const chart=document.createElement("div");
    // Aplica la misma clase visual que usa la semana actual.
    chart.className="week-chart";
    // Describe el contenido del gráfico para tecnologías de asistencia.
    chart.setAttribute("aria-label",`Ingresos y egresos de la semana del ${weekKey}`);
    // Inserta cada día como una barra acumulada de gasto rojo sobre saldo verde.
    sums.forEach((day,index)=>{
      // Crea el botón visual de cada día histórico sin alterar la fecha seleccionada.
      const column=document.createElement("button");
      // Aplica el mismo estilo de columna que el gráfico semanal principal.
      column.className="day-column";
      // Evita que el botón histórico intente enviar formularios si el componente cambia de contexto.
      column.type="button";
      // Coloca el rojo primero y el verde después para que el verde quede abajo dentro del flex.
      column.innerHTML=`<div class="day-stack"><div class="day-red" style="height:${Math.min(100,day.expense/max*100)}%"></div><div class="day-green" style="height:${Math.max(0,(day.income-day.expense)/max*100)}%"></div></div><b>${names[index]}</b><small>${Number(day.date.slice(-2))}</small>`;
      // Expone el detalle diario al pasar el cursor o enfocar el día.
      column.title=`${day.date} · Ingresos ${money(day.income)} · Egresos ${money(day.expense)}`;
      // Agrega la columna terminada a la gráfica de la semana correspondiente.
      chart.append(column);
    });
    // Agrega el encabezado de fechas antes de la gráfica diaria.
    block.append(heading);
    // Agrega la gráfica diaria al bloque semanal.
    block.append(chart);
    // Agrega la semana completa al contenedor de historial.
    container.append(block);
  });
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
