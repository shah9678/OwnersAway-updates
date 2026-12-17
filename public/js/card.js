// Lives in its own file because the site CSP (public/_headers) blocks inline scripts.
(() => {
  const shareButton = document.getElementById('share-card');
  if (!shareButton) return;
  const sharePanel = document.getElementById('share-panel');
  const copyButton = document.getElementById('copy-link');
  const qrButton = document.getElementById('show-qr');
  const qr = document.getElementById('share-qr');
  const status = document.getElementById('share-status');
  const manualCopy = document.getElementById('manual-copy');
  const address = document.getElementById('card-link');
  const url = address.value;

  shareButton.addEventListener('click', async () => {
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: document.title, url });
      } catch (error) {
        if (error && error.name === 'AbortError') return;
        sharePanel.hidden = false;
        shareButton.setAttribute('aria-expanded', 'true');
        copyButton.textContent = 'Copy link';
        copyButton.removeAttribute('data-copied');
        manualCopy.hidden = true;
        status.textContent = 'Could not open sharing. Try copying the link or using the QR code.';
      }
      return;
    }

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
      address.focus();
      address.select();
    }
  });

  shareButton.hidden = false;
})();
