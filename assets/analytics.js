// MJMBR Google Analytics 4. No tracking on local or unrelated hosts.
(() => {
  const host = location.hostname;
  if (!(host === 'mjmbr.my' || host === 'www.mjmbr.my' ||
      (host === 'uprightpub.github.io' && location.pathname.startsWith('/mjmbr/')))) return;
  window.dataLayer = window.dataLayer || [];
  function gtag(){window.dataLayer.push(arguments);}
  window.gtag = gtag;
  gtag('js', new Date());
  const legacyId = document.querySelector('meta[name="mjmbr-legacy-article-id"]')?.content;
  const actualLocation = location.origin + location.pathname;
  const legacyPath = (host === 'uprightpub.github.io' ? '/mjmbr/' : '/') + 'article/view/' + legacyId + '/';
  // Keep the historical abstract-page aggregation key until the external reporting collector migrates.
  gtag('config', 'G-X3SQSE2G10', {
    page_location: legacyId ? location.origin + legacyPath : actualLocation,
    ...(legacyId ? {article_id: legacyId, article_url: actualLocation} : {})
  });
  const script = document.createElement('script');
  script.async = true;
  script.src = 'https://www.googletagmanager.com/gtag/js?id=G-X3SQSE2G10';
  document.head.append(script);
})();

// Commercial PDF checkout is opt-in only, after editorial rights clearance.
document.addEventListener('DOMContentLoaded',async()=>{
 const host=location.hostname;
 if(!(host==='mjmbr.my'||host==='www.mjmbr.my'||(host==='uprightpub.github.io'&&location.pathname.startsWith('/mjmbr/'))))return;
 const id=document.querySelector('meta[name="mjmbr-legacy-article-id"]')?.content;
 if(!/^[1-9]\d*$/.test(id||''))return;
 const base=host==='uprightpub.github.io'?'/mjmbr/':'/';
 try{
  const res=await fetch(base+'assets/paid-pdf-articles.json',{cache:'no-cache'});
  if(!res.ok)return;
  const allowed=await res.json();
  if(!Array.isArray(allowed)||!allowed.some(x=>String(x)===id))return;
  const link=[...document.querySelectorAll('a.button')].find(a=>a.textContent.trim()==='Request PDF'&&a.getAttribute('href')?.startsWith('mailto:editor@mjmbr.my'));
  if(!link)return;
  link.href='https://warta-checkout-live.abcreorg.workers.dev/checkout?sku=article-'+encodeURIComponent(id);
  link.textContent='Download PDF (MYR 15.00)';
  const note=link.parentElement.querySelector('.footnote')||link.nextElementSibling;
  if(note?.classList.contains('footnote'))note.textContent='Continue to secure checkout to verify payment. The PDF is delivered after successful payment in the same browser.';
 }catch{/* Retain the existing editorial request link on failure. */}
});


// Shared publishing administration link; preserve the existing footer markup and styles.
(() => {
  const addAdminLink = () => {
    const footer = document.querySelector('footer');
    if (!footer || footer.querySelector('a[href="https://admin.wartasaya.com/"]')) return;
    const column = [...footer.querySelectorAll(".journal-footer-grid > section")].find(el => el.querySelector('h3')?.textContent.trim() === "Explore MJMBR");
    if (!column) return;
    const link = document.createElement('a');
    link.href = 'https://admin.wartasaya.com/';
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = 'Admin Login';
    column.append(document.createElement('br'), link);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', addAdminLink, {once:true});
  else addAdminLink();
})();
