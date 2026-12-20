// Goal position is linear in money along the horizontal axis.
let journeyPlayed=false,journeyRunningUntil=0,journeyCleanup=()=>{}
function goalPoint(progress){const p=Math.min(1,Math.max(0,progress));return{x:80+260*p,y:236-208*(.22*p+.78*p*p)}}
function journeyMarkup(s){
 const ratio=s[1]>0?s[2]/s[1]:0,p=goalPoint(ratio),width=96,height=width*560/624
 const actorX=p.x-.832*width,actorY=p.y-.95*height,labelX=Math.min(286,Math.max(77,p.x-27)),labelY=Math.max(8,p.y-height-29)
 let curve='M80 236';for(let i=1;i<=100;i++){const q=goalPoint(i/100);curve+=`L${q.x} ${q.y}`}
 return `<h1 class="journey-title">Our journey to ₹1 Crore</h1><section class="journey-card"><div class="journey-heading"><span>Milestone</span><strong>₹1 Crore</strong></div><div class="journey-viewport" aria-label="Investment goal journey"><div class="journey-world"><svg class="goal-graph" viewBox="0 0 360 280" role="img" aria-label="${(ratio*100).toFixed(2)} percent of the investment goal"><defs><linearGradient id="journey-fill" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#44e5ab" stop-opacity=".21"/><stop offset="1" stop-color="#44e5ab" stop-opacity=".015"/></linearGradient></defs><path class="guide" d="M80 28H340M80 236H340"/><path d="${curve}V236H80Z" fill="url(#journey-fill)"/><path d="${curve}" fill="none" stroke="#44e5ab" stroke-width="2.7" stroke-linecap="round"/><circle cx="${p.x}" cy="${p.y}" r="3.5" fill="#44e5ab"/><text x="72" y="258" class="zero-label">₹0</text></svg><div class="journey-actor" style="left:${actorX/3.6}%;top:${actorY/2.8}%;width:${width/3.6}%"><video id="journey-video" muted playsinline preload="auto" poster="journey-poster.png?v=5" aria-label="Unni and Dona walk together, plant a flag and celebrate"><source src="journey.mp4?v=5" type="video/mp4"></video></div><div id="journey-amount" class="milestone-value" style="left:${labelX/3.6}%;top:${labelY/2.8}%">${cash(s[2])}</div></div></div><div class="journey-caption">Together, towards ₹1 Cr <span aria-hidden="true">♥</span></div><button class="replay" id="replay-journey">Replay our journey</button></section><section class="goal-summary"><div class="mini-ring">${ring([ratio*100],'<b>'+(ratio*100).toFixed(2)+'%</b><small>Goal achieved</small>',true)}</div><div><small>Total invested</small><strong class="summary-amount">${cash(s[2])}</strong><small>Remaining</small><strong>${cash(Math.max(0,s[1]-s[2]))}</strong></div></section>`
}
function startJourney(replay=false){
 journeyCleanup()
 const viewport=document.querySelector('.journey-viewport');if(!viewport)return
 const world=viewport.querySelector('.journey-world'),video=viewport.querySelector('video'),label=viewport.querySelector('.milestone-value'),point=goalPoint(data.s[2]/data.s[1])
 let timer,stopped=false,zoom
 function stop(){stopped=true;clearTimeout(timer);if(zoom)zoom.cancel();video.pause();video.ontimeupdate=null;video.onended=null;video.onerror=null;journeyRunningUntil=0}
 journeyCleanup=stop
 function showFinal(){world.style.transform='none';label.classList.add('visible');journeyRunningUntil=0;viewport.classList.remove('playing');if(!video.ended)video.pause()}
 if(journeyPlayed&&!replay||matchMedia('(prefers-reduced-motion: reduce)').matches){showFinal();return}
 journeyPlayed=true;journeyRunningUntil=performance.now()+11000
 const scale=2.35,focus={x:point.x-28,y:point.y-47},close=`translate(${(180-focus.x*scale)/3.6}%,${(140-focus.y*scale)/2.8}%) scale(${scale})`
 world.style.transform=close;label.classList.remove('visible');viewport.classList.add('playing');video.currentTime=0;video.muted=true
 function finish(){if(stopped)return;clearTimeout(timer);label.classList.add('visible');zoom=world.animate([{transform:close},{transform:'translate(0%,0%) scale(1)'}],{duration:1350,easing:'cubic-bezier(.22,.61,.36,1)',fill:'forwards'});zoom.onfinish=()=>{if(stopped)return;zoom.cancel();showFinal()}}
 video.ontimeupdate=()=>{if(video.currentTime>=2.85)label.classList.add('visible')}
 video.onended=finish
 video.onerror=()=>{if(!stopped)showFinal()}
 video.play().catch(()=>{if(!stopped)showFinal()})
 timer=setTimeout(()=>{if(!stopped)finish()},9500)
}
