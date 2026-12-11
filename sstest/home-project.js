document.addEventListener('DOMContentLoaded', async () => {
  if (window.SH_SANITY_READY) await window.SH_SANITY_READY;
  const project = document.getElementById('project');
  const scroller = document.getElementById('shProjectScroller');
  const overlay = document.getElementById('page-overlay');
  const info = document.getElementById('shProjectInfo');
  const overview = document.getElementById('shProjectOverview');
  const progressCurrent = project?.querySelector('.projectTopNav__progressCurrent');
  const progressTotal = project?.querySelector('.projectTopNav__progressTotal');
  const projectName = project?.querySelector('.projectTopNav__name');
  const overviewGrid = overview?.querySelector('.projectOverview__assetGrid');
  const galleryTray = document.getElementById('shGalleryTray');
  const galleryTrayScroll = document.getElementById('shGalleryTrayScroll');
  let assets = scroller ? [...scroller.querySelectorAll('.asset')] : [];

  if (!project || !scroller) return;

  const infoContent = info?.querySelector('.projectInfo__content');

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderInfo(manifest) {
    if (!infoContent) return;
    if (!manifest.text && !manifest.link) return;
    const bits = [`<b>${escapeHtml(manifest.title || '')}</b>`];
    if (manifest.text) bits.push(escapeHtml(manifest.text).replace(/\n/g, '<br>'));
    if (manifest.link) {
      bits.push(
        `<a href="${escapeHtml(manifest.link)}" target="_blank" rel="noopener">${escapeHtml(manifest.link)}</a>`
      );
    }
    infoContent.innerHTML = `<p>${bits.join('<br>')}</p>`;
  }

  const manifestCache = {};

  function isRemote(file) {
    return typeof file === 'string' && /^https?:\/\//.test(file);
  }

  function isBundledTextPage(projectId, file) {
    return projectId === 'occams-razor' && typeof file === 'string' && file.startsWith('text/');
  }

  function imgTag(url, kind, eager) {
    return (window.shImgTag && window.shImgTag(url, kind, { eager })) || '';
  }

  /** Images come from Sanity; only Occam's Razor text pages are bundled locally. */
  function gallerySrc(projectId, file) {
    if (isRemote(file)) return file;
    if (isBundledTextPage(projectId, file)) return `img/${projectId}/${file}`;
    throw new Error(`Non-Sanity image: ${projectId}/${file}`);
  }

  const overviewSrc = gallerySrc;

  function refreshAssets() {
    assets = [...scroller.querySelectorAll('.asset')];
  }

  function mountFromManifest(manifest) {
    const id = manifest.id;
    scroller.innerHTML = manifest.images
      .map((file, i) => {
        const src = gallerySrc(id, file);
        const textPage = isBundledTextPage(id, file);
        const img =
          imgTag(src, 'gallery', i === 0) ||
          `<img src="${src}" alt="" loading="lazy" decoding="async">`;
        const extra = textPage ? ' asset--text-page' : '';
        return `<div class="asset asset--image asset--fullscreen${extra}" data-asset-index="${i}"><div class="responsive-image">${img}</div></div>`;
      })
      .join('');
    if (overviewGrid) {
      const thumbs = manifest.images
        .map((file, i) => {
          const src = overviewSrc(id, file);
          const img =
            imgTag(src, 'overview', i === 0) ||
            `<img src="${src}" alt="" loading="lazy" decoding="async">`;
          return `<button type="button" class="projectOverview__button projectOverview__asset" data-asset-index="${i}"><div class="responsive-image">${img}</div></button>`;
        })
        .join('');
      overviewGrid.innerHTML = `${thumbs}<span class="projectOverview__overlay"></span>`;
    }
    refreshAssets();
    if (projectName) projectName.textContent = manifest.title;
    if (progressTotal) progressTotal.textContent = pad2(manifest.images.length);
    project.dataset.shProject = manifest.id;
    if (manifest.perRow) project.dataset.shPerRow = String(manifest.perRow);
    else delete project.dataset.shPerRow;
    renderInfo(manifest);
    rebuildGalleryTray();
  }

  async function ensureManifest(projectId) {
    if (manifestCache[projectId]) return manifestCache[projectId];
    const m = window.SH_PROJECT_MANIFESTS?.[projectId];
    if (!m?.images?.length) throw new Error(`No Sanity project: ${projectId}`);
    if (window.SH_SANITY_ONLY && !isRemote(m.images[0])) {
      throw new Error(`Project not from Sanity: ${projectId}`);
    }
    manifestCache[projectId] = m;
    return m;
  }

  function defaultProjectId() {
    const order = window.SH_PROJECT_ORDER || [];
    if (order.length) return order[0];
    const ids = Object.keys(window.SH_PROJECT_MANIFESTS || {});
    return ids[0] || 'dungeness';
  }

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function slideWidth() {
    return scroller.clientWidth || 1;
  }

  function currentIndex() {
    return Math.round(scroller.scrollLeft / slideWidth());
  }

  function goToIndex(idx) {
    const next = Math.max(0, Math.min(assets.length - 1, idx));
    scroller.scrollTo({ left: next * slideWidth(), behavior: 'smooth' });
    if (progressCurrent) progressCurrent.textContent = pad2(next + 1);
    setGalleryTrayActive(next, true);
  }

  function syncProgress() {
    if (!progressCurrent || !assets.length) return;
    progressCurrent.textContent = pad2(Math.min(assets.length, currentIndex() + 1));
    setGalleryTrayActive(currentIndex(), false);
    syncShareUrl();
  }

  function shareBaseUrl() {
    if (window.SH_SHARE_BASE) return String(window.SH_SHARE_BASE).replace(/\/$/, '');
    if (location.protocol === 'file:') return 'https://bobby.olivergoodrum.com/sstest';
    return `${location.origin}${location.pathname.replace(/\/$/, '') || location.pathname}`;
  }

  function buildShareUrl(projectId, photoOneBased) {
    const url =
      location.protocol === 'file:'
        ? new URL(`${shareBaseUrl()}/`)
        : new URL(window.location.href);
    url.searchParams.set('project', projectId);
    url.searchParams.set('photo', String(photoOneBased));
    return url.href;
  }

  const HOME_TITLE = 'Stephen Howse — Performance, documentary and portrait photographer';
  const HOME_DESCRIPTION = 'Stephen Howse is a British performance, documentary and portrait photographer. Selected projects, field notes and contact.';

  function descriptionMeta() {
    return document.querySelector('meta[name="description"]');
  }

  function projectDescription(manifest) {
    const title = manifest?.title || '';
    const raw = manifest?.text ? String(manifest.text).replace(/\s+/g, ' ').trim() : '';
    if (!raw) return `${title}, a project by photographer Stephen Howse.`;
    if (raw.length <= 155) return raw;
    const cut = raw.slice(0, 155);
    const space = cut.lastIndexOf(' ');
    return (space > 0 ? cut.slice(0, space) : cut).trim();
  }

  function setProjectPageMeta() {
    const pid = project.dataset.shProject;
    const manifest = (pid && (manifestCache[pid] || window.SH_PROJECT_MANIFESTS?.[pid])) || {};
    const title = manifest.title || '';
    document.title = `${title} — Stephen Howse`;
    const meta = descriptionMeta();
    if (meta) meta.setAttribute('content', projectDescription(manifest));
  }

  function restoreHomePageMeta() {
    document.title = HOME_TITLE;
    const meta = descriptionMeta();
    if (meta) meta.setAttribute('content', HOME_DESCRIPTION);
  }

  function syncShareUrl() {
    if (!document.body.classList.contains('sh-project-open') || !isGalleryView()) return;
    const pid = project.dataset.shProject;
    if (!pid || !assets.length) return;
    setProjectPageMeta();
    if (location.protocol === 'file:') return;
    const url = new URL(window.location.href);
    url.searchParams.set('project', pid);
    url.searchParams.set('photo', String(currentIndex() + 1));
    history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
    setProjectPageMeta();
  }

  function clearShareUrl() {
    restoreHomePageMeta();
    if (location.protocol === 'file:') return;
    const url = new URL(window.location.href);
    url.searchParams.delete('project');
    url.searchParams.delete('photo');
    const q = url.searchParams.toString();
    history.replaceState(null, '', `${url.pathname}${q ? `?${q}` : ''}${url.hash}`);
    restoreHomePageMeta();
  }

  const shareCluster = document.getElementById('shShareCluster');
  const shareCol = document.getElementById('shShareCol');
  const sharePhotoBtn = shareCluster?.querySelector('.sh-share-photo');
  const shareEmailPanel = document.getElementById('shShareEmailPanel');
  const shareLinkInput = document.getElementById('shShareLink');
  const shareEmailInput = document.getElementById('shShareEmail');
  const shareCopiedEl = document.getElementById('shShareCopied');
  const shareCopyInlineBtn = shareEmailPanel?.querySelector('[data-action="share-copy-inline"]');
  const shareCopyTip = shareCluster?.querySelector('.sh-share-tip--copy');
  let shareCopyTipTimer = null;

  function shareLinkNow() {
    const pid = project.dataset.shProject;
    if (!pid || !assets.length) return '';
    return buildShareUrl(pid, currentIndex() + 1);
  }

  function positionShareEmailPanel() {
    if (!shareEmailPanel || shareEmailPanel.hidden || !sharePhotoBtn) return;
    const anchor = sharePhotoBtn.getBoundingClientRect();
    const gap = 10;
    const panelRect = shareEmailPanel.getBoundingClientRect();
    const panelW = panelRect.width || shareEmailPanel.offsetWidth || 420;
    let left = anchor.left;
    const maxLeft = window.innerWidth - panelW - 8;
    if (left > maxLeft) left = Math.max(8, maxLeft);
    shareEmailPanel.style.left = `${Math.round(left)}px`;
    shareEmailPanel.style.top = `${Math.round(anchor.bottom + gap)}px`;
  }

  function closeShareEmailPanel() {
    if (!shareEmailPanel) return;
    shareEmailPanel.hidden = true;
    shareEmailPanel.setAttribute('aria-hidden', 'true');
    shareEmailPanel.style.left = '';
    shareEmailPanel.style.top = '';
    shareCluster?.classList.remove('is-email-open');
  }

  function openShareEmailPanel() {
    const link = shareLinkNow();
    if (!link || !shareEmailPanel) return;
    if (shareLinkInput) shareLinkInput.value = link;
    if (shareCopiedEl) shareCopiedEl.hidden = true;
    shareCopyInlineBtn?.classList.remove('is-copied');
    if (shareCopyInlineBtn) shareCopyInlineBtn.textContent = 'Copy link';
    shareEmailPanel.hidden = false;
    shareEmailPanel.setAttribute('aria-hidden', 'false');
    shareCluster?.classList.add('is-email-open', 'is-touch-open');
    positionShareEmailPanel();
    window.requestAnimationFrame(positionShareEmailPanel);
    window.setTimeout(() => shareEmailInput?.focus(), 0);
  }

  function flashCopyTip() {
    if (!shareCopyTip) return;
    const prev = shareCopyTip.textContent;
    shareCopyTip.textContent = 'Copied';
    shareCopyTip.classList.add('is-copied', 'is-visible');
    if (shareCopyTipTimer) window.clearTimeout(shareCopyTipTimer);
    shareCopyTipTimer = window.setTimeout(() => {
      shareCopyTip.textContent = prev;
      shareCopyTip.classList.remove('is-copied', 'is-visible');
    }, 1800);
  }

  async function writeShareClipboard(link) {
    if (!link) return;
    try {
      if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(link);
      else shareLinkInput?.select();
    } catch (_) {
      shareLinkInput?.select();
    }
  }

  async function copyShareLink() {
    const link = shareLinkNow();
    if (!link) return;
    await writeShareClipboard(link);
    flashCopyTip();
  }

  async function copyShareLinkInline() {
    const link = shareLinkInput?.value || shareLinkNow();
    if (!link) return;
    await writeShareClipboard(link);
    if (shareCopiedEl) shareCopiedEl.hidden = false;
    if (shareCopyInlineBtn) {
      shareCopyInlineBtn.textContent = 'Copied';
      shareCopyInlineBtn.classList.add('is-copied');
    }
  }

  function toOverviewSrc(src) {
    if (!src) return src;
    if (isRemote(src)) return src;
    if (src.includes('/text/Text-')) return src;
    throw new Error(`Non-Sanity tray image: ${src}`);
  }

  const trayRatios = [];
  let trayHoverIdx = null;
  let trayResizeTimer = 0;
  const trayCanHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const trayMobileMq = window.matchMedia('(max-width: 960px)');

  function isGalleryTrayMobile() {
    return trayMobileMq.matches;
  }

  function syncGalleryTrayVisibility() {
    if (!galleryTray) return;
    galleryTray.hidden = isGalleryTrayMobile();
  }

  function trayThumbW() {
    return galleryTrayScroll?.clientWidth || 120;
  }

  function trayAvailH() {
    return galleryTrayScroll?.clientHeight || 1;
  }

  function layoutGalleryTray(scrollTray) {
    if (!galleryTrayScroll) return;
    const items = [...galleryTrayScroll.querySelectorAll('.sh-gallery-tray__item')];
    if (!items.length) return;

    const maxW = trayThumbW();
    const H = trayAvailH();
    const n = items.length;
    const hover = trayCanHover && trayHoverIdx !== null ? trayHoverIdx : -1;

    const applyFrame = (frame, i, height) => {
      const r = trayRatios[i] || 1.35;
      const width = Math.min(maxW, height / r);
      frame.style.width = `${Math.max(1, width)}px`;
      frame.style.height = `${Math.max(1, height)}px`;
    };

    if (hover < 0) {
      const rowH = H / n;
      items.forEach((el, i) => {
        el.classList.toggle('is-active', i === currentIndex());
        el.classList.remove('is-hover');
        el.style.setProperty('--sh-tray-wave', '0');
        applyFrame(el.querySelector('.sh-gallery-tray__frame'), i, rowH);
      });
      return;
    }

    const baseH = H / n;
    const rH = trayRatios[hover] || 1.35;
    const below = n - hover - 1;
    const above = hover;
    const minH = 2;
    let hoverH = Math.min(maxW * rH * 1.08, baseH * 5.7);
    if (below > 0) {
      const maxHover = H - above * baseH - below * minH;
      hoverH = Math.min(hoverH, Math.max(baseH, maxHover));
    } else if (above > 0) {
      const maxHover = H - (above - 1) * minH;
      hoverH = Math.min(hoverH, Math.max(baseH, maxHover));
    }

    const heights = new Array(n).fill(baseH);
    heights[hover] = hoverH;
    if (below > 0) {
      const belowH = (H - above * baseH - hoverH) / below;
      for (let i = hover + 1; i < n; i++) heights[i] = belowH;
    } else if (above > 0) {
      const aboveH = (H - hoverH) / above;
      for (let i = 0; i < hover; i++) heights[i] = aboveH;
    }

    items.forEach((el, i) => {
      const wave = Math.abs(i - hover);
      el.classList.toggle('is-active', i === currentIndex());
      el.classList.toggle('is-hover', i === hover);
      el.style.setProperty('--sh-tray-wave', String(wave));
      applyFrame(el.querySelector('.sh-gallery-tray__frame'), i, heights[i]);
    });

    if (scrollTray) items[hover]?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }

  function setGalleryTrayActive(_idx, scrollTray) {
    trayHoverIdx = null;
    layoutGalleryTray(scrollTray);
  }

  function onTrayThumbLoaded(i, img) {
    if (img.naturalWidth > 0) trayRatios[i] = img.naturalHeight / img.naturalWidth;
    layoutGalleryTray(false);
  }

  function rebuildGalleryTray() {
    if (!galleryTrayScroll) return;
    syncGalleryTrayVisibility();
    if (isGalleryTrayMobile()) return;
    trayRatios.length = 0;
    trayHoverIdx = null;
    galleryTrayScroll.innerHTML = '';
    assets.forEach((asset, i) => {
      const img = asset.querySelector('img');
      const src = img ? toOverviewSrc(img.getAttribute('src') || '') : '';
      trayRatios[i] = 1.35;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'sh-gallery-tray__item';
      btn.dataset.assetIndex = String(i);
      const thumbTag =
        imgTag(src, 'tray', i === 0) || `<img src="${src}" alt="" decoding="async">`;
      btn.innerHTML = `<span class="sh-gallery-tray__frame">${thumbTag}</span>`;
      const thumb = btn.querySelector('img');
      thumb?.addEventListener('load', () => onTrayThumbLoaded(i, thumb), { once: true });
      if (thumb?.complete && thumb.naturalWidth) onTrayThumbLoaded(i, thumb);
      if (trayCanHover) {
        btn.addEventListener('mouseenter', () => {
          trayHoverIdx = i;
          layoutGalleryTray(false);
        });
      }
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        goToIndex(i);
        setGalleryTrayActive(i, true);
      });
      galleryTrayScroll.appendChild(btn);
    });
    requestAnimationFrame(() => layoutGalleryTray(false));
  }

  function isGalleryView() {
    return (project.dataset.shPanel || 'gallery') === 'gallery';
  }

  function flattenOverviewRows() {
    const grid = overview?.querySelector('.projectOverview__assetGrid');
    if (!grid) return;
    [...grid.querySelectorAll('.projectOverview__asset')].forEach((el) => grid.appendChild(el));
    grid.querySelectorAll('.sh-overview-row').forEach((row) => row.remove());
  }

  function overviewThumbsUniform(grid) {
    if (project.dataset.shProject === 'dungeness') return false;
    const imgs = [...grid.querySelectorAll('.projectOverview__asset img')];
    if (imgs.length < 2) return false;
    const ratios = [];
    for (const img of imgs) {
      if (img.naturalWidth < 1) return false;
      ratios.push(img.naturalWidth / img.naturalHeight);
    }
    return Math.max(...ratios) - Math.min(...ratios) < 0.12;
  }

  /** layout81 — approved. Mixed-ratio galleries unchanged. */
  function fitOverviewFlex() {
    const grid = overview?.querySelector('.projectOverview__assetGrid');
    if (!grid || !overview) return;

    const count = grid.querySelectorAll('.projectOverview__asset').length;
    const gap = 6;
    const padY = 16;
    const availH = Math.max(overview.clientHeight - padY, 280);
    const countScale = Math.min(0.85, Math.pow(26 / Math.max(count, 8), 0.34));
    const uniform = overviewThumbsUniform(grid);

    let clusterW = Math.min(75, (58 + count * 0.9) * 0.75);
    let targetRows = Math.min(6, Math.max(4, Math.round(count / 9)));

    if (uniform) {
      clusterW = 75;
      targetRows = Math.min(8, Math.max(4, Math.ceil(count / 6)));
    }

    const thumbH = Math.floor(((availH - (targetRows - 1) * gap) / targetRows) * countScale);
    const h = Math.max(36, Math.min(80, thumbH));

    grid.style.setProperty('--sh-overview-thumb-h', `${h}px`);
    grid.style.setProperty('--sh-overview-cluster-w', `${clusterW}%`);
  }

  function overviewBandHeight() {
    const oStyle = getComputedStyle(overview);
    const padT = parseFloat(oStyle.paddingTop) || 0;
    const padB = parseFloat(oStyle.paddingBottom) || 0;
    return Math.max(overview.clientHeight - padT - padB, 200);
  }

  function overviewCollageHeight(grid) {
    const items = grid.querySelectorAll('.projectOverview__asset');
    if (!items.length) return 0;
    let top = Infinity;
    let bottom = 0;
    items.forEach((el) => {
      top = Math.min(top, el.offsetTop);
      bottom = Math.max(bottom, el.offsetTop + el.offsetHeight);
    });
    return Number.isFinite(top) ? bottom - top : 0;
  }

  function currentOverviewThumbH(grid) {
    const raw = getComputedStyle(grid).getPropertyValue('--sh-overview-thumb-h').trim();
    const n = parseFloat(raw);
    return Number.isFinite(n) ? n : 72;
  }

  /** Shrink thumb height 1px steps until collage fits the overview band (no crop). */
  function shrinkOverviewToBand(grid) {
    if (!grid || !overview) return;
    const bandH = overviewBandHeight();
    const minH = 24;
    let h = currentOverviewThumbH(grid);

    while (h > minH && overviewCollageHeight(grid) > bandH + 0.5) {
      h -= 1;
      grid.style.setProperty('--sh-overview-thumb-h', `${h}px`);
      void grid.offsetHeight;
    }
  }

  /** Misc only — 3 / 4 / 2 rows, larger thumbs; not layout81. */
  function fitOverviewMiscPack(grid) {
    const gap = 6;
    const bandH = overviewBandHeight();
    const pattern = [3, 4, 2];

    flattenOverviewRows();
    const items = [...grid.querySelectorAll('.projectOverview__asset')].sort(
      (a, b) => Number(a.dataset.assetIndex) - Number(b.dataset.assetIndex)
    );

    let idx = 0;
    pattern.forEach((n) => {
      const row = document.createElement('div');
      row.className = 'sh-overview-row';
      for (let k = 0; k < n && idx < items.length; k += 1, idx += 1) {
        row.appendChild(items[idx]);
      }
      if (row.childElementCount) grid.appendChild(row);
    });

    grid.style.setProperty('--sh-overview-cluster-w', '88%');

    let h = Math.floor((bandH - (pattern.length - 1) * gap) / pattern.length);
    h = Math.max(72, Math.min(150, h));
    grid.style.setProperty('--sh-overview-thumb-h', `${h}px`);
    void grid.offsetHeight;

    while (h > 48 && overviewCollageHeight(grid) > bandH + 0.5) {
      h -= 1;
      grid.style.setProperty('--sh-overview-thumb-h', `${h}px`);
      void grid.offsetHeight;
    }
  }

  function fitOverviewPerRow(grid, perRow) {
    const gap = 6;
    const bandH = overviewBandHeight();
    flattenOverviewRows();
    const items = [...grid.querySelectorAll('.projectOverview__asset')].sort(
      (a, b) => Number(a.dataset.assetIndex) - Number(b.dataset.assetIndex)
    );
    let idx = 0;
    let rows = 0;
    while (idx < items.length) {
      const row = document.createElement('div');
      row.className = 'sh-overview-row';
      for (let k = 0; k < perRow && idx < items.length; k += 1, idx += 1) {
        row.appendChild(items[idx]);
      }
      if (row.childElementCount) {
        grid.appendChild(row);
        rows += 1;
      }
    }
    grid.style.setProperty('--sh-overview-cluster-w', '88%');
    let h = Math.floor((bandH - Math.max(rows - 1, 0) * gap) / Math.max(rows, 1));
    h = Math.max(48, Math.min(150, h));
    grid.style.setProperty('--sh-overview-thumb-h', `${h}px`);
    shrinkOverviewToBand(grid);
  }

  function refitOverviewLayout() {
    const grid = overview?.querySelector('.projectOverview__assetGrid');
    if (!grid) return;
    const perRow = Number(project.dataset.shPerRow);
    if (perRow >= 2 && perRow <= 8) {
      fitOverviewPerRow(grid, perRow);
      return;
    }
    if (project.dataset.shProject === 'misc') {
      fitOverviewMiscPack(grid);
      return;
    }
    fitOverviewFlex();
    offsetUniformOverviewRows(grid);
    shrinkOverviewToBand(grid);
    offsetUniformOverviewRows(grid);
  }

  function offsetUniformOverviewRows(grid) {
    if (!overviewThumbsUniform(grid)) return;
    const items = [...grid.querySelectorAll('.projectOverview__asset')];
  items.forEach((el) => el.style.removeProperty('margin-left'));
    void grid.offsetHeight;

    const rowTops = [];
    const rows = [];
    items.forEach((el) => {
      const top = el.offsetTop;
      let row = rowTops.indexOf(top);
      if (row === -1) {
        rowTops.push(top);
        row = rowTops.length - 1;
        rows.push([]);
      }
      rows[row].push(el);
    });

    rows.forEach((rowItems, row) => {
      const lead = rowItems[0];
      if (!lead) return;
      lead.style.marginLeft =
        row % 2 === 1 ? 'clamp(16px, 4.5vw, 58px)' : 'clamp(3px, 0.9vw, 16px)';
    });
  }

  function resetOverviewLayout() {
    overview?.classList.remove('sh-overview-is-hovering');
    overview?.querySelectorAll('.projectOverview__asset').forEach((el) => {
      el.classList.remove(
        'sh-overview-enter',
        'sh-overview-hover-focus',
        'sh-overview-hover-neighbour',
        'sh-overview-shrink-fast'
      );
      el.style.removeProperty('--sh-hover-delay');
      el.style.removeProperty('z-index');
      delete el.dataset.shHoverBound;
      el.style.removeProperty('--sh-stagger-delay');
      el.style.removeProperty('margin-left');
      el.style.removeProperty('width');
      el.style.removeProperty('height');
      el.style.removeProperty('flex');
    });
    flattenOverviewRows();
    const grid = overview?.querySelector('.projectOverview__assetGrid');
    grid?.style.removeProperty('--sh-overview-thumb-h');
    grid?.style.removeProperty('--sh-overview-cluster-w');
  }

  function runOverviewStagger() {
    if (!overview) return;
    resetOverviewLayout();

    const layoutThenStagger = () => {
      refitOverviewLayout();
      const items = [...overview.querySelectorAll('.projectOverview__asset')].sort(
        (a, b) => Number(a.dataset.assetIndex) - Number(b.dataset.assetIndex)
      );
      items.forEach((el, i) => {
        const delay = Math.min(450, i * 16);
        el.style.setProperty('--sh-stagger-delay', `${delay}ms`);
        el.classList.add('sh-overview-enter');
      });
    };

    let laid = false;
    const layoutOnce = () => {
      if (laid) return;
      laid = true;
      requestAnimationFrame(() => requestAnimationFrame(layoutThenStagger));
    };

    const imgs = [...overview.querySelectorAll('.projectOverview__asset img')];
    const pending = imgs.filter((img) => img.naturalWidth < 1);
    if (!pending.length) {
      layoutOnce();
      return;
    }
    let left = pending.length;
    const onThumb = () => {
      left -= 1;
      if (left > 0) return;
      layoutOnce();
    };
    pending.forEach((img) => {
      img.addEventListener('load', onThumb, { once: true });
      img.addEventListener('error', onThumb, { once: true });
    });
    window.setTimeout(layoutOnce, 800);
  }

  function setupOverviewHoverRipple() {
    const grid = overview?.querySelector('.projectOverview__assetGrid');
    if (!grid || grid.dataset.shHoverRipple === '1') return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    grid.dataset.shHoverRipple = '1';

    const WAVE_MS = 52;
    const MAX_DELAY = 420;

    let prevFocus = null;

    function clearHoverState() {
      overview?.classList.remove('sh-overview-is-hovering');
      prevFocus = null;
      grid.querySelectorAll('.projectOverview__asset').forEach((el) => {
        el.classList.remove(
          'sh-overview-hover-focus',
          'sh-overview-hover-neighbour',
          'sh-overview-shrink-fast'
        );
        el.style.removeProperty('--sh-hover-delay');
        el.style.removeProperty('z-index');
      });
    }

    function centre(el) {
      return {
        el,
        x: el.offsetLeft + el.offsetWidth * 0.5,
        y: el.offsetTop + el.offsetHeight * 0.5,
      };
    }

    function neighbourLink(a, b, linkMax) {
      return Math.hypot(a.x - b.x, a.y - b.y) <= linkMax;
    }

    function applyHoverRipple(focus) {
      if (prevFocus && prevFocus !== focus) {
        prevFocus.classList.add('sh-overview-shrink-fast');
        window.setTimeout(() => prevFocus?.classList.remove('sh-overview-shrink-fast'), 220);
      }
      prevFocus = focus;
      overview?.classList.add('sh-overview-is-hovering');
      const items = [...grid.querySelectorAll('.projectOverview__asset')];
      const nodes = items.map(centre);
      const focusNode = nodes.find((n) => n.el === focus);
      if (!focusNode) return;

      const linkMax =
        Math.max(focus.offsetWidth, focus.offsetHeight, 48) * 1.55 + 6;
      const delayByEl = new Map([[focus, 0]]);
      let waveFront = [focusNode];
      let wave = 0;
      const rest = new Set(items.filter((el) => el !== focus));

      while (rest.size && wave < 80) {
        wave += 1;
        const nextFront = [];
        for (const node of nodes) {
          if (!rest.has(node.el)) continue;
          const touch = waveFront.some((f) => neighbourLink(node, f, linkMax));
          if (!touch) continue;
          delayByEl.set(node.el, Math.min(MAX_DELAY, wave * WAVE_MS));
          rest.delete(node.el);
          nextFront.push(node);
        }
        if (!nextFront.length) break;
        waveFront = nextFront;
      }

      const fx = focusNode.x;
      const fy = focusNode.y;
      for (const el of rest) {
        const n = centre(el);
        const dist = Math.hypot(n.x - fx, n.y - fy);
        delayByEl.set(el, Math.min(MAX_DELAY, wave * WAVE_MS + Math.round(dist * 0.35)));
      }

      items.forEach((el) => {
        el.classList.remove(
          'sh-overview-hover-focus',
          'sh-overview-hover-neighbour',
          'sh-overview-shrink-fast'
        );
        const delay = delayByEl.get(el) ?? 0;
        el.style.setProperty('--sh-hover-delay', `${delay}ms`);
        if (el === focus) {
          el.classList.add('sh-overview-hover-focus');
          el.style.zIndex = '300';
        } else {
          el.classList.add('sh-overview-hover-neighbour');
          const layer = Math.max(1, 120 - Math.floor(delay / WAVE_MS) * 8);
          el.style.zIndex = String(layer);
        }
      });
    }

    function bindHoverTargets() {
      grid.querySelectorAll('.projectOverview__asset').forEach((el) => {
        if (el.dataset.shHoverBound === '1') return;
        el.dataset.shHoverBound = '1';
        el.addEventListener('mouseenter', () => applyHoverRipple(el));
      });
    }

    bindHoverTargets();
    const hoverMo = new MutationObserver(() => bindHoverTargets());
    hoverMo.observe(grid, { childList: true, subtree: true });

    grid.addEventListener('mouseleave', () => clearHoverState());
  }

  setupOverviewHoverRipple();

  galleryTrayScroll?.addEventListener(
    'wheel',
    (e) => {
      e.stopPropagation();
    },
    { passive: true }
  );

  galleryTrayScroll?.addEventListener('mouseleave', () => {
    if (trayHoverIdx === null) return;
    trayHoverIdx = null;
    layoutGalleryTray(false);
  });

  window.addEventListener('resize', () => {
    if (!document.body.classList.contains('sh-project-open')) return;
    syncGalleryTrayVisibility();
    if (isGalleryTrayMobile()) return;
    window.clearTimeout(trayResizeTimer);
    trayResizeTimer = window.setTimeout(
      () => layoutGalleryTray(false),
      80
    );
  });

  let overviewResizeTimer = 0;
  window.addEventListener('resize', () => {
    if (!document.body.classList.contains('sh-project-panel-overview')) return;
    window.clearTimeout(overviewResizeTimer);
    overviewResizeTimer = window.setTimeout(() => refitOverviewLayout(), 80);
  });

  function getProjectPanel() {
    if (document.body.classList.contains('sh-project-panel-overview')) return 'overview';
    if (document.body.classList.contains('sh-project-panel-info')) return 'info';
    return 'gallery';
  }

  function setPanel(mode) {
    const isInfo = mode === 'info';
    const isOverview = mode === 'overview';
    project.dataset.shPanel = isInfo ? 'info' : isOverview ? 'overview' : 'gallery';
    document.body.classList.toggle('sh-project-panel-info', isInfo);
    document.body.classList.toggle('sh-project-panel-overview', isOverview);
    document.body.classList.toggle('sh-project-panel-open', isInfo || isOverview);
    if (isOverview) runOverviewStagger();
    else resetOverviewLayout();
  }

  function projectBack() {
    if (getProjectPanel() !== 'gallery') {
      setPanel('gallery');
      return;
    }
    closeProject();
  }

  async function openProject(projectId, opts = {}) {
    const pid = projectId || defaultProjectId();
    const bootPhoto = opts.photo != null ? Number(opts.photo) : NaN;
    setPanel('gallery');
    mountFromManifest(await ensureManifest(pid));
    document.documentElement.setAttribute('location', pid);
    scroller.scrollLeft = 0;
    document.documentElement.setAttribute('type', 'project');
    document.body.classList.remove('sh-project-open');
    project.classList.remove('sh-project-is-open');
    project.hidden = false;
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        document.body.classList.add('sh-project-open');
        project.classList.add('sh-project-is-open');
        const idx = Number.isFinite(bootPhoto)
          ? Math.min(Math.max(0, bootPhoto - 1), Math.max(0, assets.length - 1))
          : 0;
        scroller.scrollLeft = idx * slideWidth();
        syncProgress();
        syncGalleryTrayVisibility();
        syncShareUrl();
        overview?.querySelectorAll('.projectOverview__asset img').forEach((img) => {
          img.loading = 'eager';
        });
      });
    });
  }

  function closeProject() {
    if (project.classList.contains('sh-project-closing')) return;
    closeShareEmailPanel();
    document.body.classList.remove('sh-project-open');
    project.classList.remove('sh-project-is-open');
    project.classList.add('sh-project-closing');
    var done = false;
    function finish() {
      if (done) return;
      done = true;
      project.classList.remove('sh-project-closing');
      document.documentElement.setAttribute('type', 'homepage');
      document.documentElement.setAttribute('location', 'index');
      project.hidden = true;
      if (galleryTray) galleryTray.hidden = true;
      setPanel('gallery');
      clearShareUrl();
    }
    function onEnd(e) {
      if (e.target !== project || e.propertyName !== 'opacity') return;
      project.removeEventListener('transitionend', onEnd);
      finish();
    }
    project.addEventListener('transitionend', onEnd);
    setTimeout(finish, 560);
  }

  window.shOpenProject = openProject;
  window.shCloseProject = closeProject;

  document.getElementById('shFadeLink')?.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    const frame = document.querySelector('#shFadeStage .sh-frame.is-current');
    const pid = frame?.dataset.project || defaultProjectId();
    openProject(pid);
  });

  document.getElementById('homeGridGrid')?.addEventListener('click', (e) => {
    const link = e.target.closest('.gridViewProject a');
    if (!link) return;
    e.preventDefault();
    e.stopPropagation();
    const pid = link.dataset.project || defaultProjectId();
    openProject(pid).catch(() => {});
  });

  const galleryNav = document.getElementById('shGalleryNav');
  const galleryNavLeft = galleryNav?.querySelector('.shGalleryNav__half--left');
  const galleryNavRight = galleryNav?.querySelector('.shGalleryNav__half--right');
  const galleryCursor = document.getElementById('shGalleryCursor');

  function syncGalleryNavSide(clientX, clientY) {
    if (!isGalleryView() || !galleryNav) return;
    const rect = scroller.getBoundingClientRect();
    const onRight = clientX >= rect.left + rect.width / 2;
    galleryNavLeft?.classList.toggle('is-active', !onRight);
    galleryNavRight?.classList.toggle('is-active', onRight);
    if (galleryCursor) {
      galleryCursor.hidden = false;
      galleryCursor.style.left = `${clientX}px`;
      galleryCursor.style.top = `${clientY}px`;
      galleryCursor.dataset.side = onRight ? 'right' : 'left';
    }
    document.body.classList.add('sh-gallery-cursor-on');
  }

  function clearGalleryNavSide() {
    galleryNavLeft?.classList.remove('is-active');
    galleryNavRight?.classList.remove('is-active');
    if (galleryCursor) galleryCursor.hidden = true;
    document.body.classList.remove('sh-gallery-cursor-on');
  }

  project?.addEventListener('mousemove', (e) => {
    if (!isGalleryView()) return;
    if (
      e.target.closest(
        'button, a, [data-action], .projectTopNav, .projectBottomNav, .projectNavCloseButton, .sh-gallery-tray, .sh-share-photo'
      )
    ) {
      clearGalleryNavSide();
      return;
    }
    syncGalleryNavSide(e.clientX, e.clientY);
  });
  project?.addEventListener('mouseleave', clearGalleryNavSide);

  scroller.addEventListener('scroll', syncProgress, { passive: true });

  let galleryScrolled = false;
  let galleryScrollTimer = 0;

  scroller.addEventListener(
    'scroll',
    () => {
      galleryScrolled = true;
      window.clearTimeout(galleryScrollTimer);
      galleryScrollTimer = window.setTimeout(() => {
        galleryScrolled = false;
      }, 200);
    },
    { passive: true }
  );

  scroller.addEventListener(
    'wheel',
    (e) => {
      if (!isGalleryView()) return;
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      if (Math.abs(e.deltaY) < 12) return;
      e.preventDefault();
      goToIndex(currentIndex() + (e.deltaY > 0 ? 1 : -1));
    },
    { passive: false }
  );

  scroller.addEventListener('click', (e) => {
    if (!isGalleryView()) return;
    if (galleryScrolled) return;
    if (e.target.closest('button, a, [data-action]')) return;
    const rect = scroller.getBoundingClientRect();
    const mid = rect.left + rect.width / 2;
    const idx = currentIndex();
    if (e.clientX >= mid) goToIndex(idx + 1);
    else goToIndex(idx - 1);
  });

  project.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const action = btn.getAttribute('data-action');
    if (action === 'default') {
      e.preventDefault();
      e.stopPropagation();
      projectBack();
      return;
    }
    if (action === 'info') setPanel('info');
    if (action === 'overview') setPanel('overview');
    if (action === 'share-copy-link') {
      e.preventDefault();
      e.stopPropagation();
      copyShareLink();
    }
    if (action === 'share-email-toggle') {
      e.preventDefault();
      e.stopPropagation();
      if (shareEmailPanel?.hidden) openShareEmailPanel();
      else closeShareEmailPanel();
    }
  });

  shareEmailPanel?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const action = btn.getAttribute('data-action');
    if (action === 'share-email-close') {
      e.preventDefault();
      closeShareEmailPanel();
    }
    if (action === 'share-copy-inline') {
      e.preventDefault();
      copyShareLinkInline();
    }
  });

  shareCluster?.addEventListener('pointerenter', () => {
    if (window.matchMedia('(hover: hover)').matches) shareCluster.classList.remove('is-touch-open');
  });

  shareCluster?.addEventListener('pointerdown', () => {
    if (window.matchMedia('(hover: none)').matches) shareCluster.classList.add('is-touch-open');
  });

  document.addEventListener('pointerdown', (e) => {
    if (shareCol?.contains(e.target) || shareEmailPanel?.contains(e.target)) return;
    closeShareEmailPanel();
    shareCluster?.classList.remove('is-touch-open');
  });

  window.addEventListener('resize', () => {
    if (!shareEmailPanel?.hidden) positionShareEmailPanel();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || shareEmailPanel?.hidden) return;
    closeShareEmailPanel();
  });

  overview?.addEventListener('click', (e) => {
    const thumb = e.target.closest('[data-asset-index]');
    if (!thumb) return;
    const idx = Number(thumb.dataset.assetIndex);
    const w = scroller.clientWidth || 1;
    scroller.scrollTo({ left: idx * w, behavior: 'smooth' });
    setPanel('gallery');
    syncProgress();
  });

  const bootParams = new URLSearchParams(location.search);
  const bootProject = bootParams.get('project');
  if (bootProject) {
    const bootPhoto = Number(bootParams.get('photo') || '1');
    await openProject(bootProject, { photo: Number.isFinite(bootPhoto) ? bootPhoto : 1 });
  }
});
