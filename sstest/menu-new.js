document.addEventListener('DOMContentLoaded', () => {
  const root = document.getElementById('shNewMenu');
  const wash = root.querySelector('.shNewMenu__wash');
  const stack = root.querySelector('.shNewMenu__stack');

  if (!root || !wash) return;

  const mobile = window.matchMedia('(max-width: 719px)');
  let closing = false;
  let afterClose = null;

  function reset() {
    root.classList.remove('is-projects', 'is-about', 'is-contact');
  }

  function openMenu() {
    closing = false;
    reset();
    root.classList.remove('is-leaving', 'is-to-project');
    document.body.classList.remove('sh-to-project');
    root.hidden = false;
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        document.body.classList.add('sh-new-menu-open');
        root.classList.add('is-on');
      });
    });
  }

  function closeMenu(done) {
    if (!root.classList.contains('is-on')) {
      if (done) done();
      return;
    }
    afterClose = done || null;
    if (root.classList.contains('is-leaving')) return;
    closing = true;
    root.classList.add('is-leaving');
    window.setTimeout(() => {
      if (!closing) return;
      root.classList.remove('is-on');
      document.body.classList.remove('sh-new-menu-open');
    }, 300);
  }

  wash.addEventListener('transitionend', (e) => {
    if (!closing || e.propertyName !== 'opacity' || e.target !== wash) return;
    closing = false;
    root.hidden = true;
    root.classList.remove('is-leaving');
    document.body.classList.remove('sh-new-menu-open');
    reset();
    const done = afterClose;
    afterClose = null;
    if (done) done();
  });

  function show(which) {
    const projects = root.classList.contains('is-projects');
    const about = root.classList.contains('is-about');
    if (which === 'projects') {
      root.classList.toggle('is-projects', !projects);
      root.classList.remove('is-about', 'is-contact');
      return;
    }
    if (which === 'about') {
      root.classList.toggle('is-about', !about);
      root.classList.remove('is-projects');
      if (about) root.classList.remove('is-contact');
      return;
    }
    if (which === 'contact') {
      if (!root.classList.contains('is-about')) return;
      root.classList.toggle('is-contact');
      return;
    }
    root.classList.remove('is-projects', 'is-about', 'is-contact');
  }

  root.addEventListener('click', (e) => {
    const projectBtn = e.target.closest('[data-project]');
    if (projectBtn) {
      const pid = projectBtn.dataset.project;
      if (closing || !pid) return;
      e.preventDefault();
      closing = true;
      document.body.classList.add('sh-to-project');
      root.classList.add('is-to-project');
      if (window.shOpenProject) window.shOpenProject(pid).catch(() => {});
      window.setTimeout(() => {
        root.classList.remove('is-on', 'is-leaving', 'is-to-project');
        root.hidden = true;
        document.body.classList.remove('sh-new-menu-open', 'sh-to-project');
        reset();
        closing = false;
      }, 500);
      return;
    }
    const open = e.target.closest('[data-open]');
    if (open) {
      e.preventDefault();
      show(open.dataset.open);
      return;
    }
    if (e.target.closest('.shNewMenu__x')) {
      e.preventDefault();
      closeMenu();
    }
  });

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.menu__button')) return;
    if (!mobile.matches) return;
    e.preventDefault();
    e.stopPropagation();
    if (root.classList.contains('is-on')) closeMenu();
    else openMenu();
  }, true);

  mobile.addEventListener('change', () => {
    if (mobile.matches) return;
    closing = false;
    root.classList.remove('is-on');
    root.hidden = true;
    document.body.classList.remove('sh-new-menu-open');
    reset();
  });

  const bar = document.getElementById('shViewSwitch');
  const phone = window.matchMedia('(max-width: 719px)');
  if (bar) {
    const icons = Array.from(bar.querySelectorAll('.indexToggle__button'));
    const other = (view) => (view === 'grid-view' ? 'full-view' : 'grid-view');
    let active = bar.dataset.activeView || 'full-view';

    function park(icon) {
      icon.classList.add('is-instant');
      icon.classList.remove('is-shown', 'is-leaving');
      icon.classList.add('is-below');
      icon.setAttribute('aria-hidden', 'true');
      requestAnimationFrame(() => icon.classList.remove('is-instant'));
    }
    function reveal(icon) {
      icon.classList.remove('is-below', 'is-leaving');
      icon.classList.add('is-shown');
      icon.removeAttribute('aria-hidden');
    }

    icons.forEach((icon) => {
      if (icon.dataset.view === other(active)) reveal(icon);
      else park(icon);
    });
    requestAnimationFrame(() => bar.classList.add('sh-view-ready'));

    new MutationObserver(() => {
      const next = bar.dataset.activeView || 'full-view';
      if (next === active) return;
      if (!phone.matches) {
        const hide = icons.find((icon) => icon.dataset.view === other(active));
        const show = icons.find((icon) => icon.dataset.view === other(next));
        active = next;
        if (hide) park(hide);
        if (show) reveal(show);
        return;
      }
      const out = icons.find((icon) => icon.dataset.view === other(active));
      const inn = icons.find((icon) => icon.dataset.view === other(next));
      active = next;
      if (!out || !inn) return;
      out.classList.remove('is-shown');
      out.classList.add('is-leaving');
      out.setAttribute('aria-hidden', 'true');
      reveal(inn);
      out.addEventListener('transitionend', function done(e) {
        if (e.propertyName !== 'opacity') return;
        out.removeEventListener('transitionend', done);
        if (!out.classList.contains('is-leaving')) return;
        park(out);
      });
    }).observe(bar, { attributes: true, attributeFilter: ['data-active-view'] });
  }
});
