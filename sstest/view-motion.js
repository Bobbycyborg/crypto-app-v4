(function () {
  var body = document.body;
  var view = body.dataset.homeView || 'full-view';
  var project = body.classList.contains('sh-project-open');
  var busy = false;

  function pics() {
    return Array.prototype.slice.call(document.querySelectorAll('.gridViewProject'));
  }
  function stamp() {
    pics().forEach(function (el, i) {
      el.style.setProperty('--i', String(i));
    });
  }
  function wait(ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
  }
  function gap(name, fallback) {
    var n = parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name));
    return n || fallback;
  }
  function ms(name, fallback) {
    var raw = getComputedStyle(document.documentElement).getPropertyValue(name);
    var n = parseFloat(raw);
    if (!n) return fallback;
    return raw.indexOf('ms') === -1 ? n * 1000 : n;
  }
  function bootArrival() {
    if (body.classList.contains('sh-arrive')) return;
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        if (body.classList.contains('sh-arrive')) return;
        body.classList.add('sh-arrive');
        setTimeout(function () { body.classList.add('sh-in'); }, ms('--sh-step', 100) * 2 + 1000 + 40);
      });
    });
  }
  function waitForPhoto() {
    var stage = document.getElementById('shFadeStage');
    if (!stage || stage.querySelector('.sh-frame')) {
      bootArrival();
      return;
    }
    var obs = new MutationObserver(function () {
      if (!stage.querySelector('.sh-frame')) return;
      obs.disconnect();
      bootArrival();
    });
    obs.observe(stage, { childList: true });
    setTimeout(bootArrival, 2000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', waitForPhoto);
  else waitForPhoto();

  function toGrid() {
    busy = true;
    body.classList.add('sh-ss-out');
    wait(gap('--sh-wait', 250)).then(function () {
      stamp();
      body.classList.add('sh-show-grid');
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          body.classList.add('sh-grid-in');
          busy = false;
        });
      });
    });
  }

  function toShow() {
    busy = true;
    stamp();
    body.classList.remove('sh-grid-in');
    body.classList.add('sh-grid-out');
    wait(gap('--sh-back-wait', 300)).then(function () {
      body.classList.remove('sh-show-grid', 'sh-grid-out', 'sh-grid-in');
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          body.classList.remove('sh-ss-out');
          busy = false;
        });
      });
    });
  }

  function onView(next) {
    if (next === view || busy) return;
    var prev = view;
    view = next;
    if (next === 'grid-view') toGrid();
    else if (prev === 'grid-view') toShow();
  }

  function onProject(open) {
    if (open === project) return;
    project = open;
    if (view !== 'grid-view') return;
    stamp();
    if (open) {
      body.classList.remove('sh-grid-in');
      body.classList.add('sh-grid-out');
      return;
    }
    body.classList.add('sh-grid-hold');
    void body.offsetWidth;
    body.classList.remove('sh-grid-out', 'sh-grid-in');
    body.classList.add('sh-grid-from');
    void body.offsetWidth;
    requestAnimationFrame(function () {
      body.classList.remove('sh-grid-hold', 'sh-grid-from');
      body.classList.add('sh-grid-in');
    });
  }

  new MutationObserver(function () {
    onView(body.dataset.homeView || 'full-view');
    onProject(body.classList.contains('sh-project-open'));
  }).observe(body, { attributes: true, attributeFilter: ['data-home-view', 'class'] });
})();
