import {lookupCity} from './src/astrology-platform/data-core.js';
import {renderNatalChartView} from './src/astrology-platform/pages/natal-chart.js';
import {renderSynastryView} from './src/astrology-platform/pages/synastry.js';
const form=document.querySelector('form.natal-form-inner,form:has(#p1-date)');
if (form) {
  const locale=document.documentElement.lang.split('-')[0];
  const natal=form.classList.contains('natal-form-inner');
  const output=document.createElement('div');
  output.setAttribute('aria-live','polite');
  form.after(output);
  const unknown=document.querySelector('#time-unknown');
  unknown?.addEventListener('change',()=>{for(const id of ['birth-hour','birth-min'])document.getElementById(id).disabled=unknown.checked});
  window.addEventListener('pagehide',()=>{form.reset();output.replaceChildren()});
  form.addEventListener('click',event=>{
    const button=event.target.closest('button[type=button]');
    if(!button)return;
    const target=button.getAttribute('onclick')?.match(/getElementById\('(birth-place|p1-city|p2-city)'\)\.value='([^']+)'/);
    if(target)document.getElementById(target[1]).value=target[2];
  });
  const calculate=event=>{
    event.preventDefault();
    if(!form.reportValidity())return;
    const input=Object.fromEntries(new FormData(form));
    const dayValid=s=>{const d=new Date(s+'T12:00:00Z');return /^\d{4}-\d{2}-\d{2}$/.test(s)&&isFinite(d)&&d.toISOString().slice(0,10)===s};
    if(natal) input.time=document.querySelector('#birth-hour').value+':'+document.querySelector('#birth-min').value;
    else {
      for(const key of ['p1_date','p2_date'])if(!dayValid(input[key])){form.elements[key].setCustomValidity('Invalid date');form.reportValidity();form.elements[key].setCustomValidity('');return}
      // The original date-only synastry engine computes both positions at UTC noon.
      // It does not use cities, so never interpolate free-text input into its markup.
      for(const key of ['p1_city','p2_city'])if(!lookupCity(input[key],{exact:true})?.timezone){form.elements[key].setCustomValidity('Select a listed city');form.reportValidity();form.elements[key].setCustomValidity('');return}
      delete input.p1_city;delete input.p2_city;
    }
    const view=natal?renderNatalChartView({locale,searchParams:input,submitted:true}):renderSynastryView({locale,searchParams:input});
    const fragment=document.createElement('template');
    fragment.innerHTML=view;
    const result=natal?fragment.content.querySelector('#natal-results,[role=alert]'):fragment.content.querySelector('form')?.parentElement.nextElementSibling;
    output.replaceChildren(...(result?[result]:[]));
    output.scrollIntoView({block:'start'});
  };
  form.addEventListener('submit',calculate);
  const submit=form.querySelector('[data-calculate]');
  submit.addEventListener('click',calculate);
  submit.disabled=false;
}
