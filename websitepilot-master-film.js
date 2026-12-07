/* WebsitePilot Master Film Director — scroll is the timeline, never autoplay */
(()=> {
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const targets=[...document.querySelectorAll('#earth-intro,main>.hero,main>.immersive-showcase,main>.cinema-tour,main>#leistungen,main>#ablauf,main>#preise,main>.band,main>#kontakt,.footer')];
 if(!targets.length)return;
 const labels=['ORBIT / OPENING','LUXURY ARCHITECTURE','STEP INSIDE','INDUSTRY FILM','DESIGN / CRAFT','THE PROCESS','PREVIEW ONLY','YOUR NEXT CHAPTER','NO CUSTOMER CONTACT','FINAL FRAME'];
 targets.forEach((el,i)=>{el.classList.add('wp-master-scene');el.dataset.masterChapter=labels[i]||'CHAPTER '+String(i+1).padStart(2,'0')});
 const reveals=[...document.querySelectorAll('.hero>div:first-child,.hero-glass>div,.immersive-copy,.portal,.cinema-tour-head,.cinema-copy,.cinema-industries,.cinema-counter,#leistungen .heading,#leistungen .card,#ablauf .heading,#ablauf .steps article,#preise h2,#preise .test-note,.band .wrap,#kontakt h2,#kontakt .test-note,.footer .wrap')];
 reveals.forEach((el,i)=>{el.classList.add('wp-master-reveal');el.style.transitionDelay=(i%4)*75+'ms'});
 const meter=document.createElement('div');meter.id='wp-master-meter';meter.setAttribute('aria-hidden','true');meter.innerHTML='<i></i>';
 const chapter=document.createElement('div');chapter.id='wp-master-chapter';chapter.setAttribute('aria-live','polite');chapter.setAttribute('aria-atomic','true');chapter.innerHTML='<b>01</b><span>ORBIT / OPENING</span>';
 document.body.append(meter,chapter);
 const bar=meter.firstElementChild,clamp=v=>Math.max(0,Math.min(1,v));
 if(reduce){reveals.forEach(el=>el.classList.add('is-in'));return}
 let raf=0,active=-1;
 const update=()=>{
  raf=0;
  const max=document.documentElement.scrollHeight-innerHeight;
  bar.style.transform='scaleX('+(max>0?clamp(scrollY/max):0)+')';
  const center=innerHeight*.48;
  let best=-1,bestDistance=Infinity;
  targets.forEach((el,i)=>{
   const r=el.getBoundingClientRect();
   if(r.bottom<=0||r.top>=innerHeight)return;
   const distance=Math.abs((r.top+Math.min(r.height,innerHeight)*.5)-center);
   if(distance<bestDistance){bestDistance=distance;best=i}
  });
  if(best!==active&&best>=0){
   if(active>=0)targets[active].classList.remove('wp-film-active');
   active=best;targets[active].classList.add('wp-film-active');
   chapter.querySelector('b').textContent=String(best+1).padStart(2,'0');
   chapter.querySelector('span').textContent=labels[best]||'CHAPTER '+String(best+1).padStart(2,'0');
   chapter.classList.add('is-on');
  }
  if(active>=0){
   const el=targets[active],r=el.getBoundingClientRect();
   const progress=clamp((center-r.top)/Math.max(1,r.height));
   el.style.setProperty('--master-progress',progress.toFixed(3));
  }
 };
 const onScroll=()=>{if(!raf)raf=requestAnimationFrame(update)};
 addEventListener('scroll',onScroll,{passive:true});
 addEventListener('resize',onScroll,{passive:true});
 if('IntersectionObserver'in window){
  const io=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting)e.target.classList.add('is-in')}),{threshold:.12,rootMargin:'0px 0px -5% 0px'});
  reveals.forEach(el=>io.observe(el));
 }else reveals.forEach(el=>el.classList.add('is-in'));
 update();
})();