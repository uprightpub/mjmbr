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
  if (!link.parentElement.querySelector('.paypal-payment-mark')) link.after(mjmbrPaymentMark());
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

// Shared payment information. The article mark only appears after the existing paid-PDF allowlist check.

  // A payment acceptance mark, not a security certification or endorsement.
  function mjmbrPaymentMark(footer = false) {
    const mark = document.createElement('div');
    mark.className = 'paypal-payment-mark';
    mark.style.cssText = 'display:flex;align-items:center;flex-wrap:wrap;gap:8px;margin-top:10px;font-size:.82rem;line-height:1.4;';
    const image = document.createElement('img');
    image.src = 'https://www.paypalobjects.com/webstatic/i/logo/rebrand/ppcom.svg';
    image.alt = '';
    image.width = 82;
    image.height = 22;
    image.referrerPolicy = 'no-referrer';
    image.style.cssText = 'display:block;width:82px;height:auto;max-width:100%;object-fit:contain;background:#fff;padding:3px 5px;border-radius:3px;box-sizing:content-box;';
    const label = document.createElement('span');
    label.textContent = footer ? 'Secure payments via PayPal' : 'Secure checkout via PayPal';
    mark.append(image, label);
    return mark;
  }

(() => {
  function addFooterPaymentMark() {
    const footer = document.querySelector('footer .footer-identity');
    if (footer && !footer.querySelector('.paypal-payment-mark')) footer.append(mjmbrPaymentMark(true));
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',addFooterPaymentMark,{once:true});
  else addFooterPaymentMark();
})();
