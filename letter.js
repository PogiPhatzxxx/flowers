(() => {
  const byId = id => document.getElementById(id);
  const mail = byId('mail');
  const composer = byId('composer');
  const envelope = byId('envelope');
  const delivery = byId('delivery');
  const recipientMode = location.hash.startsWith('#gift=');
  window.addEventListener('hashchange', () => {
    if (recipientMode || location.hash.startsWith('#gift=')) location.reload();
  });
  let gift;
  let opening;
  let showingPreview = false;
  let sending = false;

  async function post(endpoint, body) {
    const result = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(40000)
    });
    if (!result.ok) throw new Error(String(result.status));
    return result.json();
  }

  function draft() {
    return {
      ...window.bouquetView.snapshot(),
      recipient: byId('dear').value.trim(),
      letter: byId('letter').value.trim(),
      sender: byId('signature').value.trim()
    };
  }

  function validLetter() {
    for (const id of ['dear','signature','letter']) {
      const field = byId(id);
      if (!field.value.trim()) {
        field.value = '';
        field.reportValidity();
        return false;
      }
    }
    return true;
  }

  function showEnvelope() {
    clearTimeout(opening);
    mail.setAttribute('aria-labelledby','mailTitle');
    mail.classList.remove('opening');
    byId('sealed').hidden = false;
    byId('paper').hidden = true;
    byId('exitPreview').hidden = recipientMode;
    byId('mailTitle').textContent = 'For ' + gift.recipient;
    byId('mailHint').textContent = 'Tap the heart to open';
    byId('greeting').textContent = 'Dear ' + gift.recipient + ',';
    byId('letterBody').textContent = gift.letter;
    byId('signed').textContent = '— ' + gift.sender;
    envelope.disabled = false;
    if (!mail.open) mail.showModal();
    envelope.focus();
  }

  envelope.onclick = () => {
    if (!gift || envelope.disabled) return;
    envelope.disabled = true;
    mail.classList.add('opening');
    opening = setTimeout(() => {
      byId('sealed').hidden = true;
      byId('paper').hidden = false;
      mail.setAttribute('aria-labelledby','greeting');
      byId('letterBody').scrollTop = 0;
      byId('reveal').focus({preventScroll:true});
      mail.scrollTop = 0;
    }, matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 960);
  };

  function returnToDraft() {
    clearTimeout(opening);
    mail.close();
    window.bouquetView.showCard?.(window.bouquetView.snapshot().recipient);
    showingPreview = false;
    document.body.classList.remove('giftView');
    byId('reread').hidden = true;
    composer.showModal();
  }

  mail.oncancel = event => {
    event.preventDefault();
    if (!recipientMode) returnToDraft();
    else if (window.bouquetView) mail.close();
  };
  byId('exitPreview').onclick = returnToDraft;
  byId('reveal').onclick = () => {
    mail.close();
    document.body.classList.add('giftView');
    if (!window.bouquetView) startBouquet(gift);
    else {
      window.bouquetView.showCard?.(gift.recipient);
      window.bouquetView.restart();
    }
    document.body.classList.remove('starting');
    byId('reread').hidden = false;
    byId('reread').textContent = recipientMode ? 'Read letter' : 'Back to draft';
  };
  byId('reread').onclick = () => {
    if (showingPreview) returnToDraft();
    else showEnvelope();
  };

  if (recipientMode) {
    document.title = 'A letter for you';
    envelope.disabled = true;
    byId('mailHint').textContent = 'Finding your letter…';
    mail.showModal();
    post('/api/open', {token:location.hash.slice(6)}).then(data => {
      gift = data;
      showEnvelope();
    }).catch(() => {
      byId('mailTitle').textContent = 'We couldn’t open this letter';
      byId('mailHint').textContent = 'Check the full link in your email, then try again.';
      envelope.hidden = true;
    });
    return;
  }

  startBouquet();
  document.body.classList.remove('starting');
  byId('write').onclick = () => {
    const current = window.bouquetView.snapshot();
    byId('dear').value = current.recipient;
    byId('giftChoice').textContent = current.color + ' · ' + current.flower;
    byId('chosenIcon').setAttribute('href','#icon-' + current.flower);
    byId('petalPreview').textContent = current.message;
    if (!sending) delivery.textContent = '';
    composer.showModal();
  };
  byId('closeComposer').onclick = () => composer.close();
  composer.onclose = () => { if (!showingPreview) byId('code').value = ''; };
  byId('tryGift').onclick = () => {
    if (!validLetter()) return;
    gift = draft();
    showingPreview = true;
    composer.close();
    showEnvelope();
  };
  byId('sendForm').onsubmit = async event => {
    event.preventDefault();
    if (sending || !validLetter()) return;
    sending = true;
    byId('deliver').disabled = byId('tryGift').disabled = true;
    delivery.textContent = 'Sending your flowers…';
    try {
      const result = await post('/api/send', {
        to: byId('address').value.trim(), code: byId('code').value, gift: draft()
      });
      if (!result.sent) throw new Error('502');
      delivery.textContent = 'Your flowers were accepted for delivery ♥';
      byId('code').value = '';
    } catch (error) {
      const messages = {
        400: 'Check the email address and letter fields.',
        403: 'Check your private send code.',
        429: 'Too many attempts. Please try again later.',
        503: 'The site owner needs to configure email sending in GoDaddy.'
      };
      delivery.textContent = messages[error.message] || 'We couldn’t confirm delivery. Please check before sending again.';
    } finally {
      sending = false;
      byId('deliver').disabled = byId('tryGift').disabled = false;
    }
  };
})();
