/* Anonymous, allowlisted interaction counts. No form values or user identifiers. */
(function(){
  "use strict";
  const valid=/^(?:view|click|sandbox|vetdx|experience)-[a-z0-9-]{1,120}$/;
  const sent=new Set(),pending=new Map();
  let retry=null,attempts=0;
  function flush(){
    const gc=window.goatcounter;
    if(!gc||typeof gc.count!=="function")return false;
    for(const [name,title] of pending){
      pending.delete(name);
      try{gc.count({path:name,title:title,event:true,referrer:""});}catch(e){/* Analytics must not interrupt navigation. */}
    }
    return true;
  }
  function track(name,title){
    if(!valid.test(name)||sent.has(name))return;
    sent.add(name);pending.set(name,title);
    if(flush())return;
    if(retry===null){
      attempts=0;
      retry=window.setInterval(function(){
        if(flush()||++attempts>=40){window.clearInterval(retry);retry=null;pending.clear();}
      },250);
    }
  }
  window.portfolioTrack=track;
  function init(){
    document.addEventListener("click",function(e){
      const el=e.target.closest&&e.target.closest("[data-portfolio-click]");
      if(el&&!el.disabled)track(el.dataset.portfolioClick,el.dataset.portfolioTitle);
    },true);
    const sections=Array.from(document.querySelectorAll("[data-portfolio-view]"));
    const dwell=new Map();
    function measure(){
      if(document.visibilityState!=="visible"){dwell.clear();return;}
      const now=performance.now(),h=window.innerHeight,w=window.innerWidth;
      for(const el of sections){
        const key=el.dataset.portfolioView;
        if(sent.has(key))continue;
        const r=el.getBoundingClientRect();
        const visible=Math.max(0,Math.min(h,r.bottom)-Math.max(0,r.top));
        const horizontal=Math.max(0,Math.min(w,r.right)-Math.max(0,r.left));
        const eligible=r.height>0&&r.width>0&&visible>=Math.min(r.height,h)*0.45&&horizontal>=Math.min(r.width,w)*0.5;
        if(!eligible){dwell.delete(key);continue;}
        if(!dwell.has(key))dwell.set(key,now);
        if(now-dwell.get(key)>=3000){track(key,el.dataset.portfolioTitle);dwell.delete(key);}
      }
    }
    if(sections.length){
      const timer=window.setInterval(function(){measure();if(sections.every(el=>sent.has(el.dataset.portfolioView)))window.clearInterval(timer);},250);
      document.addEventListener("visibilitychange",function(){dwell.clear();});
      measure();
    }
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();