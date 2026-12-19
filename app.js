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
let comicPanels=[],comicIndex=0,comicFull=true,comicEditing=false,comicEdits=new Map();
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
  img.src=l.image;
 }else sky();
}
// Comic metadata references positions in full Scripture, not duplicated text.
function prepareComic(l){
 const meta=l.comic, all=l.passages.flatMap(([ref, verses])=>verses.map(v=>({ref,verse:v})));
 if(!meta||!Array.isArray(meta.panels)||!meta.panels.length)return [];
 const used=[];
 const out=meta.panels.map(panel=>{
  const {start,end,image,alt,speech,narration,ratio,sky,tight}=panel;
  if(!Number.isInteger(start)||!Number.isInteger(end)||start<0||end<start||end>=all.length||
    typeof image!=='string'||!/^images\/[\w.-]+\.(webp|png|jpe?g)$/i.test(image))return null;
  const items=all.slice(start,end+1);for(let i=start;i<=end;i++)used.push(i);
  return {items,image,alt:alt||'',speech:speech===true,tight:tight===true,narration:Array.isArray(narration)?narration:[],ratio:Number.isFinite(ratio)&&ratio>0?ratio:4/3,sky:typeof sky==='string'&&/^#[0-9a-f]{6}$/i.test(sky)?sky:'#82c3f3'};
 });
 return out.every(Boolean)&&used.length===all.length&&used.every((v,i)=>v===i)?out:[];
}
function renderComic(){
 const box=$('comic-reader'),short=$('short'),has=comicPanels.length>0;
 box.hidden=!has;short.hidden=has;
 if(!has)return;
 $('comic-ref').textContent=lessons[sel].scripture;
 const grid=$('comic-grid');grid.replaceChildren();grid.classList.toggle('is-full',comicFull);grid.classList.toggle('is-odd',comicPanels.length%2===1);grid.classList.toggle('is-short',comicPanels.length<=2);grid.classList.toggle('is-long',comicPanels.length>=8);
 $('comic-single').setAttribute('aria-pressed',String(!comicFull));
 $('comic-full').setAttribute('aria-pressed',String(comicFull));
 $('comic-edit').setAttribute('aria-pressed',String(comicEditing));
 $('comic-edit').textContent=comicEditing?'Exit editing':'Edit text';
 $('comic-edit-note').hidden=!comicEditing;
 $('comic-reset').hidden=!comicEditing;
 const chosen=comicFull?comicPanels:[comicPanels[comicIndex]];
 for(const panel of chosen){
  const card=document.createElement('article'); card.className='comic-panel'+(panel.tight?' is-tight':'');card.style.setProperty('--art-ratio',String(panel.ratio));card.style.setProperty('--art-reserve',String(72/panel.ratio)+'%');card.style.setProperty('--art-sky',panel.sky);if(panel.crop)card.style.setProperty('--art-crop',String(panel.crop));
  const art=document.createElement('div');art.className='comic-art';
  const img=document.createElement('img');img.src=panel.image;img.alt=panel.alt;img.decoding='async';img.loading=(panel===chosen[0]?'eager':'lazy');
  img.addEventListener('error',()=>{art.hidden=true},{once:true});
  art.append(img);card.append(art);
  const overlay=document.createElement('div');overlay.className='comic-overlay';
  let caption;
  for(const {ref,verse:[n,w]} of panel.items){
   // Separate introductory narration from Zechariah's spoken words in panel one.
   const speech=panel.speech&&!panel.narration.includes(n);
   const style='comic-caption'+(speech?' is-speech':'');
   if(!caption||caption.className!==style){
    caption=document.createElement('div');caption.className=style;overlay.append(caption);
   }
   const p=document.createElement('p');p.className='comic-verse';
   const sup=document.createElement('sup');sup.textContent=n;
   const body=document.createElement('span');body.className='comic-text';
   const key=ref+':'+n;body.textContent=comicEditing&&comicEdits.has(key)?comicEdits.get(key):w||'';
   if(comicEditing){
    body.setAttribute('contenteditable','plaintext-only');
    body.setAttribute('role','textbox');
    body.setAttribute('aria-label','Edit verse '+n);
    body.setAttribute('spellcheck','false');
    body.addEventListener('input',()=>comicEdits.set(key,body.textContent));
    // Paste only text, not formatting or markup.
    body.addEventListener('paste',e=>{
     e.preventDefault();
     const plain=e.clipboardData.getData('text/plain');
     const range=window.getSelection();
     if(range&&range.rangeCount){
      const r=range.getRangeAt(0);if(!body.contains(r.commonAncestorContainer))return;
      r.deleteContents();const t=document.createTextNode(plain);r.insertNode(t);
      r.setStartAfter(t);r.collapse(true);range.removeAllRanges();range.addRange(r);
      comicEdits.set(key,body.textContent);
     }
    });
   }
   p.append(sup,body);caption.append(p);
  }
  card.append(overlay);grid.append(card);
 }
 $('comic-controls').hidden=comicFull;
 $('comic-count').textContent='Panel '+(comicIndex+1)+' of '+comicPanels.length;
 const pages=$('comic-pages');pages.replaceChildren();
 for(let i=0;i<comicPanels.length;i++){
  const b=document.createElement('button');b.type='button';b.textContent=i+1;
  b.setAttribute('aria-label','Panel '+(i+1)+' of '+comicPanels.length);
  if(i===comicIndex)b.setAttribute('aria-current','true');
  b.addEventListener('click',()=>{comicIndex=i;renderComic();renderStep(false);$('comic-pages').children[i]?.focus()});
  pages.append(b);
 }
}
function comicNavigate(dir){
 if(step!==2||!comicPanels.length||comicFull)return false;
 const next=comicIndex+dir;
 if(next<0||next>=comicPanels.length)return false;
 comicIndex=next;renderComic();renderStep(false);window.scrollTo(0,0);return true;
}
function navigate(dir){if(!comicNavigate(dir))goStep(step+dir)}
function setComicView(full){
 comicFull=full;renderComic();renderStep(false);
}
function renderLesson(){
 const l=lessons[sel];
 comicPanels=prepareComic(l);comicIndex=0;comicFull=true;comicEditing=false;comicEdits.clear();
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
 renderComic();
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
 $('forward').textContent=(step===2&&comicPanels.length&&!comicFull&&comicIndex<comicPanels.length-1)?'Next panel ›':FORWARD[step];
 if(step===2&&comicPanels.length&&!comicFull&&comicIndex>0)$('back').textContent='‹ Panel';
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
 $('back').addEventListener('click',()=>navigate(-1));
 $('forward').addEventListener('click',()=>navigate(1));
 $('comic-single').addEventListener('click',()=>setComicView(false));
 $('comic-full').addEventListener('click',()=>setComicView(true));
 $('comic-edit').addEventListener('click',()=>{comicEditing=!comicEditing;if(!comicEditing)comicEdits.clear();renderComic()});
 $('comic-reset').addEventListener('click',()=>{comicEdits.clear();renderComic()});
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
  if(menu.open||e.target.closest('select,input,textarea,[contenteditable],details>summary')||e.altKey||e.ctrlKey||e.metaKey)return;
  if(e.key==='ArrowRight')navigate(1);else if(e.key==='ArrowLeft')navigate(-1);
 });
 let x0=null,y0=0;
 document.addEventListener('touchstart',e=>{x0=e.touches[0].clientX;y0=e.touches[0].clientY},{passive:true});
 document.addEventListener('touchend',e=>{
  if(x0===null||menu.open||comicEditing){x0=null;return;}const dx=e.changedTouches[0].clientX-x0,dy=e.changedTouches[0].clientY-y0;x0=null;
  if(Math.abs(dx)>70&&Math.abs(dy)<45){if(e.target.closest('.full[open]'))return;dx<0?navigate(1):navigate(-1)}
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
