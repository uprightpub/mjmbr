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
