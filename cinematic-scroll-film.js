/* Scroll progress drives the opening sequence; no autoplay or forced scroll. */
(()=> {
 const intro=document.querySelector('#earth-intro');
 if(!intro)return;
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const earth=intro.querySelector('.earth-stage');
 const copy=intro.querySelector('.earth-copy');
 const clouds=intro.querySelector('.cinematic-cloud-pass');
 const progressBar=intro.querySelector('.cinematic-progress i');
 const skip=intro.querySelector('.cinematic-skip');
 const shots={
  exterior:intro.querySelector('.cinematic-exterior'),
  cloud:intro.querySelector('.cinematic-cloud-image'),
  city:intro.querySelector('.cinematic-city'),
  interior:intro.querySelector('.cinematic-interior')
 };
 const final=intro.querySelector('.cinematic-final');
 const clamp=v=>Math.max(0,Math.min(1,v));
 const smooth=(a,b,p)=>{const x=clamp((p-a)/(b-a));return x*x*(3-2*x)};
 const set=(el,opacity,scale,x=0,y=0)=>{if(!el)return;el.style.opacity=String(opacity);el.style.transform='translate3d('+x+'%, '+y+'%, 0) scale('+scale+')'};
 const setEarth=(el,opacity,scale,x=0,y=0)=>{
  if(!el)return;
  const mobile=matchMedia('(max-width:760px)').matches;
  const tx=mobile?'calc(-50% + '+x+'%)':x+'%';
  el.style.opacity=String(opacity);
  el.style.transform='translate3d('+tx+', calc(-50% + '+y+'px), 0) scale('+scale+')';
 };
 const images=[...intro.querySelectorAll('.cinematic-shot img')];
 images.forEach(img=>{
  const loaded=()=>img.closest('.cinematic-shot')?.classList.add('is-loaded');
  img.addEventListener('load',loaded,{once:true});
  img.addEventListener('error',()=>img.closest('.cinematic-shot')?.classList.add('image-failed'),{once:true});
  if(img.complete&&img.naturalWidth)loaded();
 });
 if(skip)skip.addEventListener('click',()=>{
  const next=document.querySelector('.wp-journey');
  next?.scrollIntoView({behavior:reduce?'auto':'smooth',block:'start'});
 });
 if(reduce){
  if(copy)copy.style.transform=matchMedia('(max-width:760px)').matches?'none':'translate3d(0,-50%,0)';
  Object.values(shots).forEach(el=>{if(el)el.style.display='none'});
  if(clouds)clouds.style.display='none';
  if(final)final.style.display='none';
  return;
 }
 let raf=0;
 const update=()=>{
  raf=0;
  const rect=intro.getBoundingClientRect();
  const travel=Math.max(1,intro.offsetHeight-innerHeight);
  const p=clamp(-rect.top/travel);
  const earthFade=1-smooth(.22,.48,p);
  setEarth(earth,.88+5.6*smooth(.06,.49,p),earthFade,-7*smooth(.28,.5,p),0);
  if(copy){
   const fade=1-smooth(.08,.26,p),shift=18*smooth(.08,.26,p),scale=1-.08*smooth(.08,.26,p);
   copy.style.opacity=String(fade);
   copy.style.transform=matchMedia('(max-width:760px)').matches
    ?'translate3d(0,'+(-shift)+'px,0) scale('+scale+')'
    :'translate3d(0,calc(-50% - '+shift+'px),0) scale('+scale+')';
  }
  const cloud=smooth(.25,.43,p)*(1-smooth(.48,.62,p));
  set(shots.exterior,smooth(.34,.48,p)*(1-smooth(.57,.69,p)),1.18-.12*smooth(.38,.7,p),0,0);
  set(shots.cloud,cloud,1.08+.22*smooth(.38,.58,p),-3*smooth(.4,.6,p),0);
  set(shots.city,smooth(.49,.62,p)*(1-smooth(.69,.78,p)),1.2-.13*smooth(.55,.78,p),0,0);
  set(shots.interior,smooth(.66,.8,p),1.22-.16*smooth(.72,.99,p),0,0);
  if(clouds){clouds.style.opacity=String(cloud*.75);clouds.style.transform='scale('+(1+cloud*.8)+') translate3d('+(p*5)+'%,0,0)'}
  if(final){final.style.opacity=String(smooth(.84,.94,p));final.style.transform='translate3d(0,'+(22-22*smooth(.84,.94,p))+'px,0)'}
  if(progressBar)progressBar.style.transform='scaleX('+p.toFixed(4)+')';
  intro.style.setProperty('--film-progress',p.toFixed(3));
 };
 const onScroll=()=>{if(!raf)raf=requestAnimationFrame(update)};
 addEventListener('scroll',onScroll,{passive:true});
 addEventListener('resize',onScroll,{passive:true});
 update();
})();
