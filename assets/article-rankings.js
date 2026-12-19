(() => {
  const tabs = [...document.querySelectorAll('.article-tabs [role=tab]')];
  let loaded = false;
  const make = (tag, text, cls) => { const n = document.createElement(tag); if(text) n.textContent=text; if(cls)n.className=cls; return n; };
  const link = (label, href) => {const a=make('a',label);a.href=href;return a;};
  async function loadViews() {
    if(loaded)return; loaded=true;
    const list=document.getElementById('viewed-list');
    try {
      const res=await fetch('assets/abstract-views.json',{cache:'no-cache'});
      if(!res.ok)throw Error();
      const data=await res.json();
      const ids=Object.entries(data.counts||{}).filter(([id,count])=>/^\d+$/.test(id)&&Number.isSafeInteger(count)&&count>0).sort((a,b)=>b[1]-a[1]);
      if(!ids.length)return;
      const cat=await fetch('assets/article-catalog.json');if(!cat.ok)throw Error();
      const catalog=await cat.json();
      list.replaceChildren();
      if(data.updated)list.append(make('p','Updated '+data.updated,'ranking-caption'));
      for(const [id,count] of ids.filter(([id])=>catalog[id]).slice(0,10)){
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
  tabs.forEach((tab,i)=>{
    tab.addEventListener('click',()=>select(tab));
    tab.addEventListener('keydown',e=>{let n;if(e.key==='ArrowRight')n=(i+1)%tabs.length;else if(e.key==='ArrowLeft')n=(i+tabs.length-1)%tabs.length;else if(e.key==='Home')n=0;else if(e.key==='End')n=tabs.length-1;else return;e.preventDefault();select(tabs[n],true);});
  });
})();
