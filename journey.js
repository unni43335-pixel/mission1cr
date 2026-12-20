// Goal position follows the current invested / target ratio.
let journeyPlayed=false,journeyRunningUntil=0,journeyCleanup=()=>{}
function goalPoint(progress){const p=Math.min(1,Math.max(0,progress));return{x:80+260*p,y:236-208*(.22*p+.78*p*p)}}
function journeyMarkup(s){
 const ratio=s[1]>0?s[2]/s[1]:0,p=goalPoint(ratio),width=96,height=width*560/624
 const actorX=p.x-.832*width,actorY=p.y-.95*height,labelX=Math.min(264,Math.max(96,p.x-27)),labelY=Math.max(10,p.y-height-78)
 let curve='M80 236';for(let i=1;i<=100;i++){const q=goalPoint(i/100);curve+=`L${q.x} ${q.y}`}
 return `<h1 class="journey-title">Our journey to ₹1 Crore</h1><section class="journey-card"><div class="journey-heading"><span>Milestone</span><strong>₹1 Crore</strong></div><div class="journey-viewport" data-stage="intro" aria-label="Investment goal journey"><div class="journey-world"><svg class="goal-graph" viewBox="0 0 360 280" role="img" aria-label="${(ratio*100).toFixed(2)} percent of the investment goal"><defs><linearGradient id="journey-fill" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#44e5ab" stop-opacity=".21"/><stop offset="1" stop-color="#44e5ab" stop-opacity=".015"/></linearGradient></defs><g class="goal-other"><path class="guide" d="M80 28H340M80 236H340"/><circle cx="${p.x}" cy="${p.y}" r="3.5" fill="#44e5ab"/><text x="72" y="258" class="zero-label">₹0</text></g><path class="goal-fill" d="${curve}V236H80Z" fill="url(#journey-fill)"/><path class="goal-curve" pathLength="1" d="${curve}" fill="none" stroke="#44e5ab" stroke-width="2.7" stroke-linecap="round"/></svg><div class="journey-actor" style="left:${actorX/3.6}%;top:${actorY/2.8}%;width:${width/3.6}%"><video id="journey-video" muted playsinline preload="auto" poster="journey-poster.png?v=5" aria-label="Unni and Dona walk together, plant a flag and celebrate"><source src="journey.mp4?v=5" type="video/mp4"></video></div><svg class="plant-impact" viewBox="0 0 36 26" aria-hidden="true" style="left:${(actorX+.78*width)/3.6}%;top:${(actorY+.94*height)/2.8}%"><g fill="none" stroke="#edf4f1" stroke-width="2" stroke-linecap="round"><path d="M10 20L3 14"/><path d="M18 14V5"/><path d="M26 20L33 14"/></g></svg></div><div id="journey-amount" class="milestone-value" style="left:${labelX/3.6}%;top:${labelY/2.8}%"><strong>${cash(s[2])}</strong><span>We’ve completed ${(ratio*100).toFixed(2)}% of our ₹1 Crore journey.</span></div></div><button class="replay" id="replay-journey">Replay our journey</button></section><section class="goal-summary"><div class="mini-ring">${ring([ratio*100],'<b>'+(ratio*100).toFixed(2)+'%</b><small>Goal achieved</small>',true)}</div><div><small>Total invested</small><strong class="summary-amount">${cash(s[2])}</strong><small>Remaining</small><strong>${cash(Math.max(0,s[1]-s[2]))}</strong></div></section>`
}
function startJourney(replay=false){
 journeyCleanup()
 const viewport=document.querySelector('.journey-viewport');if(!viewport)return
 const world=viewport.querySelector('.journey-world'),video=viewport.querySelector('video'),label=viewport.querySelector('.milestone-value'),graph=viewport.querySelector('.goal-graph'),curve=viewport.querySelector('.goal-curve'),fill=viewport.querySelector('.goal-fill'),other=viewport.querySelector('.goal-other'),heading=viewport.closest('section').querySelector('.journey-heading'),point=goalPoint(data.s[2]/data.s[1])
 let frameHandle,timer,stopped=false,revealing=false,impactShown=false,animations=[]
 function stop(){stopped=true;if(frameHandle!==undefined)video.cancelVideoFrameCallback(frameHandle);clearTimeout(timer);for(const a of animations){a.onfinish=null;a.cancel()}video.pause();video.ontimeupdate=null;video.onended=null;video.onerror=null;journeyRunningUntil=0}
 journeyCleanup=stop
 function showFinal(){if(stopped)return;for(const a of animations){a.onfinish=null;a.cancel()}animations=[];world.style.transform='none';graph.style.opacity='';viewport.classList.remove('playing');viewport.classList.add('complete');viewport.dataset.stage='complete';heading.classList.add('visible');label.classList.add('visible');journeyRunningUntil=0;if(!video.ended)video.pause()}
 if(journeyPlayed&&!replay||matchMedia('(prefers-reduced-motion: reduce)').matches){showFinal();return}
 journeyPlayed=true;journeyRunningUntil=performance.now()+14000
 const scale=2.35,focus={x:point.x-28,y:point.y-47},close=`translate(${(180-focus.x*scale)/3.6}%,${(140-focus.y*scale)/2.8}%) scale(${scale})`
 viewport.classList.remove('complete');viewport.classList.add('playing');viewport.dataset.stage='intro';heading.classList.remove('visible');label.classList.remove('visible');world.style.transform=close;graph.style.opacity='0';viewport.querySelector('.plant-impact').classList.remove('impact-active');video.currentTime=0;video.muted=true
 function animate(element,frames,options){const a=element.animate(frames,{fill:'forwards',...options});animations.push(a);return a}
 function reveal(){
  if(stopped||revealing)return;revealing=true;clearTimeout(timer);viewport.dataset.stage='zoom-out';heading.classList.add('visible');graph.style.opacity='1'
  animate(world,[{transform:close},{transform:'translate(0%,0%) scale(1)'}],{duration:2000,easing:'cubic-bezier(.22,.61,.36,1)'})
  animate(curve,[{strokeDashoffset:'1'},{strokeDashoffset:'0'}],{duration:2200,easing:'cubic-bezier(.2,.65,.3,1)'}).onfinish=showFinal
  animate(fill,[{opacity:0},{opacity:1}],{delay:800,duration:1400,easing:'ease-out'})
  animate(other,[{opacity:0},{opacity:1}],{delay:1400,duration:800,easing:'ease-out'})
 }
 // The clip first touches the ground at 2.63s, at (78%,94%) of its frame.
 function syncImpact(time){if(stopped||impactShown||time<2.63)return;impactShown=true;if(time>2.95)return;const hit=viewport.querySelector('.plant-impact');hit.classList.add('impact-active');animate(hit,[{opacity:0,scale:.55},{opacity:1,scale:1,offset:.18},{opacity:0,scale:1.3}],{duration:380,easing:'ease-out'}).onfinish=()=>hit.classList.remove('impact-active')}
 if(video.requestVideoFrameCallback){const onFrame=(_,frame)=>{syncImpact(frame.mediaTime);if(!stopped&&!impactShown)frameHandle=video.requestVideoFrameCallback(onFrame)};frameHandle=video.requestVideoFrameCallback(onFrame)}else video.ontimeupdate=()=>syncImpact(video.currentTime)
 video.onended=reveal
 video.onerror=reveal
 video.play().catch(reveal)
 timer=setTimeout(reveal,10000)
}
