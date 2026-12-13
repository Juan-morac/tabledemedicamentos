// Preparación revisada 2026-12-13; KCl y tablas de NaCl conservados del original.
function field(label,value,wide=false){ if(!value) return ""; return `<div class="field ${wide?'wide':''}"><label>${esc(label)}</label><div>${esc(value)}</div></div>`; }
function defaultDoseForMed(){return {value:'',unit:'mg'};}
function quickDosesForMed(){return [];}
function preparationVolume(m,value,unit){
 const raw=String(value??'').trim().replace(',','.');
 if(!/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(raw)||Number(raw)<=0)return null;
 const factor={g:1000,mg:1,mcg:0.001}[unit];
 if(!factor||!Number.isFinite(m.maxMgMl)||m.maxMgMl<=0)return null;
 const volume=Number(raw)*factor/m.maxMgMl;
 return Number.isFinite(volume)&&volume>0?Math.ceil(volume):null;
}
function antiCalcText(m){
 const vol=preparationVolume(m,dose,unit);
 if(vol===null)return '<strong>Volumen final de dilución</strong><p>Ingresa la dosis prescrita, mayor que cero, y su unidad.</p>';
 return '<strong>Volumen final de dilución</strong><p>Para no superar '+esc(m.maxMgMl)+' mg/mL: al menos <b>'+vol+' mL finales</b>.</p><p>'+esc(m.dilucion)+'</p><small>Incluye el volumen del medicamento reconstituido. No es el volumen a extraer del vial ni una recomendación de dosis. Verifica vía, producto y protocolo.</small>';
}
function updateAntiCalcResult(){const result=document.getElementById('antiCalcResult');if(result)result.innerHTML=antiCalcText(selected);}
function antiCalc(m){
 if(!Number.isFinite(m.maxMgMl)||m.maxMgMl<=0)return '';
 return '<section class="section"><h3>Calculadora de dilución</h3><label class="subtitle" for="doseInput">Dosis ya prescrita</label><div class="doseRow"><input class="input" id="doseInput" type="text" inputmode="decimal" autocomplete="off" value="'+esc(dose)+'"><select class="select" id="unitSel"><option value="mg" '+(unit==='mg'?'selected':'')+'>mg</option><option value="g" '+(unit==='g'?'selected':'')+'>g</option><option value="mcg" '+(unit==='mcg'?'selected':'')+'>mcg</option></select></div><div class="result" id="antiCalcResult">'+antiCalcText(m)+'</div></section>';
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
 if(cat==="Vasoactiva") return '<section class="clinicalAlert vaso"><strong>🚨 Alerta vía vasoactiva</strong>Seleccionar acceso, concentración y vigilancia según el fármaco y el protocolo. Si se utiliza una vía periférica, vigilar estrechamente el sitio y contar con un plan ante extravasación. No todos los medicamentos de esta categoría tienen los mismos requisitos.</section>';
 if(name.includes("potasio") || name.includes("kcl")) return '<section class="clinicalAlert electro"><strong>⚠️ Alerta vía potasio</strong>No administrar en bolo. VVP solo dentro del límite recomendado. Si supera concentración/dosis segura, usar vía central y monitorización estricta.</section>';
 if(name.includes("sodio") || name.includes("nacl") || name.includes("suero")) return '<section class="clinicalAlert electro"><strong>⚠️ Alerta vía sodio</strong>No pasar soluciones hipertónicas por vía venosa periférica salvo concentración recomendada o indicación/protocolo específico. Para concentraciones mayores, preferir CVC/VVC.</section>';
 return "";
}
