// Lives in its own file because the site CSP (public/_headers) blocks inline scripts.
(() => {
  const shareButton = document.getElementById('share-card');
  if (!shareButton) return;
  const sharePanel = document.getElementById('share-panel');
  const nativeShare = document.getElementById('share-native');
  const copyButton = document.getElementById('copy-link');
  const qrButton = document.getElementById('show-qr');
  const qr = document.getElementById('share-qr');
  const status = document.getElementById('share-status');
  const manualCopy = document.getElementById('manual-copy');
  const url = manualCopy.querySelector('a').href;

  shareButton.addEventListener('click', () => {
    sharePanel.hidden = !sharePanel.hidden;
    shareButton.setAttribute('aria-expanded', String(!sharePanel.hidden));
    if (!sharePanel.hidden) {
      copyButton.textContent = 'Copy link';
      copyButton.removeAttribute('data-copied');
      manualCopy.hidden = true;
      status.textContent = '';
    }
  });

  qrButton.addEventListener('click', () => {
    qr.hidden = !qr.hidden;
    qrButton.setAttribute('aria-expanded', String(!qr.hidden));
    qrButton.textContent = qr.hidden ? 'Show QR code' : 'Hide QR code';
  });

  copyButton.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(url);
      copyButton.textContent = 'Copied!';
      copyButton.setAttribute('data-copied', '');
      manualCopy.hidden = true;
      status.textContent = '';
    } catch {
      copyButton.textContent = 'Copy link';
      copyButton.removeAttribute('data-copied');
      manualCopy.hidden = false;
      status.textContent = 'Could not copy the link. You can copy the address below or use the QR code.';
    }
  });

  if (typeof navigator.share === 'function') {
    nativeShare.hidden = false;
    nativeShare.addEventListener('click', async () => {
      status.textContent = '';
      try {
        await navigator.share({ title: document.title, url });
      } catch (error) {
        if (error.name !== 'AbortError') {
          status.textContent = 'Could not open sharing. Try copying the link or using the QR code.';
        }
      }
    });
  }

  shareButton.hidden = false;
})();
