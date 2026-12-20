(() => {
  const input = document.getElementById('query');
  const items = Array.from(document.querySelectorAll('#results article'));
  const status = document.getElementById('search-result-status');
  const empty = document.getElementById('search-empty');
  const normalize = value => String(value || '').normalize('NFKC').toLowerCase().replace(/\s+/g,' ').trim();
  const entries = items.map(node => {
    const href = node.querySelector('h3 a').getAttribute('href');
    const id = node.querySelector('h3 a').dataset.articleId;
    return {node,id,text:normalize(node.textContent)};
  });
  let catalog = {};
  function filter() {
    const terms = normalize(input.value).split(' ').filter(Boolean);
    let found = 0;
    for(const {node,id,text} of entries) {
      const meta = catalog[id] || {};
      const haystack = text + ' ' + normalize([meta.title, ...(meta.authors || []), meta.date, ...(meta.abstract || [])].join(' '));
      const visible = terms.every(t => haystack.includes(t));
      node.hidden = !visible;
      if(visible) found++;
    }
    status.textContent = found + (found === 1 ? ' article' : ' articles') + (terms.length ? ' found' : ' in the archive');
    empty.hidden = found > 0;
  }
  input.value = new URLSearchParams(location.search).get('q') || '';
  input.addEventListener('input',filter);
  input.form.addEventListener('submit',event=>{
    event.preventDefault();
    const url = new URL(location.href);
    if(input.value.trim()) url.searchParams.set('q',input.value.trim());
    else url.searchParams.delete('q');
    history.replaceState(null,'',url);
    filter();
  });
  filter();
  fetch('../assets/article-catalog.json').then(r=>{if(!r.ok)throw Error();return r.json();}).then(data=>{catalog=data;filter();}).catch(()=>{});
})();
