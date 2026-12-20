const SHEET_URL='https://docs.google.com/spreadsheets/d/1kU3F0pZtvolJzgVrkAdFqKSRHUVxZDG-prEHgrUPAh8/export?format=csv'
const native=window.Capacitor?.isNativePlatform(),names=['Home','Monthly','Portfolio','Settings'],people=['All','Unni','Dona'],colors=['mint','blue','gold','gray'],assets=['Mutual Funds','Bitcoin','ETF','Fixed Deposits']
let page=0,who=0,month='',monthlyMode='contributions',assetFilter=-1,selectedYear='all',viewingPrevious=false,data,busy=false,pendingRender
function parse(csv){
 const rows=csv.trim().split(/\r?\n/).map(line=>line.split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/).map(x=>x.replaceAll('"','').trim()))
 const find=k=>rows.findIndex(a=>a[0]===k)
 function nums(a){return a.map((x,i)=>{if(!i)return x;if(!/^[₹%,.\d+ -]*$/.test(x))throw Error('Invalid value');const n=Number(x.replace(/[₹,% ]/g,''));if(!Number.isFinite(n))throw Error('Invalid number');return n})}
 if(find('Month')<0||find('Target')<0||find('Total')<0)throw Error('Sheet headers missing')
 const s=nums(['',...rows[find('Target')+1]]),t=nums(rows[find('Total')]),table=rows.slice(find('Month')+1),months=table.filter(a=>/^[A-Za-z]{3}-\d{2,4}$/.test(a[0])).map(nums),opening=table.filter(a=>/^OLD /i.test(a[0])).map(nums)
 if(!months.length||months.some(a=>a.length<14)||s.length<11||!(s[1]>0)||t.length<14||Math.abs(s[2]-t[3])>.02)throw Error('Incomplete sheet')
 return{s,t,months,opening}
}
const money=n=>'₹'+Math.abs(n).toLocaleString('en-IN',{minimumFractionDigits:Number.isInteger(n)?0:2,maximumFractionDigits:2})
const cash=n=>(n<0?'−':'')+money(n)
const row=(k,v)=>'<div class="row"><span>'+k+'</span><b class="'+(v<0?'negative':'')+'">'+(typeof v==='number'?cash(v):v)+'</b></div>'
const group=a=>[a[5],a[6]+a[7]+a[10],a[8],a[9]]
const allocationValue=a=>assetFilter<0?a[11]:group(a)[assetFilter]
const monthlyValue=a=>monthlyMode==='allocations'?allocationValue(a):a[who||3]
const breakdown=a=>group(a).map((v,i)=>'<button class="row asset-row" data-asset="'+i+'" aria-label="'+assets[i]+' monthly allocations"><span><i class="dot" style="--c:var(--'+colors[i]+')"></i>'+assets[i]+'</span><b>'+cash(v)+'</b>'+icons[5]+'</button>').join('')
const buttons=(list,current,key)=>'<div class="tabs">'+list.map((x,i)=>'<button data-'+key+'="'+i+'" aria-pressed="'+(x===current)+'" class="'+(x===current?'on':'')+'">'+x+'</button>').join('')+'</div>'
function ring(parts,label,goal=false){let start=0;return '<div class="ring"><svg viewBox="0 0 220 220" aria-hidden="true"><g fill="none" stroke-width="'+(goal?12:27)+'" transform="rotate(-90 110 110)"><circle cx="110" cy="110" r="92" stroke="var(--line)"/>'+parts.map((p,i)=>{const len=Math.min(100,Math.max(0,p)),offset=start;start+=len;return len?'<circle class="glow" pathLength="100" cx="110" cy="110" r="92" stroke="var(--'+(goal?'mint':colors[i])+')" stroke-linecap="'+(goal?'round':'butt')+'" stroke-dasharray="'+(goal?len:len-Math.min(.5,len/10))+' 100" stroke-dashoffset="-'+offset+'"/>':''}).join('')+'</g></svg><div>'+label+'</div></div>'}
const yearOf=a=>{const y=a[0].split('-')[1];return y.length===2?2000+Number(y):Number(y)}
function renderMonthly(){
 const {months,opening}=data,isAsset=monthlyMode==='allocations',label=isAsset?(assetFilter<0?'All assets':assets[assetFilter]):people[who]
 const years=[...new Set(months.map(yearOf))].sort((a,b)=>a-b),visible=selectedYear==='all'?months:months.filter(a=>yearOf(a)===Number(selectedYear))
 if(!viewingPrevious&&!visible.some(a=>a[0]===month))month=(visible.filter(a=>a[3]||a[11]).pop()||visible[0]||months[0])[0]
 const a=months.find(x=>x[0]===month),previousTotal=opening.reduce((sum,x)=>sum+monthlyValue(x),0),max=Math.max(1,...visible.map(monthlyValue))
 const cells=bar=>visible.map(x=>{const i=months.indexOf(x),on=!viewingPrevious&&month===x[0];return '<button aria-label="'+x[0]+' '+label+' '+cash(monthlyValue(x))+'" aria-pressed="'+on+'" data-month="'+i+'" class="'+(on?'on':'')+'">'+(bar?'<i style="height:'+Math.max(1,monthlyValue(x)/max*100)+'%"></i><small>'+x[0].slice(0,3)+'</small>':x[0].replace('-',' ’')+'<small>'+cash(monthlyValue(x))+'</small>')+'</button>'}).join('')
 const filters=isAsset?'<div class="asset-filters">'+['All assets',...assets].map((x,i)=>'<button data-filter="'+(i-1)+'" class="'+(assetFilter===i-1?'on':'')+'" aria-pressed="'+(assetFilter===i-1)+'">'+x+'</button>').join('')+'</div>':buttons(people,people[who],'who')
 const history='<div class="history-years" aria-label="Investment history">'+(opening.length?'<button data-year="previous" aria-pressed="'+viewingPrevious+'" class="'+(viewingPrevious?'on':'')+'">Previous</button>':'')+'<button data-year="all" class="'+(!viewingPrevious&&selectedYear==='all'?'on':'')+'">All years</button>'+years.map(y=>'<button data-year="'+y+'" class="'+(!viewingPrevious&&String(selectedYear)===String(y)?'on':'')+'">'+y+'</button>').join('')+'</div>'
 const previousTile=opening.length?'<button class="previous-tile '+(viewingPrevious?'on':'')+'" data-previous="true" aria-pressed="'+viewingPrevious+'"><span>Previous investments<small>Before '+months[0][0].replace('-',' ’')+'</small></span><b>'+cash(previousTotal)+'</b>'+icons[5]+'</button>':''
 let detail=''
 if(viewingPrevious){detail='<h2>Previous investments</h2><p class="hint">Opening amounts recorded before the monthly period. Included in the overall totals.</p>'+(isAsset?row(label,previousTotal):(who!==2?row('Unni',opening.reduce((v,x)=>v+x[1],0)):'')+(who!==1?row('Dona',opening.reduce((v,x)=>v+x[2],0)):''))+'<h2 class="section-gap">'+(isAsset?label+' breakdown':label+' contribution breakdown')+'</h2>'+opening.map(x=>row(x[0].replace(/^OLD /i,''),monthlyValue(x))).join('')+row('Previous total',previousTotal)}
 else if(isAsset){detail='<h2>'+month+' · '+label+'</h2>'+(assetFilter<0?breakdown(a):row(assets[assetFilter],allocationValue(a)))+(assetFilter===1?row('DCX',a[6])+row('Binance',a[7])+row('OPF',a[10]):'')+row('Total allocated',a[11])+row('Monthly balance',a[12])+row('Hand balance',a[13])}
 else{detail='<h2>'+month+' contributions</h2>'+(who!==2?row('Unni',a[1]):'')+(who!==1?row('Dona',a[2]):'')+'<h2 class="section-gap">Combined allocation</h2><p class="hint">Tap an asset to see its monthly allocations.</p>'+breakdown(a)+row('Total allocated',a[11])+row('Monthly balance',a[12])+row('Hand balance',a[13])}
 screenBody.innerHTML='<h1>Monthly</h1>'+buttons(['Contributions','Allocations'],isAsset?'Allocations':'Contributions','mode')+'<div class="filter-block">'+filters+'</div>'+history+(isAsset?'<p class="hint">Combined allocations for Unni & Dona</p>':'')+previousTile+(!viewingPrevious?'<section><h2>'+label+' · '+cash(monthlyValue(a))+'</h2><small>'+month+'</small><div class="chart">'+cells(true)+'</div>'+row((selectedYear==='all'?'Monthly period':selectedYear)+' total',visible.reduce((sum,x)=>sum+monthlyValue(x),0))+'</section>':'')+'<div class="grid">'+cells(false)+'</div><section>'+detail+'</section>'
}

function render(){
 clearTimeout(pendingRender)
 if(page===0&&document.querySelector('.journey-viewport')&&performance.now()<journeyRunningUntil){pendingRender=setTimeout(render,journeyRunningUntil-performance.now()+30);return}
 document.querySelector('nav').innerHTML=names.map((x,i)=>'<button data-page="'+i+'" aria-current="'+(page===i?'page':'false')+'" class="'+(page===i?'on':'')+'">'+icons[i]+x+'</button>').join('')
 if(page===3){screenBody.innerHTML='<h1>Settings</h1><section><h2>Mission 1 Cr</h2><p>Unni & Dona · Our journey together</p><p>Read-only updates from Google Sheets every 5 minutes while open.</p><small>Last saved · '+(localStorage.saved?new Date(+localStorage.saved).toLocaleString():'Never')+'</small></section><section><h2>Saved data</h2><p>Saved figures are available offline on this device. The sheet is shared by link.</p><button class="text-button" id="clear">Clear saved figures</button></section>';return}
 if(!data){screenBody.innerHTML='<section><h1>Mission 1 Cr</h1><p>'+(busy?'Loading your investments…':'Connect to load your investments. Saved figures will be available offline.')+'</p><button class="text-button" id="retry">'+(busy?'Connecting…':'Try again')+'</button></section>';return}
 const {s,t,months}=data
 if(!months.some(a=>a[0]===month))month=(months.filter(a=>a[3]||a[11]).pop()||months[0])[0]
 if(page===0){screenBody.innerHTML=journeyMarkup(s)+'<h2>Contributions</h2><div class="people-grid">'+[1,2].map(i=>'<button class="person" data-person="'+i+'"><span class="avatar"><img src="'+(i===1?'unni':'dona')+'-avatar.png?v=5" alt="'+people[i]+'"></span><span>'+people[i]+'</span><b>'+cash(t[i])+'</b><small>'+(s[6+i*2]).toFixed(2)+'% share</small></button>').join('')+'</div><section class="balance-card">'+row('Allocated',s[4])+row('Hand balance',s[5])+'</section>';requestAnimationFrame(()=>startJourney())}
 else if(page===1)renderMonthly()
 else{const values=group(t),pct=values.map(v=>t[11]?100*v/t[11]:0);screenBody.innerHTML='<h1>Asset allocation</h1><section class="hero">'+ring(pct,'<small>Total allocated</small><strong>'+cash(t[11])+'</strong>')+values.map((v,i)=>'<button class="row asset-row" data-asset="'+i+'"><span><i class="dot" style="--c:var(--'+colors[i]+')"></i>'+assets[i]+'</span><b>'+cash(v)+'<small>'+pct[i].toFixed(2)+'%</small></b>'+icons[5]+'</button>').join('')+'</section><p class="hint">Tap an asset for its monthly allocation calendar.</p><section><h2>Bitcoin</h2>'+row('DCX',t[6])+row('Binance',t[7])+row('OPF',t[10])+'</section>'}
}
document.onclick=e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset
 if(b.id==='replay-journey')return startJourney(true)
 if(b===refresh||b.id==='retry')return sync(true)
 if(b.id==='clear'){journeyCleanup();delete localStorage.csv;delete localStorage.saved;data=null;statusLine.textContent='Saved figures cleared'}
 if(d.page!=null||d.person){journeyCleanup();page=d.person?1:+d.page;if(d.person){who=+d.person;monthlyMode='contributions'}scrollTo(0,0)}
 if(d.who!=null)who=+d.who
 if(d.mode!=null)monthlyMode=+d.mode?'allocations':'contributions'
 if(d.filter!=null)assetFilter=+d.filter
 if(d.asset!=null){journeyCleanup();page=1;monthlyMode='allocations';assetFilter=+d.asset;scrollTo(0,0)}
 if(d.month!=null){month=data.months[d.month][0];viewingPrevious=false}
 if(d.year!=null){viewingPrevious=d.year==='previous';if(!viewingPrevious)selectedYear=d.year}
 if(d.previous!=null)viewingPrevious=true
 render()
}
async function sync(replay=false){replay=replay===true;if(busy)return;busy=true;refresh.disabled=true;statusLine.textContent='Updating…';if(!data)render()
 try{let csv
 if(native){const response=await Capacitor.Plugins.CapacitorHttp.get({url:SHEET_URL,responseType:'text',connectTimeout:12000,readTimeout:15000});if(response.status!==200)throw Error('Sheet unavailable');csv=response.data}
 else{const response=await fetch(SHEET_URL,{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(20000)});if(!response.ok)throw Error('Sheet unavailable');csv=await response.text()}
 data=parse(csv);try{localStorage.csv=csv;localStorage.saved=Date.now()}catch{}
 statusLine.textContent='Updated · '+new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})
 }catch{statusLine.textContent=data?'Offline · saved '+new Date(+localStorage.saved).toLocaleDateString():'Could not load sheet'}
 busy=false;refresh.disabled=false;if(replay){journeyCleanup();journeyPlayed=false;page=0;scrollTo(0,0)}render()
}
function reopen(){journeyCleanup();journeyPlayed=false;page=0;scrollTo(0,0);render();setTimeout(sync,data?10000:0)}
refresh.innerHTML=icons[4]
try{data=parse(localStorage.csv)}catch{}
window.addEventListener('online',sync)
document.addEventListener('visibilitychange',()=>{if(!document.hidden)reopen();else journeyCleanup()})
setInterval(()=>{if(!document.hidden)sync()},300000)
if(!native&&navigator.serviceWorker)navigator.serviceWorker.register('./sw.js').catch(()=>{})
render();setTimeout(sync,data?10000:0)
