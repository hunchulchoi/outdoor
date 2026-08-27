const picker = document.querySelector('#picker');
const choices = {
  location: ['강원 · 홍천', '경기 · 양평', '충북 · 제천'],
  date: ['9.12 (토) — 9.13 (일)', '9.19 (토) — 9.20 (일)', '9.26 (토) — 9.27 (일)'],
  people: ['성인 1명', '성인 2명', '성인 3명', '성인 4명']
};
const targets = {location:'locationText', date:'dateText', people:'peopleText'};
document.querySelectorAll('.search-field').forEach(field => field.addEventListener('click', () => {
  const key = field.dataset.picker;
  picker.innerHTML = choices[key].map(v => `<button data-key="${key}">${v}</button>`).join('');
  picker.classList.add('open');
}));
picker.addEventListener('click', e => {
  if (!e.target.matches('button')) return;
  document.querySelector(`#${targets[e.target.dataset.key]}`).textContent = e.target.textContent;
  picker.classList.remove('open');
});
document.querySelector('#searchBtn').addEventListener('click', () => {
  document.querySelector('#cards').scrollIntoView({behavior:'smooth', block:'center'});
  document.querySelectorAll('.card').forEach((c,i) => { c.style.opacity='0'; setTimeout(()=>{c.style.opacity='1'},i*120); });
});
document.querySelector('#filters').addEventListener('click', e => {
  if (!e.target.matches('button')) return;
  document.querySelectorAll('#filters button').forEach(b=>b.classList.remove('active')); e.target.classList.add('active');
  const type=e.target.textContent;
  document.querySelectorAll('.card').forEach(c=>c.style.display=(type==='전체'||c.dataset.type===type)?'block':'none');
});
document.querySelectorAll('.heart').forEach(btn=>btn.addEventListener('click',e=>{e.stopPropagation();btn.textContent=btn.textContent==='♥'?'♡':'♥';btn.style.color=btn.textContent==='♥'?'#e66a36':''}));
const drawer=document.querySelector('#drawer'), backdrop=document.querySelector('#backdrop');
function openDrawer(){drawer.classList.add('open');backdrop.classList.add('open');drawer.setAttribute('aria-hidden','false')}
function closeDrawer(){drawer.classList.remove('open');backdrop.classList.remove('open');drawer.setAttribute('aria-hidden','true')}
document.querySelectorAll('.card').forEach(card=>card.addEventListener('click',openDrawer));
document.querySelector('#closeDrawer').addEventListener('click',closeDrawer);backdrop.addEventListener('click',closeDrawer);
function updateTotal(){let total=0;document.querySelectorAll('.drawer input:checked').forEach(i=>total+=Number(i.dataset.price));document.querySelector('#totalPrice').textContent=total.toLocaleString('ko-KR')+'원';document.querySelectorAll('.option').forEach(o=>o.classList.toggle('selected',o.querySelector('input').checked))}
document.querySelectorAll('.drawer input').forEach(i=>i.addEventListener('change',updateTotal));
document.querySelector('#payBtn').addEventListener('click',()=>{closeDrawer();const t=document.querySelector('#toast');t.classList.add('show');setTimeout(()=>t.classList.remove('show'),3500)});
