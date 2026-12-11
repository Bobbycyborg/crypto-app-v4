/** Home views (locked names): Full-view = list fade; Grid-view = grid. */
document.addEventListener('DOMContentLoaded', async () => {
  if (window.SH_SANITY_READY) await window.SH_SANITY_READY;
  const menu = document.querySelector('.menu');
  const menuBtn = document.querySelector('.menu__button');
  const menuPanelClose = document.querySelector('.menuPanelClose');
  const menuAboutBack = document.querySelector('.menuAboutBack');
  const menuStageTrack = document.getElementById('shMenuStageTrack');
  const viewSwitch = document.querySelector('.view-switch');
  const fullViewBtn = viewSwitch && viewSwitch.querySelector('[data-view="full-view"]');
  const gridViewBtn = viewSwitch && viewSwitch.querySelector('[data-view="grid-view"]');
  const gridRoot = document.getElementById('homeGridGrid');

  const TIERRA_SLUGS = ['charro-pre-23', 'escaramuza', 'charreada-maptia-2015'];
  const TIERRA_TBC = ['Location — TBC', 'Location — TBC', 'Location — TBC', 'Location — TBC'];

  if (gridRoot && window.shHomeGalleryItems) {
    window.shHomeGalleryItems().forEach((item, i) => {
      const article = document.createElement('article');
      article.className = 'gridViewProject';
      const projectAttr = ` data-project="${item.project || 'dungeness'}"`;
      const title = item.title ? `<h3>${item.title}</h3>` : '<h3></h3>';
      const img =
        (window.shImgTag &&
          window.shImgTag(item.src, 'grid', { eager: i === 0, alt: item.title || '' })) ||
        `<img src="${item.src}" alt="${item.title || ''}" loading="lazy">`;
      article.innerHTML = `<a href="#"${projectAttr}><div class="gridViewProject__asset"><div class="responsive-image">${img}</div></div><div class="gridViewProject__description">${title}<h4></h4></div></a>`;
      gridRoot.appendChild(article);
    });
  }

  document.body.dataset.homeView = 'full-view';
  if (viewSwitch) viewSwitch.dataset.activeView = 'full-view';
  if (menu) menu.classList.remove('js-loading');

  function burgerSlot() {
    const grid = document.body.dataset.homeView === 'grid-view';
    return document.querySelector(
      grid ? '.homepageView--grid-view .homeHeader__burger' : '.homepageView--list-view .homeHeader__burger'
    );
  }

  function parkBurgerInHeader() {
    if (!menuBtn) return;
    if (window.matchMedia('(max-width: 719px)').matches) {
      const bar = document.getElementById('shViewSwitch');
      if (bar && menuBtn.parentElement !== bar) bar.appendChild(menuBtn);
      return;
    }
    const slot = burgerSlot();
    if (slot && menuBtn.parentElement !== slot) slot.appendChild(menuBtn);
  }

  function syncMenuOpen() {
    const open = menu && menu.classList.contains('menu--isExpanded');
    const about = !!(open && menu.classList.contains('menu--isAboutVisible'));
    document.body.classList.toggle('sh-menu-open', !!open);
    document.body.classList.toggle('sh-menu-blur', !!open);
    document.body.classList.toggle('sh-menu-about', about);
    document.body.classList.remove('sh-menu-notes');
    if (menu) {
      menu.classList.toggle('menu--isExpandedList', !!open && !about);
      if (open && !menu.dataset.subMenuLocation && !about) {
        menu.dataset.subMenuLocation = 'projects';
      }
    }
  }

  let aboutReturnTimer = 0;
  let aboutReturnEnd = 0;

  function clearAboutReturnTimers() {
    window.clearTimeout(aboutReturnTimer);
    window.clearTimeout(aboutReturnEnd);
  }

  function closeMenu() {
    if (!menu) return;
    if (!menu.classList.contains('menu--isExpanded') || menu.classList.contains('menu--isClosing')) return;
    clearAboutReturnTimers();
    const track = menu.querySelector('.shMenuStage__track');
    if (track) track.style.setProperty('transition', 'none', 'important');
    menu.classList.remove('menu--about-leave', 'menu--about-return', 'menu--x-settled');

    menu.classList.add('menu--isClosing');
    document.body.classList.remove('sh-menu-blur');
    const px = `${menu.getBoundingClientRect().width}px`;
    menu.style.setProperty('width', px, 'important');
    menu.style.setProperty('max-width', px, 'important');
    void menu.offsetWidth;
    menu.style.setProperty('width', '0px', 'important');
    menu.style.setProperty('max-width', '0px', 'important');

    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      menu.removeEventListener('transitionend', onWidthEnd);
      window.clearTimeout(fallback);
      menu.style.removeProperty('width');
      menu.style.removeProperty('max-width');
      menu.querySelector('.shMenuStage__track')?.style.removeProperty('transition');
      menu.classList.remove('menu--isExpanded', 'menu--isAboutVisible', 'menu--isClosing');
      delete menu.dataset.subMenuLocation;
      syncMenuOpen();
    };

    const onWidthEnd = (e) => {
      if (e.target !== menu || e.propertyName !== 'width') return;
      finish();
    };

    menu.addEventListener('transitionend', onWidthEnd);
    const fallback = window.setTimeout(finish, 560);
  }

  const MENU_TITLES = {
    projects: 'Projects',
    tierra: 'Tierra Adentro',
    archive: 'Archive',
  };

  function setMenuTitle(loc) {
    const el = document.getElementById('shMenuTitleMain');
    if (!el || loc === 'info') return;
    if (MENU_TITLES[loc]) el.textContent = MENU_TITLES[loc];
  }

  function setCol1Active(loc) {
    menu?.querySelectorAll('.subNav__menuItem').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.submenuLocation === loc);
    });
  }

  function showSubNavPanel(loc) {
    if (!menu) return;
    if (loc === 'info') {
      easeMenuBox(() => {
        resetAboutBits();
        menu.dataset.subMenuLocation = 'info';
        menu.classList.add('menu--isAboutVisible');
        setCol1Active('info');
        syncMenuOpen();
      });
      return;
    }
    if (menu.classList.contains('menu--isAboutVisible')) {
      leaveAbout(loc);
      return;
    }
    easeMenuBox(() => {
      menu.classList.remove('menu--isAboutVisible');
      menu.dataset.subMenuLocation = loc;
      setCol1Active(loc);
      setMenuTitle(loc);
      syncMenuOpen();
    });
  }

  function aboutBits() {
    const about = menu.querySelector('.subNav--about');
    if (!about) return [];
    const bits = [...about.querySelectorAll(':scope > p')];
    ['a[href^="mailto:"]', '.menuAbout__toggle', 'a[href*="instagram"]'].forEach((sel) => {
      const el = about.querySelector(sel);
      if (el) bits.push(el);
    });
    if (about.querySelector('.menuAbout.is-open')) {
      about.querySelectorAll('.menuAbout__input, .menuAbout__send').forEach((el) => bits.push(el));
    }
    return bits;
  }

  function resetAboutBits() {
    aboutBits().forEach((el) => {
      el.style.transition = '';
      el.style.transform = '';
      el.style.opacity = '';
    });
  }

  function menuReturnRows(loc) {
    const left = [...menu.querySelectorAll('.subNav--mainMenu .subNav__menuItem')];
    const right = [...menu.querySelectorAll('.subNav__group--' + loc + ' .subNavPages__groupItem')];
    const n = Math.max(left.length, right.length);
    const rows = [];
    for (let i = 0; i < n; i++) {
      const row = [];
      if (left[i]) row.push(left[i]);
      if (right[i]) row.push(right[i]);
      rows.push(row);
    }
    return rows;
  }

  function finishAboutReturn() {
    const track = menu.querySelector('.shMenuStage__track');
    if (track) track.style.setProperty('transition', 'none', 'important');
    menu.style.setProperty('transition', 'none', 'important');
    menu.classList.remove('menu--isAboutVisible', 'menu--about-leave', 'menu--about-return');
    menu.classList.add('menu--x-settled');
    menu.querySelectorAll('.subNav__menuItem, .subNavPages__groupItem, .menuPanelClose, .menuAboutBack').forEach((el) => {
      el.style.removeProperty('transition');
      el.style.removeProperty('transform');
      el.style.removeProperty('opacity');
    });
    resetAboutBits();
    menu.style.removeProperty('width');
    menu.style.removeProperty('height');
    menu.style.removeProperty('overflow');
    menu.style.removeProperty('transition');
    requestAnimationFrame(() => {
      if (track) track.style.removeProperty('transition');
    });
    syncMenuOpen();
  }

  function leaveAbout(loc) {
    if (menu.classList.contains('menu--about-leave')) return;
    window.clearTimeout(boxEaseTimer);
    clearAboutReturnTimers();
    const ease = 'cubic-bezier(0.645, 0.045, 0.355, 1)';
    const main = menu.querySelector('.subNav--mainMenu');
    const fromW = Math.ceil(menu.getBoundingClientRect().width);
    const fromH = Math.ceil(menu.getBoundingClientRect().height);

    menu.style.setProperty('transition', 'none', 'important');
    menu.style.setProperty('width', fromW + 'px', 'important');
    menu.style.setProperty('height', fromH + 'px', 'important');
    menu.style.setProperty('overflow', 'hidden', 'important');
    menu.classList.add('menu--about-leave', 'menu--about-return');
    menu.dataset.subMenuLocation = loc;
    setCol1Active(loc);
    setMenuTitle(loc);
    const targetW = Math.ceil(main.getBoundingClientRect().width);
    const targetH = Math.ceil(main.getBoundingClientRect().height + 12);
    menu.style.setProperty('--sh-menu-w', targetW + 'px');

    const movers = [];
    menuReturnRows(loc).forEach((row, i) => {
      row.forEach((el) => movers.push({ el, delay: i * 40 }));
    });
    const x = menu.querySelector('.menuPanelClose');
    if (x) movers.push({ el: x, delay: 0 });
    movers.forEach(({ el }) => {
      el.style.setProperty('transition', 'none', 'important');
      el.style.setProperty('transform', 'translateX(-30px)', 'important');
      el.style.setProperty('opacity', '0', 'important');
    });

    const bits = aboutBits();
    const back = menu.querySelector('.menuAboutBack');
    bits.forEach((el, i) => {
      el.style.transition = 'transform 500ms ' + ease + ' ' + (i * 100) + 'ms, opacity 500ms ' + ease + ' ' + (i * 100) + 'ms';
    });
    if (back) {
      back.style.transition = 'transform 500ms ' + ease + ' 0ms, opacity 500ms ' + ease + ' 0ms';
    }
    const lastDelay = movers.reduce((m, it) => Math.max(m, it.delay), 100);
    const bitsEnd = Math.max(0, bits.length - 1) * 100 + 500;
    const endAt = Math.max(500, lastDelay + 500, bitsEnd) + 40;

    requestAnimationFrame(() => {
      bits.forEach((el) => {
        el.style.transform = 'translateX(640px)';
        el.style.opacity = '0';
      });
      if (back) {
        back.style.transform = 'translateX(640px)';
        back.style.opacity = '0';
      }
      movers.forEach(({ el, delay }) => {
        el.style.setProperty('transition', 'transform 400ms var(--sh-ease) ' + delay + 'ms, opacity 400ms var(--sh-ease) ' + delay + 'ms', 'important');
      });
      void menu.offsetWidth;
      movers.forEach(({ el }) => {
        el.style.setProperty('transform', 'translateX(0)', 'important');
        el.style.setProperty('opacity', '1', 'important');
      });
      menu.style.setProperty('transition', 'width 500ms ' + ease + ', height 500ms ' + ease, 'important');
      menu.style.setProperty('width', targetW + 'px', 'important');
      menu.style.setProperty('height', targetH + 'px', 'important');
    });

    aboutReturnEnd = window.setTimeout(finishAboutReturn, endAt);
  }

  function menuListItem(title, projectId, muted) {
    if (muted) {
      return `<span class="subNavPages__groupItem subNavPages__groupItem--muted"><span>${title}</span></span>`;
    }
    const id = projectId || '';
    return `<a class="subNavPages__groupItem" href="#" data-project="${id}"><span>${title}</span></a>`;
  }

  function buildMenuLists() {
    const manifests = window.SH_PROJECT_MANIFESTS || {};
    const order = window.SH_PROJECT_ORDER || Object.keys(manifests).sort();
    const projectsRoot = document.getElementById('shMenuProjectsList');
    const tierraRoot = document.getElementById('shMenuTierraList');
    if (projectsRoot) {
      projectsRoot.innerHTML = order
        .map((id) => {
          const m = manifests[id];
          if (!m?.title) return '';
          return menuListItem(m.title, id, false);
        })
        .join('');
    }
    if (tierraRoot) {
      const tierraItems = TIERRA_SLUGS.map((id) => {
        const m = manifests[id];
        const title = m?.title || id;
        return m ? menuListItem(title, id, false) : menuListItem(title, id, true);
      });
      TIERRA_TBC.forEach((t) => tierraItems.push(menuListItem(t, '', true)));
      tierraRoot.innerHTML = tierraItems.join('');
    }
  }

  buildMenuLists();

  function openProjectFromMenu(projectId) {
    if (!projectId || !window.shOpenProject) return;
    closeMenu();
    window.shOpenProject(projectId).catch(() => {});
  }

  function onMenuProjectClick(e) {
    const link = e.target.closest('[data-project]');
    if (!link || link.classList.contains('subNavPages__groupItem--muted')) return;
    const pid = link.dataset.project;
    if (!pid) return;
    e.preventDefault();
    openProjectFromMenu(pid);
  }

  menu?.querySelector('.subNav__container')?.addEventListener('click', onMenuProjectClick);

  function setView(view) {
    const next = view === 'grid-view' ? 'grid-view' : 'full-view';
    document.body.dataset.homeView = next;
    if (viewSwitch) viewSwitch.dataset.activeView = next;
    parkBurgerInHeader();
  }

  parkBurgerInHeader();
  window.matchMedia('(max-width: 719px)').addEventListener('change', parkBurgerInHeader);

  fullViewBtn &&
    fullViewBtn.addEventListener('click', (e) => {
      e.preventDefault();
      setView('full-view');
    });

  gridViewBtn &&
    gridViewBtn.addEventListener('click', (e) => {
      e.preventDefault();
      setView('grid-view');
    });

  function toggleMainMenu() {
    if (!menu) return;
    if (menu.classList.contains('menu--isAboutVisible')) {
      showSubNavPanel('projects');
      return;
    }
    menu.classList.toggle('menu--isExpanded');
    if (!menu.classList.contains('menu--isExpanded')) {
      menu.classList.remove('menu--isAboutVisible');
      delete menu.dataset.subMenuLocation;
    } else {
      if (!menu.dataset.subMenuLocation) {
        menu.dataset.subMenuLocation = 'projects';
        setCol1Active('projects');
        setMenuTitle('projects');
      }
      buildMenuLists();
    }
    syncMenuOpen();
    if (menu.classList.contains('menu--isExpanded') && !menu.classList.contains('menu--isAboutVisible')) fitMainMenu();
  }

  let boxEaseTimer = 0;

  function easeMenuBox(apply) {
    if (!menu.classList.contains('menu--isExpanded')) {
      apply();
      return;
    }
    const ease = 'cubic-bezier(0.645, 0.045, 0.355, 1)';
    const fromH = menu.getBoundingClientRect().height;
    const fromW = menu.getBoundingClientRect().width;
    menu.style.setProperty('transition', 'none', 'important');
    menu.style.setProperty('height', fromH + 'px', 'important');
    menu.style.setProperty('width', fromW + 'px', 'important');
    menu.style.setProperty('overflow', 'hidden', 'important');
    apply();
    if (!menu.classList.contains('menu--isAboutVisible')) fitMainMenu();
    menu.style.removeProperty('width');
    menu.style.removeProperty('height');
    const targetW = Math.ceil(menu.getBoundingClientRect().width);
    const targetH = Math.ceil(menu.getBoundingClientRect().height);
    menu.style.setProperty('width', fromW + 'px', 'important');
    menu.style.setProperty('height', fromH + 'px', 'important');
    void menu.offsetWidth;
    menu.style.setProperty('transition', `height 500ms ${ease}, width 500ms ${ease}`, 'important');
    menu.style.setProperty('width', targetW + 'px', 'important');
    menu.style.setProperty('height', targetH + 'px', 'important');
    window.clearTimeout(boxEaseTimer);
    boxEaseTimer = window.setTimeout(() => {
      menu.style.removeProperty('width');
      menu.style.removeProperty('height');
      menu.style.removeProperty('overflow');
      menu.style.removeProperty('transition');
    }, 500);
  }

  function fitMainMenu() {
    if (!menu || !menu.classList.contains('menu--isExpanded') || menu.classList.contains('menu--isAboutVisible')) return;
    const main = menu.querySelector('.subNav--mainMenu');
    if (!main) return;
    const w = Math.ceil(main.getBoundingClientRect().width);
    if (w > 40) menu.style.setProperty('--sh-menu-w', w + 'px');
  }

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.menu__button')) return;
    e.preventDefault();
    e.stopPropagation();
    toggleMainMenu();
  });

  menuPanelClose?.addEventListener('click', (e) => {
    e.preventDefault();
    closeMenu();
  });

  menuAboutBack?.addEventListener('click', (e) => {
    e.preventDefault();
    showSubNavPanel('projects');
  });

  document.getElementById('page-overlay')?.addEventListener('click', () => {
    if (!menu?.classList.contains('menu--isExpanded')) return;
    closeMenu();
  });

  document.querySelectorAll('.subNav__menuItem').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!menu.classList.contains('menu--isExpanded')) menu.classList.add('menu--isExpanded');
      const loc = btn.dataset.submenuLocation;
      if (loc) showSubNavPanel(loc);
      if (!menu.dataset.subMenuLocation && loc !== 'info') {
        menu.dataset.subMenuLocation = loc;
      }
      if (!menu.classList.contains('menu--isExpanded')) {
        menu.dataset.subMenuLocation = loc || 'projects';
      }
      syncMenuOpen();
    });
  });
});