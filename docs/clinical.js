// Funciones del repositorio original c8e9c97; fórmulas conservadas.
function field(label,value,wide=false){ if(!value) return ""; return `<div class="field ${wide?'wide':''}"><label>${esc(label)}</label><div>${esc(value)}</div></div>`; }
function defaultDoseForMed(m){
 const txt = `${m.nombre||""} ${m.presentacion||""}`.toLowerCase();
 if(txt.includes("voriconazol") || txt.includes("200 mg") || txt.includes("200mg")) return {value:200,unit:"mg"};
 return {value:1,unit:"g"};
}
function quickDosesForMed(m){
 const txt = `${m.nombre||""} ${m.presentacion||""}`.toLowerCase();
 if(txt.includes("voriconazol") || txt.includes("200 mg") || txt.includes("200mg")) return [{v:200,u:"mg",label:"200 mg"},{v:400,u:"mg",label:"400 mg"},{v:600,u:"mg",label:"600 mg"},{v:800,u:"mg",label:"800 mg"}];
 return [{v:0.5,u:"g",label:"0,5 g"},{v:1,u:"g",label:"1 g"},{v:1.5,u:"g",label:"1,5 g"},{v:2,u:"g",label:"2 g"}];
}
function antiCalcText(m){
 const has=!!m.maxMgMl;
 const doseMg = unit==="g" ? Number(dose||0)*1000 : (unit==="mcg" ? Number(dose||0)/1000 : Number(dose||0));
 const vol = has ? Math.ceil(doseMg / m.maxMgMl) : null;
 return has ? `<strong>Resultado</strong><p>Volumen mínimo aproximado: <b>${vol} mL</b></p><p>Concentración máxima: ${m.maxMgMl} mg/mL</p><p>Dilución de tabla: ${esc(m.dilucion)}</p><small>Usar el menor volumen seguro, respetando concentración máxima y protocolo local.</small>` : `<strong>Resultado</strong><p>No hay concentración máxima numérica para cálculo automático. Usar dilución indicada en la tabla.</p><p>Dilución de tabla: ${esc(m.dilucion)}</p><small>Usar el menor volumen seguro, respetando la tabla y protocolo local.</small>`;
}
function updateAntiCalcResult(){
 const result=document.getElementById("antiCalcResult");
 if(result) result.innerHTML=antiCalcText(selected);
}
function antiCalc(m){
 const quick = quickDosesForMed(m);
 return `<section class="section"><h3>Calculadora de preparación</h3>
   <div class="actionGrid"><button class="action primary">Preparar dosis</button></div>
   <label class="subtitle">¿Cuánto tienes que administrar?</label>
   <div class="doseRow"><input class="input" id="doseInput" type="number" value="${esc(dose)}"><select class="select" id="unitSel"><option value="g" ${unit==="g"?'selected':''}>g</option><option value="mg" ${unit==="mg"?'selected':''}>mg</option><option value="mcg" ${unit==="mcg"?'selected':''}>mcg</option></select></div>
   <div class="quick">${quick.map(d=>`<button data-dose="${d.v}" data-unit="${d.u}">${d.label}</button>`).join("")}</div>
   <div class="result" id="antiCalcResult">${antiCalcText(m)}</div>
  </section>`;
}
function kclCalc(){
 const g=Number(kclG||0);
 const isDanger = via==="VVP" ? g>=4 : g>=6;
 let volumen, conc, vel;
 if(via==="VVP"){volumen=Math.ceil((g/3)*1000)+" mL mínimo"; conc="Máx. 3 g por 1000 mL"; vel=`No superar 0,5 g/h por BIC · tiempo mínimo aprox. ${Math.ceil(g/0.5)} h`;}
 else {volumen=Math.ceil((g/3)*100)+" mL mínimo"; conc="Máx. 3 g por 100 mL"; vel=`No superar 1 g/h por BIC · tiempo mínimo aprox. ${Math.ceil(g/1)} h`;}
 return `<section class="section"><div class="kclBox"><h3>⚙️ Carga de potasio / KCl</h3><p class="subtitle">Calcula con el menor volumen seguro según la tabla institucional. Pensado para restricción hídrica, especialmente pacientes renales.</p>
 <label class="subtitle">Vía de administración</label><div class="route"><button class="${via==='VVP'?'active':''}" data-via="VVP">VVP</button><button class="${via==='CVC'?'active':''}" data-via="CVC">CVC</button></div>
 <label class="subtitle">Cantidad de KCl a administrar</label><div class="quick">${[1,2,3,4,5,6,7,8].map(n=>`<button class="kclDose ${((via==='VVP'?n>=4:n>=6))?'danger':'safe'} ${kclG==n?'active':''}" data-kcl="${n}">${n} g</button>`).join("")}</div>
 <div class="kclResult ${isDanger?'red':''}"><strong>${isDanger?'Alerta de seguridad':'Resultado seguro mínimo'}</strong><p>Vía: ${via}</p><p>Dosis: ${g} g de KCl</p><p>Volumen: <b>${volumen}</b></p><p>Concentración: ${conc}</p><p>Velocidad: ${vel}</p><small>⚠ Nunca administrar KCl en bolo. Monitorizar y vigilar sitio de inserción.</small></div>
 </div></section>`;
}
function naclTables(){
 let out = `<section class="section"><h3>🧪 Preparación de sueros hipertónicos NaCl</h3><p class="subtitle">Se muestra la tabla institucional. Sin calculadora de carga de sodio.</p>`;
 for(const [group,tables] of Object.entries(NACL_TABLES)){
   out += `<div class="naclGroup"><h4>${esc(group)}</h4>`;
   for(const [title, rows] of Object.entries(tables)){
     out += `<b>${esc(title)}</b><table class="miniTable">`;
     rows.forEach((r,i)=>{out += `<tr>${r.map(c=>i===0?`<th>${esc(c)}</th>`:`<td>${esc(c)}</td>`).join("")}</tr>`});
     out += `</table>`;
   }
   out += `</div>`;
 }
 return out + `</section>`;
}
function clinicalAlert(m){
 const name=String(m.nombre||"").toLowerCase();
 const cat=String(m.categoria||"");
 if(cat==="Vasoactiva") return '<section class="clinicalAlert vaso"><strong>🚨 Alerta vía vasoactiva</strong>En caso de urgencia, iniciar por vía venosa periférica. Solicitar instalación de catéter venoso central y retirar vía venosa periférica después de su uso.</section>';
 if(name.includes("potasio") || name.includes("kcl")) return '<section class="clinicalAlert electro"><strong>⚠️ Alerta vía potasio</strong>No administrar en bolo. VVP solo dentro del límite recomendado. Si supera concentración/dosis segura, usar vía central y monitorización estricta.</section>';
 if(name.includes("sodio") || name.includes("nacl") || name.includes("suero")) return '<section class="clinicalAlert electro"><strong>⚠️ Alerta vía sodio</strong>No pasar soluciones hipertónicas por vía venosa periférica salvo concentración recomendada o indicación/protocolo específico. Para concentraciones mayores, preferir CVC/VVC.</section>';
 return "";
}
