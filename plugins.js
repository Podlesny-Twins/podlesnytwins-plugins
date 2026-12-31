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
const shot = byId('screen');
const zoom = byId('zoom');
const error = byId('load-error');
let activeCover;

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

function loadShot() {
  error.hidden = true;
  zoom.hidden = false;
  zoom.disabled = true;
  shot.src = activeCover.dataset.full;
}

shot.onload = () => { zoom.disabled = false; };
shot.onerror = () => {
  zoom.hidden = true;
  error.hidden = false;
};
byId('retry').onclick = loadShot;

function showPreview(item) {
  const name = item.querySelector('.name').textContent;
  activeCover = item.querySelector('.cover');
  byId('gallery-name').textContent = name;
  shot.alt = 'Интерфейс ' + name;
  gallery.style.setProperty('--ratio', activeCover.getAttribute('width') + ' / ' + activeCover.getAttribute('height'));
  setZoom(false);
  loadShot();
  gallery.showModal();
}

const items = [...document.querySelectorAll('.item')];
function syncWithLocation() {
  const item = items.find(item => location.hash === '#preview/' + item.id);
  if (item) showPreview(item);
  else gallery.close();
}

function dismiss() {
  if (history.state?.preview) history.back();
  else {
    history.replaceState(null, '', location.pathname + location.search);
    gallery.close();
  }
}

for (const item of items) {
  item.querySelector('.preview').onclick = () => {
    history.pushState({ preview: true }, '', '#preview/' + item.id);
    showPreview(item);
  };
}
window.addEventListener('popstate', syncWithLocation);
byId('close').onclick = dismiss;
gallery.oncancel = e => { e.preventDefault(); dismiss(); };
gallery.onclick = e => { if (e.target === gallery) dismiss(); };

// Старые ссылки открывают тот же снимок, что и кнопка в каталоге.
if (location.hash.startsWith('#skin/')) {
  const item = items.find(item => location.hash.startsWith('#skin/' + item.id.replace(/-1$/, '') + '-'));
  if (item) history.replaceState(null, '', '#preview/' + item.id);
}
syncWithLocation();
