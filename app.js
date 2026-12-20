const url='https://docs.google.com/spreadsheets/d/1kU3F0pZtvolJzgVrkAdFqKSRHUVxZDG-prEHgrUPAh8/export?format=csv'
const native=window.Capacitor?.isNativePlatform(),names=['Home','Monthly','Portfolio','Settings'],people=['All','Unni','Dona'],colors=['mint','blue','gold','gray'],assets=['Mutual Funds','Bitcoin','ETF','Fixed Deposits']
let page=0,who=0,month='',theme=localStorage.theme||'Auto',data,busy=false
function parse(csv){
 const rows=csv.trim().split(/\r?\n/).map(line=>line.split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/).map(x=>x.replaceAll('"','').trim()))
 const find=k=>rows.findIndex(a=>a[0]===k)
 function nums(a){return a.map((x,i)=>{if(!i)return x
 if(!/^[₹%,.\d+ -]*$/.test(x))throw Error()
 let n=Number(x.replace(/[₹,% ]/g,''))
 if(!Number.isFinite(n))throw Error()
 return n})}
 let s=nums(['',...rows[find('Target')+1]]),t=nums(rows[find('Total')]),months=rows.slice(find('Month')+1).filter(a=>/^[A-Za-z]{3}-\d{2,4}$/.test(a[0])).map(nums)
 if(find('Month')<0||!months.length||months.some(a=>a.length<14)||s.length<11||!(s[1]>0)||t.length<14||Math.abs(s[2]-t[3])>.02)throw Error()
 return {s,t,months}
}
const money=n=>'₹'+Math.abs(n).toLocaleString('en-IN',{minimumFractionDigits:Number.isInteger(n)?0:2,maximumFractionDigits:2})
const cash=n=>(n<0?'−':'')+money(n)
const row=(k,v)=>'<div class=row><span>'+k+'</span><b class="'+(v<0?'negative':'')+'">'+(typeof v==='number'?cash(v):v)+'</b></div>'
const group=a=>[a[5],a[6]+a[7]+a[10],a[8],a[9]]
const breakdown=a=>group(a).map((v,i)=>row('<i class=dot style="--c:var(--'+colors[i]+')"></i>'+assets[i],v)).join('')
const buttons=(list,current,key)=>'<div class=tabs>'+list.map((x,i)=>'<button data-'+key+'="'+i+'" class="'+(x===current?'on':'')+'">'+x+'</button>').join('')+'</div>'
function ring(parts,label,goal=false){
 let start=0
 return '<div class=ring><svg viewBox="0 0 220 220"><defs><linearGradient id=g x2="1" y2="1"><stop stop-color="var(--blue)"/><stop offset="1" stop-color="var(--mint)"/></linearGradient></defs><g fill="none" stroke-width="'+(goal?12:27)+'" transform="rotate(-90 110 110)"><circle cx="110" cy="110" r="92" stroke="var(--line)"/>'+parts.map((p,i)=>{
 let len=Math.min(100,Math.max(0,p)),offset=start;start+=len
 return len?'<circle class=glow pathLength="100" cx="110" cy="110" r="92" stroke="'+(goal?'url(#g)':'var(--'+colors[i]+')')+'" stroke-linecap="'+(goal?'round':'butt')+'" stroke-dasharray="'+(goal?len:len-Math.min(.5,len/10))+' 100" stroke-dashoffset="-'+offset+'"/>':''
 }).join('')+'</g></svg><div>'+label+'</div></div>'
}
function render(){
 if(page===0&&performance.now()<journeyRunningUntil){setTimeout(render,journeyRunningUntil-performance.now()+10);return}
 document.documentElement.classList.toggle('light',theme==='Light'||theme==='Auto'&&matchMedia('(prefers-color-scheme:light)').matches)
 document.querySelector('nav').innerHTML=names.map((x,i)=>'<button data-page="'+i+'" class="'+(page===i?'on':'')+'">'+icons[i]+x+'</button>').join('')
 if(page===3){screenBody.innerHTML='<h1>Settings</h1><h2>Appearance</h2>'+buttons(['Auto','Dark','Light'],theme,'theme')+'<section><h2>Google Sheets</h2><p>Read only · Updates every 5 minutes while open. Anyone with the sheet link can see these figures.</p><p>Last saved · '+(localStorage.saved?new Date(+localStorage.saved).toLocaleString():'Never')+'</p><button id=clear>Clear saved figures</button></section>';return}
 if(!data){screenBody.innerHTML='<section>'+(busy?'Loading investments…':'No saved figures. Connect and tap refresh.')+'</section>';return}
 const {s,t,months}=data
 if(!months.some(a=>a[0]===month))month=(months.filter(a=>a[3]||a[11]).pop()||months[0])[0]
 if(!page){
 screenBody.innerHTML=journeyMarkup(s)+'<h2>Contributions</h2>'+[1,2].map(i=>{
 let pct=s[6+i*2]
 return '<button class=person style="--c:var(--'+colors[i-1]+')" data-person="'+i+'"><div class=flex><span class=avatar>'+people[i][0]+'</span><div>'+people[i]+'<b>'+cash(t[i])+'</b></div><span class=push>'+pct+'%</span>'+icons[5]+'</div><div class=track><div style="width:'+Math.max(0,Math.min(100,pct))+'%"></div></div></button>'
 }).join('')+'<section>'+row('Allocated',s[4])+row('Hand balance',s[5])+'</section>'
  requestAnimationFrame(()=>startJourney())
 }else if(page===1){
 const a=months.find(x=>x[0]===month),col=who||3,max=Math.max(1,...months.map(x=>x[col]))
 const cells=bar=>months.map((x,i)=>'<button aria-label="'+x[0]+' '+cash(x[col])+'" data-month="'+i+'" class="'+(month===x[0]?'on':'')+'">'+(bar?'<i style="height:'+Math.max(2,x[col]/max*100)+'%"></i><small>'+x[0].slice(0,1)+'</small>':x[0].replace('-',' ’')+'<small>'+cash(x[col])+'</small>')+'</button>').join('')
 screenBody.innerHTML='<h1>Monthly</h1>'+buttons(people,people[who],'who')+'<section><h2>'+month+' · '+cash(a[col])+'</h2><div class=chart>'+cells(true)+'</div></section><div class=grid>'+cells(false)+'</div><section><h2>'+month+' contributions</h2>'+(who!==2?row('Unni',a[1]):'')+(who!==1?row('Dona',a[2]):'')+'<h2 style="margin-top:20px">Combined allocation</h2>'+breakdown(a)+row('Total allocated',a[11])+row('Monthly balance',a[12])+row('Hand balance',a[13])+'</section>'
 }else{
 const values=group(t),pct=values.map(v=>t[11]?100*v/t[11]:0)
 screenBody.innerHTML='<h1>Asset allocation</h1><section class=hero>'+ring(pct,'<small>Total allocated</small><strong>'+cash(t[11])+'</strong>')+values.map((v,i)=>row('<i class=dot style="--c:var(--'+colors[i]+')"></i>'+assets[i],cash(v)+'<small>'+pct[i].toFixed(2)+'%</small>')).join('')+'</section><section><h2>Bitcoin</h2>'+row('DCX',t[6])+row('Binance',t[7])+row('OPF',t[10])+'</section>'
 }
}
document.onclick=e=>{
 const b=e.target.closest('button');if(!b)return
 const d=b.dataset
 if(b.id==='replay-journey')return startJourney(true)
 if(b===refresh)return sync()
 if(b.id==='clear'){delete localStorage.csv;delete localStorage.saved;data=null;statusLine.textContent='Cache cleared'}
 if(d.page!=null||d.person){page=d.person?1:+d.page;who=+d.person||0;scrollTo(0,0)}
 if(d.who!=null)who=+d.who
 if(d.month!=null)month=data.months[d.month][0]
 if(d.theme!=null)localStorage.theme=theme=['Auto','Dark','Light'][d.theme]
 render()
}
async function sync(){
 if(busy)return
 busy=true;statusLine.textContent='Updating…';if(!data)render()
 try{
 let csv=native?(await Capacitor.Plugins.CapacitorHttp.get({url,responseType:'text',connectTimeout:12000,readTimeout:15000})).data:await (await fetch(url,{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(20000)})).text()
 data=parse(csv);localStorage.csv=csv;localStorage.saved=Date.now()
 statusLine.textContent='Updated · '+new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})
 }catch{statusLine.textContent=data?'Saved · '+new Date(+localStorage.saved).toLocaleDateString():'Update failed'}
 busy=false;render()
}
refresh.innerHTML=icons[4]
try{data=parse(localStorage.csv)}catch{}
matchMedia('(prefers-color-scheme:light)').onchange=render
window.ononline=sync
document.onvisibilitychange=()=>{if(!document.hidden){page=0;scrollTo(0,0);journeyPlayed=false;journeyRunningUntil=0;render();setTimeout(sync,4400)}}
setInterval(()=>{if(!document.hidden)sync()},300000)
if(!native&&navigator.serviceWorker)navigator.serviceWorker.register('./sw.js')
render();setTimeout(sync,data?4400:0)
