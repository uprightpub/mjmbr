// MJMBR Google Analytics 4. No tracking on local or unrelated hosts.
(() => {
  const host = location.hostname;
  if (!(host === 'mjmbr.my' || host === 'www.mjmbr.my' ||
      (host === 'uprightpub.github.io' && location.pathname.startsWith('/mjmbr/')))) return;
  window.dataLayer = window.dataLayer || [];
  function gtag(){window.dataLayer.push(arguments);}
  window.gtag = gtag;
  gtag('js', new Date());
  gtag('config', 'G-X3SQSE2G10', {
    page_location: location.origin + location.pathname
  });
  const script = document.createElement('script');
  script.async = true;
  script.src = 'https://www.googletagmanager.com/gtag/js?id=G-X3SQSE2G10';
  document.head.append(script);
})();
