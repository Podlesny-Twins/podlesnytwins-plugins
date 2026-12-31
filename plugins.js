'use strict';

const byId = id => document.getElementById(id);
const platforms = document.querySelectorAll('.choose button');
const downloads = [...document.querySelectorAll('.download')].map(link => ({
  link,
  name: link.closest('.item').querySelector('.name').textContent,
  urls: [link.href, link.dataset.windows]
}));

function choosePlatform(index) {
  platforms.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
  for (const { link, name, urls } of downloads) {
    link.href = urls[index];
    link.title = 'Скачать ' + name + ' для ' + platforms[index].textContent;
    link.setAttribute('aria-label', link.title);
  }
}

platforms.forEach((button, index) => button.onclick = () => choosePlatform(index));
choosePlatform(/Win/i.test(navigator.userAgentData?.platform || navigator.platform) ? 1 : 0);

const gallery = byId('gallery');
const filmstrip = gallery.querySelector('.filmstrip');
const controls = gallery.querySelector('.controls');
const shot = byId('screen');
const zoom = byId('zoom');
const error = byId('load-error');
const products = [...document.querySelectorAll('.item')].map(item => ({
  name: item.querySelector('.name').textContent,
  preview: item.querySelector('.preview'),
  skins: [...item.querySelector('template').content.querySelectorAll('img')],
  index: 0
}));
let active;

function magnified() {
  return zoom.getAttribute('aria-pressed') === 'true';
}

function setZoom(on, x = .5, y = .5) {
  zoom.setAttribute('aria-pressed', String(on));
  zoom.setAttribute('aria-label', on ? 'Уменьшить' : 'Увеличить');
  zoom.scrollLeft = on ? x * zoom.scrollWidth - zoom.clientWidth / 2 : 0;
  zoom.scrollTop = on ? y * zoom.scrollHeight - zoom.clientHeight / 2 : 0;
}

zoom.onclick = e => {
  const rect = zoom.getBoundingClientRect();
  if (magnified()) setZoom(false);
  else if (e.detail === 0) setZoom(true);
  else setZoom(true, (e.clientX - rect.left) / rect.width, (e.clientY - rect.top) / rect.height);
};

function loadShot(skin) {
  error.hidden = true;
  zoom.hidden = false;
  zoom.disabled = true;
  shot.alt = active.name + ' — ' + skin.alt;
  shot.src = '/assets/skins/' + skin.dataset.skin + '.webp';
}

shot.onload = () => { zoom.disabled = false; };
shot.onerror = () => {
  zoom.hidden = true;
  error.hidden = false;
};
byId('retry').onclick = () => loadShot(active.skins[active.index]);

function selectSkin(index) {
  const { skins } = active;
  const current = (index + skins.length) % skins.length;
  const skin = skins[current];
  active.index = current;
  setZoom(false);
  byId('skin-name').textContent = skin.alt;
  byId('position').textContent = skins.length > 1 ? (current + 1) + ' / ' + skins.length : '';
  active.preview.querySelector('.cover').src = skin.src;
  loadShot(skin);
  if (skins.length > 1) {
    const buttons = [...filmstrip.children];
    buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === current)));
    const selected = buttons[current];
    filmstrip.scrollLeft += selected.getBoundingClientRect().left - filmstrip.getBoundingClientRect().left
      - (filmstrip.clientWidth - selected.offsetWidth) / 2;
    if (filmstrip.contains(document.activeElement)) selected.focus({ preventScroll: true });
  }
  history.replaceState(history.state, '', '#skin/' + skin.dataset.skin);
}

function openGallery(product, index) {
  active = product;
  const { name, preview, skins } = product;
  byId('gallery-name').textContent = name;
  const cover = preview.querySelector('.cover');
  gallery.style.setProperty('--ratio', cover.getAttribute('width') + ' / ' + cover.getAttribute('height'));
  controls.hidden = skins.length === 1;
  filmstrip.replaceChildren();
  filmstrip.classList.toggle('swatches', Boolean(skins[0].dataset.color));
  if (skins.length > 1) {
    skins.forEach((skin, i) => {
      const button = document.createElement('button');
      button.title = skin.alt;
      if (skin.dataset.color) {
        button.setAttribute('aria-label', skin.alt);
        button.style.setProperty('--swatch', skin.dataset.color);
      } else {
        button.append(skin.cloneNode());
      }
      button.onclick = () => selectSkin(i);
      filmstrip.append(button);
    });
  }
  gallery.showModal();
  selectSkin(index);
}

// Адрес выбранного скина сохраняется и после прохождения экрана входа.
function syncWithLocation() {
  for (const product of products) {
    const index = product.skins.findIndex(skin => location.hash === '#skin/' + skin.dataset.skin);
    if (index !== -1) {
      openGallery(product, index);
      return;
    }
  }
  gallery.close();
}

function dismiss() {
  if (history.state?.skinGallery) history.back();
  else {
    history.replaceState(null, '', location.pathname + location.search);
    gallery.close();
  }
}

for (const product of products) {
  product.preview.onclick = () => {
    history.pushState({ skinGallery: true }, '', '#skin/' + product.skins[product.index].dataset.skin);
    openGallery(product, product.index);
  };
}
window.addEventListener('popstate', syncWithLocation);
byId('close').onclick = dismiss;
gallery.oncancel = e => { e.preventDefault(); dismiss(); };
gallery.onclick = e => { if (e.target === gallery) dismiss(); };
byId('prev').onclick = () => selectSkin(active.index - 1);
byId('next').onclick = () => selectSkin(active.index + 1);
gallery.onkeydown = e => {
  if (magnified() || active.skins.length < 2 || e.altKey || e.metaKey || e.ctrlKey) return;
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    e.preventDefault();
    selectSkin(active.index + (e.key === 'ArrowLeft' ? -1 : 1));
  }
};

let start;
zoom.addEventListener('touchstart', e => {
  start = !magnified() && e.touches.length === 1 ? e.touches[0] : null;
}, { passive: true });
zoom.addEventListener('touchcancel', () => { start = null; });
zoom.addEventListener('touchend', e => {
  if (!start || active.skins.length < 2) return;
  const dx = e.changedTouches[0].clientX - start.clientX;
  const dy = e.changedTouches[0].clientY - start.clientY;
  start = null;
  if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy) * 1.4) {
    e.preventDefault();
    selectSkin(active.index + (dx < 0 ? 1 : -1));
  }
}, { passive: false });

syncWithLocation();
