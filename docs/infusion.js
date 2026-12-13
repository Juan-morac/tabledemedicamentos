/* Conversión dimensional de infusiones. No contiene dosis ni preparaciones por medicamento. */
(function (root) {
  'use strict';
  const amounts = {mcg:{label:'µg (gammas)',factor:1,family:'mass'},mg:{label:'mg',factor:1000,family:'mass'},UI:{label:'UI',factor:1,family:'activity'}};
  const units = {};
  for (const [amount, spec] of Object.entries(amounts)) {
    for (const perKg of [true,false]) for (const time of ['min','h']) {
      const key=amount+(perKg?'/kg':'')+'/'+time;
      units[key]={label:spec.label+(perKg?'/kg':'')+'/'+time,factor:spec.factor*(time==='min'?60:1),perKg,family:spec.family};
    }
  }
  function number(value, zero=false) {
    const text=String(value??'').trim().replace(',','.');
    if(!/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(text))throw Error('Completa los valores con números válidos, sin separadores de miles.');
    const result=Number(text);
    if(!Number.isFinite(result)||(zero?result<0:result<=0))throw Error(zero?'La dosis o velocidad debe ser cero o mayor.':'El peso, la cantidad y el volumen deben ser mayores que cero.');
    return result;
  }
  function calculate(input) {
    const amount=amounts[input.amountUnit], unit=units[input.doseUnit];
    if(!amount||!unit||amount.family!==unit.family)throw Error('La concentración y la dosis deben usar unidades compatibles: masa con masa, o UI con UI.');
    if(!['toRate','toDose'].includes(input.direction)||!['mix','direct'].includes(input.preparation))throw Error('Selecciona el tipo de cálculo y de concentración.');
    const concentration=number(input.amount)*amount.factor/(input.preparation==='mix'?number(input.volume):1);
    const weight=unit.perKg?number(input.weight):1;
    const factor=unit.factor*weight;
    const value=number(input.direction==='toRate'?input.dose:input.rate,true);
    const result=input.direction==='toRate'?value*factor/concentration:value*concentration/factor;
    if(!Number.isFinite(concentration)||concentration<=0||!Number.isFinite(factor)||factor<=0||!Number.isFinite(result)||(value>0&&result===0))throw Error('Los valores exceden el rango de cálculo. Revisa las unidades y las cifras.');
    return {value:result,unit:input.direction==='toRate'?'mL/h':unit.label,concentration,family:amount.family,weight:unit.perKg?weight:null};
  }
  const html=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function format(value){return new Intl.NumberFormat('es-CL',{maximumSignificantDigits:9}).format(value);}
  function render(){return '<section class="section infusion" id="infusion-calculator" aria-label="Calculadora de infusión"><p class="eyebrow">Dosis y velocidad</p><h2>Calculadora de infusión</h2><p class="help">Ingresa la preparación real y la dosis prescrita. µg = microgramos (gammas). h = hora.</p><div class="infusion-directions" role="group" aria-label="Sentido del cálculo"><button type="button" data-direction="toRate" aria-pressed="true">Dosis → mL/h</button><button type="button" data-direction="toDose" aria-pressed="false">mL/h → Dosis</button></div><label class="form-field">Solución preparada<select data-value="preparation"><option value="mix">Cantidad de fármaco y volumen final</option><option value="direct">Concentración por mL</option></select></label><div class="infusion-row"><label class="form-field"><span id="infusion-amount-label">Cantidad de fármaco</span><input data-value="amount" type="text" inputmode="decimal" autocomplete="off" aria-labelledby="infusion-amount-label"></label><label class="form-field">Unidad<select data-value="amountUnit"><option value="mg">mg</option><option value="mcg">µg (gammas)</option><option value="UI">UI</option></select></label></div><label class="form-field" id="infusion-volume-field">Volumen final de la solución (mL)<input data-value="volume" type="text" inputmode="decimal" autocomplete="off"></label><label class="form-field">Unidad de la dosis<select data-value="doseUnit"></select></label><label class="form-field" id="infusion-weight-field">Peso del paciente (kg)<input data-value="weight" type="text" inputmode="decimal" autocomplete="off"></label><label class="form-field" id="infusion-dose-field">Dosis indicada<input data-value="dose" type="text" inputmode="decimal" autocomplete="off"></label><label class="form-field" id="infusion-rate-field" hidden>Velocidad de la bomba (mL/h)<input data-value="rate" type="text" inputmode="decimal" autocomplete="off"></label><div class="result infusion-result" id="infusion-result" aria-live="polite">Completa la preparación y la dosis para calcular.</div><p class="help">El volumen es el total final de la mezcla. Comprueba la preparación, las unidades y el resultado con la indicación y el protocolo institucional.</p></section>';}
  function mount(state) {
    const box=document.getElementById('infusion-calculator');if(!box)return;
    const fields=Object.fromEntries([...box.querySelectorAll('[data-value]')].map(field=>[field.dataset.value,field]));
    Object.assign(state,{direction:state.direction||'toRate',preparation:state.preparation||'mix',amountUnit:state.amountUnit||'mg',doseUnit:state.doseUnit||'mcg/kg/min'});
    function choices(){
      const family=amounts[state.amountUnit].family;
      const allowed=Object.entries(units).filter(([,spec])=>spec.family===family);
      if(!allowed.some(([key])=>key===state.doseUnit))state.doseUnit=allowed[0][0];
      fields.doseUnit.innerHTML=allowed.map(([key,spec])=>'<option value="'+html(key)+'">'+html(spec.label)+'</option>').join('');
    }
    function update() {
      const direct=state.preparation==='direct', inverse=state.direction==='toDose';
      document.getElementById('infusion-amount-label').textContent=direct?'Concentración de la solución':'Cantidad de fármaco';
      [...fields.amountUnit.options].forEach(option=>option.textContent=amounts[option.value].label+(direct?'/mL':''));
      document.getElementById('infusion-volume-field').hidden=direct;
      document.getElementById('infusion-weight-field').hidden=!units[state.doseUnit].perKg;
      document.getElementById('infusion-dose-field').hidden=inverse;
      document.getElementById('infusion-rate-field').hidden=!inverse;
      box.querySelectorAll('[data-direction]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.direction===state.direction)));
      const result=document.getElementById('infusion-result');
      try{
        const answer=calculate(state), base=answer.family==='mass'?'µg/mL':'UI/mL';
        result.innerHTML='<strong>'+(inverse?'Dosis administrada':'Velocidad de infusión')+'</strong><p class="infusion-number">'+html(format(answer.value))+' <span>'+html(answer.unit)+'</span></p><p>Concentración: '+html(format(answer.concentration))+' '+base+'</p><p class="help">'+(inverse?'Dosis = mL/h × concentración ÷ factor de unidad'+(answer.weight?' ÷ peso':''):'mL/h = dosis × factor de unidad'+(answer.weight?' × peso':'')+' ÷ concentración')+'</p>';
      }catch(error){result.textContent=error.message;}
    }
    choices();Object.entries(fields).forEach(([key,field])=>{field.value=state[key]??'';field.addEventListener(field.tagName==='SELECT'?'change':'input',()=>{state[key]=field.value;if(key==='amountUnit'){choices();fields.doseUnit.value=state.doseUnit;}update();});});
    box.querySelectorAll('[data-direction]').forEach(button=>button.onclick=()=>{state.direction=button.dataset.direction;update();});update();
  }
  root.InfusionCalc=Object.freeze({calculate,number,units,render,mount});
})(typeof window==='undefined'?globalThis:window);
