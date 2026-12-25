(() => {
  'use strict';
  const one = (selector, root = document) => root.querySelector(selector);
  const all = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const header = one('#header'), menu = one('.menu');
  const links = all('#nav a');
  const sections = links.map(a => one(a.hash));
  const wrap = (n, length) => (n + length) % length;
  const two = n => String(n).padStart(2, '0');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const hasDialog = typeof HTMLDialogElement !== 'undefined' && !!HTMLDialogElement.prototype.showModal;
  // A file URL can open the bundled PDF in a viewer instead of downloading.
  if (location.protocol === 'file:') {
    const pdf = one('.download');
    pdf.removeAttribute('download');
    pdf.target = '_blank';
    pdf.rel = 'noopener';
    one('span', pdf).textContent = '提案資料を開く';
  }
  const normalClick = e => !(e.ctrlKey || e.shiftKey || e.metaKey || e.altKey || e.button);

  function setMenu(shown) {
    menu.setAttribute('aria-expanded', String(shown));
    menu.setAttribute('aria-label', shown ? 'メニューを閉じる' : 'メニューを開く');
    header.classList.toggle('open', shown);
  }
  menu.onclick = () => setMenu(menu.getAttribute('aria-expanded') !== 'true');
  document.addEventListener('click', e => {
    if (!menu.contains(e.target)) setMenu(false);
  });
  header.addEventListener('focusout', e => {
    if (e.relatedTarget && !header.contains(e.relatedTarget)) setMenu(false);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && header.classList.contains('open')) {
      setMenu(false);
      menu.focus();
    }
  });
  const updateBar = () => {
    header.classList.toggle('solid', window.scrollY > 24);
    const active = sections.findIndex(section => {
      const r = section.getBoundingClientRect();
      return r.top <= 130 && r.bottom > 130;
    });
    links.forEach((a, i) => {
      if (i === active) a.setAttribute('aria-current', 'location');
      else a.removeAttribute('aria-current');
    });
  };
  window.addEventListener('scroll', updateBar, {passive:true});
  window.addEventListener('resize', () => { if (innerWidth > 900) setMenu(false); updateBar(); });
  one('.print-btn').onclick = () => { setMenu(false); window.print(); };
  // Keep deliberate swipes separate from a vertical scroll or pinch gesture.
  function swipe(surface, move) {
    let start;
    surface.addEventListener('touchstart', e => {
      start = e.touches.length === 1 && !e.target.closest('a,button') ? e.touches[0] : null;
    }, {passive:true});
    surface.addEventListener('touchend', e => {
      if (!start) return;
      const dx = e.changedTouches[0].clientX - start.clientX;
      const dy = e.changedTouches[0].clientY - start.clientY;
      start = null;
      if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.8) move(dx < 0 ? 1 : -1);
    }, {passive:true});
  }
  const route = one('.route'), journey = one('#journey');
  const original = all('a', route).map(a => a.dataset.id);
  const orderings = {tour:original, north:['school','jomon','port','sand','kaseda','hill','bonotsu']};
  const note = one('#route-note'), initialNote = note.textContent;
  const scene = one('#scene'), place = one('#hero-place');
  let current = original[0], order = original;
  function updateHero(step) {
    const index = wrap(order.indexOf(current) + step, order.length);
    current = order[index];
    const article = document.getElementById(current);
    const shot = one('.thumbs img[src="assets/' + current + '-1.webp"]', article);
    const name = one('[data-id="' + current + '"] strong', route).textContent;
    scene.src = shot.getAttribute('src');
    scene.alt = shot.alt;
    place.href = '#' + current;
    one('span',place).textContent = name;
    one('.progress b').textContent = two(index + 1);
    one('.progress').style.setProperty('--progress', 100 * (index + 1) / order.length + '%');
    if (step && !reduce.matches && scene.animate) {
      scene.animate([{opacity:.35,transform:'scale(1.015)'},{opacity:1,transform:'none'}],{duration:420,easing:'ease-out'});
    }
  }
  all('.picker [data-step]').forEach(button => button.onclick = () => updateHero(+button.dataset.step));
  swipe(one('.hero'), updateHero);
  all('[data-order]').forEach(button => {
    button.onclick = () => {
      const mode = button.dataset.order;
      order = orderings[mode];
      all('[data-order]').forEach(b => b.setAttribute('aria-pressed', String(b === button)));
      order.forEach((id,i) => {
        const link = one('[data-id="' + id + '"]', route), article = document.getElementById(id);
        one('.num',link).textContent = one('.num',article).textContent = two(i+1);
        route.append(link);
        journey.append(article);
      });
      note.textContent = mode === 'tour' ? initialNote :
        '校庭、遺跡、野間池の岸壁、市役所、竹田神社、くじらの眠る丘の展示館、双剣石を基準に、北から南へ並べました。紹介映像には先行5作品が登場します。';
      updateHero(0);
    };
  });

  const viewer = one('#viewer'), film = one('#film'), video = one('video',film);
  let activeFigure;
  function displayShot(figure, index) {
    const thumbs = all('.thumbs a',figure);
    const n = wrap(index, thumbs.length);
    const source = one('img', thumbs[n]);
    const link = one('.enlarge',figure), shot = one('img',link);
    figure.dataset.selected = n+1;
    thumbs.forEach((a,i) => a.setAttribute('aria-current',String(i === n)));
    link.href = thumbs[n].href;
    shot.src = source.src;
    shot.alt = source.alt;
    const count = two(n+1) + ' / ' + two(thumbs.length);
    one('.img-count',link).textContent = count;
    one('.shot-text',figure).textContent = source.alt;
    if (figure === activeFigure) {
      one('img',viewer).src = source.src;
      one('img',viewer).alt = source.alt;
      one('p',viewer).textContent = source.alt;
      one('#picture-title').textContent = one('[data-id="' + figure.closest('article').id + '"] strong',route).textContent + '　' + count;

    }
  }
  all('.destination figure').forEach(figure => {
    all('.thumbs a',figure).forEach((link,i) => {
      link.onclick = e => {
        if (!normalClick(e)) return;
        e.preventDefault();
        displayShot(figure, i);
      };
    });
    one('.enlarge',figure).onclick = e => {
      if (!hasDialog || !normalClick(e)) return;
      e.preventDefault();
      activeFigure = figure;
      displayShot(figure, +figure.dataset.selected-1);
      viewer.showModal();
    };
  });
  function stepViewer(by) {
    if (activeFigure) displayShot(activeFigure, +activeFigure.dataset.selected - 1 + by);
  }
  all('[data-step]',viewer).forEach(button => button.onclick = () => stepViewer(+button.dataset.step));
  viewer.onkeydown = e => {
    if (e.key === 'ArrowLeft') stepViewer(-1);
    if (e.key === 'ArrowRight') stepViewer(1);
  };
  swipe(one('img',viewer), stepViewer);
  viewer.onclose = () => { activeFigure = undefined; };
  all('dialog').forEach(dialog => {
    const dismiss = () => {
      if (dialog === film) video.pause();
      dialog.close();
    };
    one('.close',dialog).onclick = dismiss;
    dialog.onclick = e => {
      if (e.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) dismiss();
    };
  });
  all('.watch').forEach(a => a.onclick = e => {
    if (!hasDialog || !normalClick(e)) return;
    e.preventDefault();
    if (!video.getAttribute('src')) video.src = a.href;
    film.showModal();
    video.play().catch(() => { /* Playback can also be started from the native controls. */ });
  });
  film.oncancel = () => video.pause();
  film.onclose = () => { if (!film.open) video.pause(); };
  all('details').forEach(row => row.open = false);
  let wasOpen;
  window.addEventListener('beforeprint', () => {
    if (!wasOpen) wasOpen = all('details').map(d => d.open);
    all('details').forEach(d => d.open = true);
    all('.enlarge').forEach(a => {
      one('img',a).loading = 'eager';
      a.removeAttribute('href');
    });
  });
  window.addEventListener('afterprint', () => {
    if (wasOpen) all('details').forEach((d,i) => d.open = wasOpen[i]);
    wasOpen = undefined;
    all('.enlarge').forEach(a => a.href = one('img',a).src);
  });
  document.documentElement.classList.add('ready');
  updateBar();
})();
