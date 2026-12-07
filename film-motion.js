/* WebsitePilot — scroll-led chapter direction and reveal system */
(()=> {
 const root=document.documentElement;
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const home=!!document.querySelector('.earth-intro')||!!document.querySelector('.cinema-tour');
 const candidates=home
  ?['.hero','.immersive-showcase','.cinema-tour','#leistungen','#ablauf','#preise','.band','#kontakt','.footer']
  :['.hero','.intro','.notice','.workspace .panel','.workspace .preview-panel','.section','.contact','.footer'];
 const scenes=[...new Set(candidates.flatMap(sel=>[...document.querySelectorAll(sel)]))].filter(el=>!el.closest('iframe'));
 const chapterName=(el,i)=>el.id==='branchen'?'INDUSTRY WORLDS':el.id==='leistungen'?'CRAFT':el.id==='ablauf'?'THE PROCESS':el.id==='preise'?'TRANSPARENCY':el.id==='kontakt'||el.classList.contains('footer')||el.classList.contains('contact')?'THE ENDING':el.classList.contains('band')?'NEXT CHAPTER':el.classList.contains('immersive-showcase')?'STEP INSIDE':el.classList.contains('cinema-tour')?'INDUSTRY WORLDS':el.classList.contains('hero')||el.classList.contains('intro')?'THE OPENING':el.classList.contains('panel')?'THE STUDIO':el.classList.contains('preview-panel')?'LIVE PREVIEW':el.classList.contains('notice')?'THE BRIEF':(['CHAPTER TWO','DETAILS','THE FINAL CUT'][i%3]);
 scenes.forEach((el,i)=>{el.classList.add('wp-film-scene');el.dataset.filmIndex=String(i);el.dataset.filmWord=el.dataset.filmWord||chapterName(el,i);el.dataset.filmTitle=el.dataset.filmTitle||el.dataset.filmWord;el.style.setProperty('--wp-camera-origin',['50% 50%','62% 48%','38% 52%','50% 42%'][i%4]);el.style.setProperty('--wp-camera-scale',matchMedia('(hover:none) and (pointer:coarse)').matches?'1.008':'1.025')});
 const revealSelector=home
  ?'.hero .hero-copy,.hero .visual,.immersive-showcase .wrap,.cinema-tour .cinema-sticky,#leistungen .heading,#leistungen .card,#ablauf .heading,#ablauf .steps article,#preise h2,#preise .test-note,.band .wrap,#kontakt h2,#kontakt .test-note,.footer .wrap'
  :['.hero h1','.hero p','.hero .cta','.intro h1','.intro p','.notice','.workspace .panel h2','.workspace .ai-card','.workspace .preview-panel','.section h2','.contact h2','.footer .wrap'].join(',');
 const reveals=home?[]:[...document.querySelectorAll(revealSelector)];
 reveals.forEach((el,i)=>{el.classList.add('wp-film-reveal');el.style.setProperty('--wp-delay',(i%4)*85+'ms')});
 const grain=document.createElement('div');grain.className='wp-film-grain';grain.setAttribute('aria-hidden','true');
 const frame=document.createElement('div');frame.className='wp-film-frame';frame.setAttribute('aria-hidden','true');
 const progress=home?null:document.createElement('div');if(progress){progress.id='wp-film-progress';progress.innerHTML='<span></span>';progress.setAttribute('aria-hidden','true')}
 const label=home?null:document.createElement('div');if(label){label.id='wp-film-chapter';label.setAttribute('aria-hidden','true')}
 document.body.append(grain,frame,...(home?[]:[progress,label]));
 const bar=progress?.firstElementChild;
 if(reduce){reveals.forEach(el=>el.classList.add('wp-film-visible'));return}
 root.classList.add('wp-motion-ready');
 if('IntersectionObserver'in window){
  const io=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('wp-film-visible');io.unobserve(entry.target)}}),{threshold:.12,rootMargin:'0px 0px -5% 0px'});
  reveals.forEach(el=>io.observe(el));
 }else{
  // Older browser fallback: never leave content hidden when IO is unavailable.
  reveals.forEach(el=>el.classList.add('wp-film-visible'));
 }
 const header=document.querySelector('.header,.top');
 const fine=matchMedia('(hover:hover) and (pointer:fine)').matches;
 const touch=matchMedia('(hover:none) and (pointer:coarse)').matches;
 let active=-1,raf=0;
 const update=()=>{
  raf=0;
  const max=document.documentElement.scrollHeight-innerHeight;
  const p=max>0?Math.max(0,Math.min(1,scrollY/max)):0;
  if(bar)bar.style.width=(p*100)+'%';
  header?.classList.toggle(header.classList.contains('top')?'wp-film-scrolled':'is-scrolled',scrollY>45);
  let nearest=0,distance=Infinity;
  scenes.forEach((el,i)=>{
   const r=el.getBoundingClientRect();
   const local=Math.max(0,Math.min(1,(innerHeight-r.top)/(innerHeight+r.height)));
   if(!touch){const direction=i%2===0?1:-1;el.style.setProperty('--wp-scene-progress',local.toFixed(3));el.style.setProperty('--wp-camera-x',((local-.5)*18*direction).toFixed(1)+'px');el.style.setProperty('--wp-camera-scale',(1.018+local*.022).toFixed(3));el.style.setProperty('--wp-parallax-y',((.5-local)*-16)+'px');el.style.setProperty('--wp-title-parallax-y',((.5-local)*-24)+'px');el.style.setProperty('--wp-title-scale',(1.005+local*.012).toFixed(3))}
   const d=Math.abs(r.top+Math.min(r.height,innerHeight)*.42-innerHeight*.5);
   if(r.bottom>innerHeight*.15&&r.top<innerHeight*.85&&d<distance){distance=d;nearest=i}
  });
  if(nearest!==active&&scenes[nearest]){
   active=nearest;scenes.forEach((scene,i)=>scene.classList.toggle('wp-film-active',i===nearest));const scene=scenes[nearest];
   if(label){label.innerHTML='<b>'+String(nearest+1).padStart(2,'0')+'</b>'+(scene.dataset.filmTitle||'CHAPTER');label.classList.add('is-visible')}
  }
 };
 const request=()=>{if(!raf)raf=requestAnimationFrame(update)};
 addEventListener('scroll',request,{passive:true});addEventListener('resize',request);request();
 if(fine){
  document.querySelectorAll('.card,.panel,.preview-panel,.btn,.primary,.band .btn').forEach(el=>{
   el.classList.add(el.matches('.btn,.primary,.band .btn')?'wp-film-cta':'wp-film-card');
  });
 }
})();
