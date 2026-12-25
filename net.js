'use strict';
/* Where a campaign is kept. On its own web address it lives in the same Firebase project as the Old World map,
   under its own code and its own key, so the two never touch. Anywhere Firebase cannot be reached (a claude.ai page, or offline)
   it is kept in this browser and everyone plays on one screen. */
const NET=(()=>{
const DB='https://oldworld-d81c1-default-rtdb.europe-west1.firebasedatabase.app',SLOT='galaxy',LS='hwo-crusade:';let fb=null,db=null,stop=null;
const clean=s=>String(s||'').trim().toLowerCase().replace(/[^a-z0-9-]+/g,'-').replace(/^-+|-+$/g,'').slice(0,40),path=c=>`campaigns/galaxy-${clean(c)}/${SLOT}`;
async function start(){if(!/(^|\.)github\.io$|^localhost$|^127\./.test(location.hostname)||/nosync/.test(location.search))return false;
 try{const v='https://www.gstatic.com/firebasejs/10.14.1/firebase-',[a,d]=await Promise.race([Promise.all([import(v+'app.js'),import(v+'database.js')]),new Promise((_,n)=>setTimeout(()=>n(Error('slow')),9000))]);fb=d;db=d.getDatabase(a.initializeApp({databaseURL:DB,projectId:'oldworld-d81c1'}));return true}catch(e){console.warn('Shared saving is unavailable',e);return false}}
function watch(code,cb){stop?.();stop=null;if(db){stop=fb.onValue(fb.ref(db,path(code)),s=>cb(s.val()),()=>cb(null));return}
 let v=null;try{v=localStorage.getItem(LS+clean(code))}catch(e){}cb(v);const f=e=>{if(e.key===LS+clean(code)&&e.newValue)cb(e.newValue)};addEventListener('storage',f);stop=()=>removeEventListener('storage',f)}
/* refuses to write over a copy it has not seen: base is the stamp of the copy this one was made from */
async function save(code,text,base){if(!db){try{localStorage.setItem(LS+clean(code),text)}catch(e){}return}
 const r=await fb.runTransaction(fb.ref(db,path(code)),cur=>{if(cur&&base!=null){let t=0;try{t=JSON.parse(cur).updatedAt||0}catch(e){}if(t!==base)return cur}return text});const got=r.snapshot.val();if(got!==text){const e=Error('overtaken');e.current=got;throw e}}
async function drop(code){if(db)await fb.remove(fb.ref(db,path(code)));else try{localStorage.removeItem(LS+clean(code))}catch(e){}}
async function digest(salt,t){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(salt+':'+t));return[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}
return{start,watch,save,drop,digest,clean,shared:()=>!!db}})();
