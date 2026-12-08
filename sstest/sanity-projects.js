function shOccamsTextPath(n) {
  return `text/Text-${String(n).padStart(2, '0')}.jpg?v=32`;
}

/** Steve order: Occam's Razor PDF (5 pairs) + remaining 5 photo/text pairs. Sanity photos = Occams_001…010 in slot order. */
/** Home hero crop on portrait (≤960px): project slug → CSS object-position. */
window.SH_HERO_MOBILE_FOCUS = {
  'charreada-maptia-2015': '90% 48%',
  'charro-pre-23': '85% 50%',
  'occams-razor': '70% 50%',
  'arturo-y-alejandro': '45% 50%',
};

window.SH_OCCAMS_GALLERY_PAIRS = [
  [8, 1],
  [4, 2],
  [6, 5],
  [5, 6],
  [1, 8],
  [2, 3],
  [3, 4],
  [7, 7],
  [9, 9],
  [10, 10],
];

function shApplyOccamsGalleryOrder(manifests) {
  const m = manifests['occams-razor'];
  if (!m?.images?.length) return;
  const photos = m.images.filter((url) => !String(url).includes('/text/Text-'));
  if (photos.length < 10) return;
  const byNum = {};
  photos.slice(0, 10).forEach((url, i) => {
    byNum[i + 1] = url;
  });
  const merged = [];
  for (const [photoNum, textNum] of window.SH_OCCAMS_GALLERY_PAIRS) {
    const photo = byNum[photoNum];
    if (photo) merged.push(photo);
    if (textNum) merged.push(shOccamsTextPath(textNum));
  }
  m.images = merged;
}

function isRemote(url) {
  return typeof url === 'string' && /^https?:\/\//.test(url);
}

function shApplySanitySnapshot(snap) {
  if (!snap?.manifests || !Object.keys(snap.manifests).length) return false;
  window.SH_PROJECT_MANIFESTS = snap.manifests;
  shApplyOccamsGalleryOrder(window.SH_PROJECT_MANIFESTS);
  window.SH_PROJECT_ORDER = snap.order || Object.keys(snap.manifests);
  return true;
}

function shLoadSanitySnapshot() {
  return new Promise((resolve) => {
    if (window.SH_SANITY_SNAPSHOT) {
      resolve(shApplySanitySnapshot(window.SH_SANITY_SNAPSHOT));
      return;
    }
    const s = document.createElement('script');
    s.src = 'sanity-snapshot.js?v=sanity6';
    s.onload = () => resolve(shApplySanitySnapshot(window.SH_SANITY_SNAPSHOT));
    s.onerror = () => resolve(false);
    document.head.appendChild(s);
  });
}

window.SH_SANITY_READY = (async () => {
  const query =
    '*[_type == "project" && defined(title)] | order(orderRank asc) { _id, title, "slug": slug.current, text, link, perRow, "hero": hero.asset->url, "images": images[].asset->url }';
  const direct =
    'https://kkt6i72t.api.sanity.io/v2024-01-01/data/query/production?query=' +
    encodeURIComponent(query);
  const url = location.protocol === 'file:' ? 'http://127.0.0.1:8082/sanity-live' : direct;

  let live = false;
  try {
    const res = await fetch(url);
    if (res.ok) {
      const data = await res.json();
      const manifests = {};
      const order = [];
      for (const project of data.result || []) {
        const images = (project.images || []).filter(Boolean);
        const id =
          project.slug ||
          String(project.title || '')
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-|-$/g, '') ||
          project._id;
        if (!id || !images.length) continue;
        manifests[id] = {
          id,
          title: project.title || id,
          hero: project.hero || images[0],
          images,
          text: project.text || '',
          link: project.link || '',
          perRow: project.perRow || 0,
        };
        order.push(id);
      }
      if (order.length) {
        window.SH_PROJECT_MANIFESTS = manifests;
        shApplyOccamsGalleryOrder(window.SH_PROJECT_MANIFESTS);
        window.SH_PROJECT_ORDER = order;
        live = true;
      }
    }
  } catch (_) {
    /* file:// or network */
  }

  if (live) {
    window.SH_SANITY_SOURCE = 'live';
    return;
  }

  const snapOk = await shLoadSanitySnapshot();
  if (snapOk) {
    window.SH_SANITY_SOURCE = 'snapshot';
    return;
  }

  window.SH_SANITY_SOURCE = 'failed';
  console.error('Sanity did not load — check internet or run scripts/refresh-sanity-snapshot.sh');
})();