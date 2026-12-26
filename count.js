/* Counts taps only. Never names, photos, catchphrases, chat, ZIP codes or friend lists. */
const SITE=location.origin+location.pathname.replace(/index\.html$/,'');
const tk=(()=>{
const get=k=>{try{return localStorage.getItem(k)}catch{return null}},set=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
const log=window.__ev=[],sig=()=>navigator.globalPrivacyControl===true||navigator.doNotTrack==='1',US=(()=>{try{return /^(America\/(New_York|Chicago|Denver|Los_Angeles|Phoenix|Anchorage|Boise|Detroit|Juneau|Sitka|Nome|Yakutat|Metlakatla|Adak|Menominee|Indiana\/|Kentucky\/|North_Dakota\/)|Pacific\/Honolulu$|US\/)/.test(Intl.DateTimeFormat().resolvedOptions().timeZone||'')}catch{return false}})(),off=()=>sig()||(US?get('count')==='0':get('count')!=='1');
const OK={screen:1,item:1,liked:1,kind:1,how:1,answer:1,days_since_first:1,visit_number:1};
let on=false;
const start=()=>{if(on||off()||!/^G-[A-Z0-9]+$/.test(window.GA_ID||''))return;on=true;window.dataLayer=window.dataLayer||[];window.gtag=function(){dataLayer.push(arguments)};gtag('js',new Date());
gtag('config',GA_ID,{send_page_view:false,page_location:SITE,page_referrer:'',allow_google_signals:false,allow_ad_personalization_signals:false});
const s=document.createElement('script');s.async=true;s.src='https://www.googletagmanager.com/gtag/js?id='+GA_ID;document.head.append(s)};
const tk=(name,p={})=>{if(off())return;const q={};for(const k in p)if(OK[k]&&/^[\w-]{1,24}$/.test(String(p[k])))q[k]=p[k];log.push([name,q]);start();if(on)gtag('event',name,{...q,page_location:SITE})};
const now=Date.now(),first=+get('v0')||now,last=+get('v1')||0;let n=+get('vn')||0;
const visit=()=>{if(!off()){if(now-last>18e5)n++;set('v0',first);set('v1',now);set('vn',n);tk('visit',{days_since_first:Math.min(60,Math.floor((now-first)/864e5)),visit_number:Math.min(50,n)})}};visit();
const h=/^#(trip|out)-([a-z]+)?/.exec(location.hash);if(h)tk('opened_shared_trip',{kind:h[1]==='out'?'town':h[2]||'trip'});
document.addEventListener('click',e=>{const t=e.target,c=x=>t.closest?.(x);let b;
if(b=c('[data-p=kind]'))tk('pick_kind',{kind:b.dataset.q});
else if(c('[data-p=mkgo]'))tk('open_made_up');
else if(c('[data-p=new]'))tk('start_plan');
else if(c('[data-cp]'))tk('share',{how:'copy'});
else if(c('[data-sm]'))tk('share',{how:'text'});
else if(c('a[href*="wa.me"]'))tk('share',{how:'whatsapp'});
else if(c('[data-send]'))tk('send_invite');
else if(c('[data-frok]'))tk('add_friend');
else if(c('#dbk'))tk('book_activities');
else if(b=c('[data-p=left]'))tk('still_do_myself',{answer:(b.dataset.q||'').replace(/\W+/g,'_').slice(0,24)});
else if(c('[data-p=realp]'))tk('plan_it_for_real');
else if(b=c('[data-ans]')){const a=b.dataset.ans;tk('would_you_go',{answer:a});set('ans','1');const w=document.getElementById('asked');if(w){w.innerHTML='<b>'+(a==='yes'?"Then make it happen":a==='maybe'?"Maybe is how it starts":"Dreaming counts")+'</b><p class="small soft">Thanks for telling us.</p>'}}
else if(c('#nocount')||c('#cyes')||c('#cno')){if(sig()){lab();return}const yes=c('#cyes')?true:c('#cno')?false:off();document.getElementById('cask')?.remove();if(yes){set('count','1');window['ga-disable-'+window.GA_ID]=false;visit()}else{set('count','0');try{['v0','v1','vn'].forEach(k=>localStorage.removeItem(k))}catch{};window['ga-disable-'+window.GA_ID]=true;try{document.cookie.split(';').map(x=>x.split('=')[0].trim()).filter(k=>/^_ga/.test(k)).forEach(k=>{for(const dm of ['',';domain='+location.hostname,';domain=.'+location.hostname.split('.').slice(-2).join('.')])document.cookie=k+'=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/'+dm})}catch{}}lab()}
},true);
const lab=()=>{const b=document.getElementById('nocount');if(b)b.textContent=sig()?"You're not counted":off()?"Counting is off. Turn on":"Counting is on. Turn off"};
const ask=()=>{lab();if(sig()||get('count')!==null||document.getElementById('cask'))return;const d=document.createElement('div');d.id='cask';d.setAttribute('role','dialog');d.setAttribute('aria-label',US?'Cookie notice':'Count my taps?');d.innerHTML='<style>#cask{position:fixed;left:0;right:0;bottom:0;z-index:95;background:var(--card);color:var(--ink);border-top:2px solid var(--line);padding:14px 18px calc(14px + env(safe-area-inset-bottom));display:grid;gap:10px;box-shadow:0 -8px 24px #0004}#cask b{font:800 20px/1.2 Gabarito,Figtree,sans-serif}#cask span{font-size:15px;color:var(--soft)}#cask a{color:inherit}#cask div{display:grid;grid-template-columns:1fr 1fr;gap:10px}#cask button{min-height:48px;border-radius:99px;font:700 17px Figtree,sans-serif;border:2px solid var(--go);background:var(--go);color:var(--on)}#cask #cno{background:none;color:var(--ink);border-color:var(--line)}</style>'+(US?'<b>We use cookies to count clicks</b><span>It shows us what people use so we can make this better. We never sell your information. <a href="privacy.html">Privacy</a></span><div><button type="button" id="cno">Turn off</button><button type="button" id="cyes">OK</button></div>':'<b>Count my taps?</b><span>It helps us make this better. No names, ever. <a href="privacy.html">Privacy</a></span><div><button type="button" id="cno">No thanks</button><button type="button" id="cyes">Sure</button></div>');document.body.append(d)};
document.addEventListener('DOMContentLoaded',ask);if(document.readyState!=='loading')ask();
return tk})();
const ansd=()=>{try{return localStorage.getItem('ans')==='1'}catch{return false}};
