'use strict';
window.addEventListener('error',e=>{const m=document.getElementById('load-msg');if(m){m.hidden=false;m.textContent='Something went wrong: '+e.message}});
(()=>{
const $=id=>document.getElementById(id);
const MONTHS=['2026-12','2027-01','2027-02','2027-03','2027-04','2027-05','2027-06','2027-07','2027-08','2027-09','2027-10','2027-11','2027-12'];
const FORWARD=['Start','Bible words','Talk','Pray','Done','Next night ›'];
const fmt=new Intl.DateTimeFormat('en-US',{weekday:'long',month:'long',day:'numeric',year:'numeric'});
const monthFmt=new Intl.DateTimeFormat('en-US',{month:'long',year:'numeric'});
const localDate=s=>new Date(...s.split('-').map((v,i)=>Number(v)-(i===1?1:0)));
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const today=()=>iso(new Date());
// Same storage keys as the original site, so saved progress carries over.
const KEY='bedtime-with-god-2026-2027-read-v1',TEXTKEY='bedtime-with-god-text-size-v1';
const SIZES=['1','1.18','1.4'];
let lessons=[],lookup=new Map(),completed=new Set(),storageOK=true,sel=0,step=0,shownMonth=MONTHS[0];

function loadSaved(){
 try{const s=JSON.parse(localStorage.getItem(KEY)||'[]');if(Array.isArray(s))completed=new Set(s.filter(d=>lookup.has(d)));localStorage.setItem(KEY,JSON.stringify([...completed]))}
 catch{storageOK=false}
}
function save(){if(!storageOK)return;try{localStorage.setItem(KEY,JSON.stringify([...completed]))}catch{storageOK=false;$('storage-warning').hidden=false}}
function applySize(v){if(!SIZES.includes(v))return;document.documentElement.style.setProperty('--scale',v);document.querySelectorAll('.sz').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.size===v)))}
function nowIndex(){const t=today();return lookup.has(t)?lookup.get(t):(t<lessons[0].date?0:lessons.length-1)}

async function loadLessons(){
 if(window.LESSONS)return window.LESSONS;
 const parts=await Promise.all(MONTHS.map(m=>fetch('data/'+m+'.json').then(r=>{if(!r.ok)throw new Error(m);return r.json()})));
 return parts.flat();
}

const vocabulary=[
 [/\byahweh\b/i,'Yahweh','the name of the Lord God'],
 [/\bcovenant\b/i,'Covenant','a special promise or agreement'],
 [/\bremission\b/i,'Remission of sins','forgiveness for the wrong we have done'],
 [/\bsalvation\b/i,'Salvation','God rescuing us from sin and its consequences'],
 [/\brepent(?:ance|ed)?\b/i,'Repent','turn away from sin and back to God'],
 [/\bgrace\b/i,'Grace','God’s kindness that we do not earn'],
 [/\bmercy\b/i,'Mercy','kindness and compassion, even when someone has done wrong'],
 [/\brighteousness\b/i,'Righteousness','being right with God and doing what is right'],
 [/\bprophet(?:s)?\b/i,'Prophet','someone God sends to speak His message'],
 [/\bdisciples?\b/i,'Disciple','a follower of Jesus who learns from Him'],
 [/\bparable\b/i,'Parable','a story Jesus tells to teach a truth'],
 [/\bsabbath\b/i,'Sabbath','a special day of rest and worship'],
 [/\bfaith\b/i,'Faith','trusting God'],
 [/\bcompassion\b/i,'Compassion','caring about someone who needs help'],
 [/\bglorif(?:y|ied)\b/i,'Glorify','honor and praise God'],
 [/\bsin(?:s|ned)?\b/i,'Sin','doing what is wrong against God']
];
function renderWords(l){
 const text=l.shortPassages.flatMap(p=>p[1].map(v=>v[1])).join(' ');
 const matches=vocabulary.filter(([re])=>re.test(text));
 const primary=matches.filter(([,t])=>t!=='Yahweh');
 const terms=(primary.length?primary:matches).slice(0,2);
 const box=$('words');box.replaceChildren();box.hidden=!terms.length;
 if(!terms.length)return;
 const h=document.createElement('p');h.className='eyebrow';h.textContent='Words to know';box.append(h);
 for(const [,t,d] of terms){const p=document.createElement('p'),b=document.createElement('strong');b.textContent=t+': ';p.append(b,document.createTextNode(d));box.append(p)}
}
function renderPassages(id,passages){
 const target=$(id);target.replaceChildren();
 for(const [ref,verses] of passages){
  const s=document.createElement('section');s.className='passage';
  const h=document.createElement('h3');h.textContent=ref;s.append(h);
  for(const [n,w] of verses){
   const p=document.createElement('p');p.className='verse';
   const sup=document.createElement('sup');sup.textContent=n;p.append(sup);
   if(w)p.append(document.createTextNode(w));
   else{const note=document.createElement('span');note.className='variant-note';note.textContent='This verse number has no main-text wording in this WEB edition; see the publisher’s notes.';p.append(note)}
   s.append(p);
  }
  target.append(s);
 }
}
function renderArt(l){
 const art=$('art'),img=$('art-img');
 const sky=()=>{img.hidden=true;img.removeAttribute('src');art.classList.add('sky')};
 img.onerror=sky;
 if(typeof l.image==='string'&&/^images\/[\w.-]+\.(webp|png|jpe?g|svg)$/i.test(l.image)){
  art.classList.remove('sky');img.alt=l.imageAlt||'';img.hidden=false;
  img.src='../'+l.image;
 }else sky();
}
function renderLesson(){
 const l=lessons[sel];
 $('monthly').textContent='Month · '+l.monthlyTheme;
 $('week').textContent='This week: '+l.theme;
 $('title').textContent=l.title;
 $('date').textContent=fmt.format(localDate(l.date));
 $('tonight').hidden=l.date!==today();
 $('scripture').textContent=l.scripture;
 $('story').textContent=l.story;
 $('takeaway').textContent=l.takeaway;
 $('question').textContent=l.question;
 $('prayer').textContent=l.prayer;
 renderArt(l);
 renderPassages('short',l.shortPassages);
 renderPassages('passages',l.passages);
 renderWords(l);
 $('full').open=false;
 renderDone();
}
function renderDone(){
 const d=lessons[sel].date,on=completed.has(d);
 $('complete').setAttribute('aria-pressed',String(on));
 $('complete-label').textContent=on?'Read! Tap to undo':'We read it!';
 $('total').textContent=completed.size+' of '+lessons.length+' nights read so far';
}
function renderStep(focus){
 document.querySelectorAll('.step').forEach(s=>s.hidden=Number(s.dataset.step)!==step);
 document.querySelectorAll('#dots li').forEach((li,i)=>{li.className=i===step?'now':i<step?'done':''});
 $('back').disabled=step===0&&sel===0;
 $('back').textContent=step===0?'‹ Last night':'‹ Back';
 $('forward').textContent=FORWARD[step];
 $('bottom').hidden=false;
 if(focus){window.scrollTo(0,0);const h=document.querySelector('.step:not([hidden]) h1,.step:not([hidden]) h2');h&&h.focus({preventScroll:true})}
}
function goStep(n,focus=true){
 if(n<0){if(sel>0)open(sel-1);return}
 if(n>5){if(sel<lessons.length-1)open(sel+1);return}
 step=n;renderStep(focus);
}
function open(i,keepStep){
 if(i<0||i>=lessons.length)return;
 sel=i;shownMonth=lessons[i].date.slice(0,7);step=0;
 renderLesson();renderStep(true);renderCalendar();
 $('status').textContent=fmt.format(localDate(lessons[i].date))+': '+lessons[i].title;
}
function renderCalendar(){
 const m=$('month');
 if(!m.options.length)for(const x of MONTHS){const o=document.createElement('option');o.value=x;o.textContent=monthFmt.format(localDate(x+'-01'));m.append(o)}
 m.value=shownMonth;
 const mi=MONTHS.indexOf(shownMonth);
 $('month-prev').disabled=mi===0;$('month-next').disabled=mi===MONTHS.length-1;
 const days=lessons.filter(l=>l.date.startsWith(shownMonth));
 $('cal-theme').textContent=days[0].monthlyTheme;
 $('cal-connection').textContent=days[0].monthlyConnection;
 const grid=$('days');grid.replaceChildren();
 for(let i=0;i<localDate(days[0].date).getDay();i++){const e=document.createElement('span');e.setAttribute('aria-hidden','true');grid.append(e)}
 for(const l of days){
  const b=document.createElement('button');b.type='button';b.className='day';b.textContent=Number(l.date.slice(-2));
  const act=l.date===lessons[sel].date,done=completed.has(l.date);
  b.classList.toggle('selected',act);b.classList.toggle('is-complete',done);b.classList.toggle('is-today',l.date===today());
  b.setAttribute('aria-pressed',String(act));
  b.setAttribute('aria-label',fmt.format(localDate(l.date))+': '+l.title+(done?' (read)':''));
  b.addEventListener('click',()=>{$('menu').close();open(lookup.get(l.date))});
  grid.append(b);
 }
 const count=days.filter(l=>completed.has(l.date)).length,pct=Math.round(count/days.length*100);
 $('m-label').textContent=monthFmt.format(localDate(shownMonth+'-01'));
 $('m-count').textContent=count+' / '+days.length+' read';
 $('fill').style.width=pct+'%';$('track').setAttribute('aria-valuenow',pct);
 $('track').setAttribute('aria-valuetext',count+' of '+days.length+' lessons read');
 $('go-unread').disabled=completed.size===lessons.length;
}
function wire(){
 $('back').addEventListener('click',()=>goStep(step-1));
 $('forward').addEventListener('click',()=>goStep(step+1));
 $('complete').addEventListener('click',()=>{
  const d=lessons[sel].date;completed.has(d)?completed.delete(d):completed.add(d);save();renderDone();renderCalendar();
  $('status').textContent=completed.has(d)?'Marked as read.':'Marked as unread.';
 });
 const menu=$('menu');
 $('open-menu').addEventListener('click',()=>{shownMonth=lessons[sel].date.slice(0,7);renderCalendar();(menu.showModal?menu.showModal():menu.setAttribute('open',''))});
 $('close-menu').addEventListener('click',()=>menu.close());
 menu.addEventListener('click',e=>{if(e.target===menu)menu.close()});
 $('go-today').addEventListener('click',()=>{menu.close();open(nowIndex())});
 $('go-unread').addEventListener('click',()=>{const i=lessons.findIndex((l,j)=>j>=sel&&!completed.has(l.date)),f=lessons.findIndex(l=>!completed.has(l.date));menu.close();if(f>=0)open(i>=0?i:f)});
 $('month-prev').addEventListener('click',()=>{const i=MONTHS.indexOf(shownMonth)-1;if(i>=0){shownMonth=MONTHS[i];renderCalendar()}});
 $('month-next').addEventListener('click',()=>{const i=MONTHS.indexOf(shownMonth)+1;if(i<MONTHS.length){shownMonth=MONTHS[i];renderCalendar()}});
 $('month').addEventListener('change',e=>{shownMonth=e.target.value;renderCalendar()});
 document.querySelectorAll('.sz').forEach(b=>b.addEventListener('click',()=>{applySize(b.dataset.size);try{localStorage.setItem(TEXTKEY,b.dataset.size)}catch{}}));
 document.addEventListener('keydown',e=>{
  if(menu.open||e.target.closest('select,input,textarea,details>summary')||e.altKey||e.ctrlKey||e.metaKey)return;
  if(e.key==='ArrowRight')goStep(step+1);else if(e.key==='ArrowLeft')goStep(step-1);
 });
 let x0=null,y0=0;
 document.addEventListener('touchstart',e=>{x0=e.touches[0].clientX;y0=e.touches[0].clientY},{passive:true});
 document.addEventListener('touchend',e=>{
  if(x0===null||menu.open)return;const dx=e.changedTouches[0].clientX-x0,dy=e.changedTouches[0].clientY-y0;x0=null;
  if(Math.abs(dx)>70&&Math.abs(dy)<45){if(e.target.closest('.full[open]'))return;dx<0?goStep(step+1):goStep(step-1)}
 },{passive:true});
}
async function init(){
 const dots=$('dots');for(let i=0;i<6;i++)dots.append(document.createElement('li'));
 let saved='1';try{const s=localStorage.getItem(TEXTKEY);if(SIZES.includes(s))saved=s}catch{}
 applySize(saved);
 try{lessons=await loadLessons()}catch{$('load-msg').textContent='Sorry, tonight’s story didn’t load. Check your connection and refresh this page.';return}
 lookup=new Map(lessons.map((l,i)=>[l.date,i]));
 loadSaved();if(!storageOK)$('storage-warning').hidden=false;
 $('load-msg').hidden=true;
 wire();
 open(nowIndex());
}
init();
})();
