document.addEventListener('DOMContentLoaded', () => {
  const menu = document.querySelector('.menu');
  const about = document.querySelector('.menuAbout');
  const toggle = about?.querySelector('.menuAbout__toggle');
  const form = about?.querySelector('.menuAbout__form');
  if (!about || !toggle || !form) return;

  const sendBtn = form.querySelector('.menuAbout__send');
  const errorEl = form.querySelector('.menuAbout__error');
  const thanksEl = form.querySelector('.menuAbout__thanks');
  let sending = false;
  let closeTimer = 0;

  function setExpanded(open) {
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
  }

  function finishClose() {
    about.classList.remove('is-closing');
    if (about.classList.contains('is-sent')) {
      form.reset();
      about.classList.remove('is-sent');
      if (thanksEl) thanksEl.setAttribute('aria-hidden', 'true');
    }
    if (errorEl) errorEl.hidden = true;
    if (sendBtn) sendBtn.disabled = false;
    sending = false;
  }

  function closeForm() {
    if (!about.classList.contains('is-open')) return;
    window.clearTimeout(closeTimer);
    about.classList.remove('is-open');
    about.classList.add('is-closing');
    setExpanded(false);
    closeTimer = window.setTimeout(finishClose, 460);
  }

  function openForm() {
    window.clearTimeout(closeTimer);
    about.classList.remove('is-closing');
    about.classList.add('is-open');
    setExpanded(true);
  }

  function toggleForm() {
    if (about.classList.contains('is-open')) closeForm();
    else openForm();
  }

  toggle.addEventListener('click', toggleForm);
  toggle.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    toggleForm();
  });

  if (menu) {
    const watch = new MutationObserver(() => {
      const aboutVisible =
        menu.classList.contains('menu--isExpanded') &&
        menu.classList.contains('menu--isAboutVisible');
      if (!aboutVisible) closeForm();
    });
    watch.observe(menu, { attributes: true, attributeFilter: ['class'] });
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (sending || about.classList.contains('is-sent')) return;
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }
    sending = true;
    if (sendBtn) sendBtn.disabled = true;
    if (errorEl) errorEl.hidden = true;
    try {
      const res = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body: new FormData(form),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) throw new Error('send failed');
      about.classList.add('is-sent');
      if (thanksEl) thanksEl.setAttribute('aria-hidden', 'false');
    } catch (err) {
      if (errorEl) errorEl.hidden = false;
      if (sendBtn) sendBtn.disabled = false;
    } finally {
      sending = false;
    }
  });
});
