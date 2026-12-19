(() => {
  const tabs = [...document.querySelectorAll('.article-tabs [role=tab]')];
  let loaded = false;
  const make = (tag, text, cls) => { const n = document.createElement(tag); if(text) n.textContent=text; if(cls)n.className=cls; return n; };
  const link = (label, href) => {const a=make('a',label);a.href=href;return a;};
  const viewsEndpoint = 'https://script.google.com/macros/s/AKfycbw2Hu7HuDaTa2vmi8H7oSl1CoGTxrYHc7EX8hiISpGVV9eToBMrKrf2DTl97k95gJgMVA/exec';
  function validSnapshot(data, baseline) {
    return data && /^\d{4}-\d{2}-\d{2}$/.test(data.updated) &&
      data.updated >= baseline.updated && data.counts &&
      Object.entries(baseline.counts).every(([id,count]) => Number.isSafeInteger(data.counts[id]) && data.counts[id] >= count);
  }
  async function latestViews(baseline) {
    try {
      const response = await fetch(viewsEndpoint, {credentials:'omit', signal:AbortSignal.timeout(6500)});
      if(response.ok) {
        const data=await response.json();
        if(validSnapshot(data,baseline)) return data;
      }
    } catch(e) { /* A fixed-callback fallback supports cross-origin redirects. */ }
    return await new Promise(resolve => {
      const script=document.createElement('script');
      let timer;
      function finish(data) {
        clearTimeout(timer);
        script.remove();
        delete window.MJMBRReceiveViews;
        resolve(validSnapshot(data,baseline) ? data : baseline);
      }
      window.MJMBRReceiveViews=finish;
      script.src=viewsEndpoint+'?format=jsonp';
      script.async=true;
      script.onerror=()=>finish(null);
      timer=setTimeout(()=>finish(null),6500);
      document.head.append(script);
    });
  }
  async function loadViews() {
    if(loaded)return; loaded=true;
    const list=document.getElementById('viewed-list');
    try {
      const res=await fetch('assets/abstract-views.json',{cache:'no-cache'});
      if(!res.ok)throw Error();
      const baseline=await res.json();
      const data=await latestViews(baseline);
      const ids=Object.entries(data.counts||{}).filter(([id,count])=>/^\d+$/.test(id)&&Number.isSafeInteger(count)&&count>0).sort((a,b)=>b[1]-a[1]);
      if(!ids.length)return;
      const cat=await fetch('assets/article-catalog.json');if(!cat.ok)throw Error();
      const catalog=await cat.json();
      list.replaceChildren();
      if(data.updated)list.append(make('p','Updated '+data.updated,'ranking-caption'));
      for(const [id,count] of ids.filter(([id])=>catalog[id]).slice(0,6)){
        const r=catalog[id], path='article/view/'+id+'/', item=make('article','','article-list-item');
        const h=make('h3');h.append(link(r.title,path));item.append(h,make('div',r.authors.join('; ')+' · '+r.date+' · '+count.toLocaleString('en')+' views','article-byline'));
        const details=make('details');details.append(make('summary','Abstract'));for(const p of r.abstract)details.append(make('p',p));
        const actions=make('div','','article-actions');actions.append(link('Request PDF',path+'#pdf-access'),link('References',path+'#references'));item.append(details,actions);list.append(item);
      }
      if(!list.querySelector('article'))list.append(make('p','Abstract-page view statistics are not available yet.'));
    }catch(e){list.replaceChildren(make('p','Abstract-page view statistics are temporarily unavailable.'));loaded=false;}
  }
  function select(tab,focus=false){
    for(const t of tabs){const active=t===tab;t.setAttribute('aria-selected',active);t.tabIndex=active?0:-1;document.getElementById(t.getAttribute('aria-controls')).hidden=!active;}
    if(focus)tab.focus();if(tab.id==='articles-tab-viewed')loadViews();
  }
  function showRecent(){if(location.hash==='#articles' && tabs.length)select(tabs.find(t=>t.id==='articles-tab-recent'));}
  window.addEventListener('hashchange',showRecent);
  document.querySelectorAll('a[href="#articles"]').forEach(a=>a.addEventListener('click',()=>{const recent=tabs.find(t=>t.id==='articles-tab-recent');if(recent)select(recent);}));
  showRecent();
  tabs.forEach((tab,i)=>{
    tab.addEventListener('click',()=>select(tab));
    tab.addEventListener('keydown',e=>{let n;if(e.key==='ArrowRight')n=(i+1)%tabs.length;else if(e.key==='ArrowLeft')n=(i+tabs.length-1)%tabs.length;else if(e.key==='Home')n=0;else if(e.key==='End')n=tabs.length-1;else return;e.preventDefault();select(tabs[n],true);});
  });
})();
