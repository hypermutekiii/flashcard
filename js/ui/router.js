// Điều hướng theo địa chỉ sau dấu # (hash). Không đụng DOM lúc nạp module (Node import để test parseRoute/routeHref).
import { SCREENS } from './screens/index.js';
import { bindKeys } from './keys.js';
import { icon } from './icons.js';
import { createLargeTitle } from './components/large-title.js';

// ---------- Phần thuần: đọc và tạo địa chỉ ----------
const seg = (s) => encodeURIComponent(s);

export function parseRoute(hash) {
  const parts = String(hash ?? '').replace(/^#/, '').split('/').filter(Boolean);
  const path = '/' + parts.join('/');
  let decoded;
  try { decoded = parts.map(decodeURIComponent); } catch { return { name: 'not-found', params: { path } }; }
  const [head, arg, ...rest] = decoded;
  const notFound = { name: 'not-found', params: { path } };
  if (rest.length) return notFound;
  if (head === undefined) return arg === undefined ? { name: 'home', params: {} } : notFound;
  switch (head) {
    case 'on-tap': return { name: 'review', params: { deckId: arg ?? null } };
    case 'the': return arg === undefined ? notFound : { name: 'editor', params: { noteId: arg === 'moi' ? null : arg } };
    case 'danh-sach': return { name: 'browse', params: { deckId: arg ?? null } };
    case 'nhap-csv': return arg === undefined ? { name: 'import', params: {} } : notFound;
    case 'cai-dat': return arg === undefined ? { name: 'settings', params: {} } : notFound;
    case 'khoi-phuc': return arg === undefined ? { name: 'restore', params: {} } : notFound;
    default: return notFound;
  }
}

export function routeHref(name, params = {}) {
  switch (name) {
    case 'home': return '#/';
    case 'review': return params.deckId ? `#/on-tap/${seg(params.deckId)}` : '#/on-tap';
    case 'editor': return `#/the/${params.noteId ? seg(params.noteId) : 'moi'}`;
    case 'browse': return params.deckId ? `#/danh-sach/${seg(params.deckId)}` : '#/danh-sach';
    case 'import': return '#/nhap-csv';
    case 'settings': return '#/cai-dat';
    case 'restore': return '#/khoi-phuc';
    default: throw new Error(`Không có màn hình tên "${name}"`);
  }
}

// ---------- Thanh điều hướng ----------
/**
 * Dựng thanh điều hướng của màn hình hiện tại.
 * Tiêu đề lớn nằm trong nội dung màn hình (createLargeTitle); khi cuộn, tiêu đề nhỏ ở thanh này hiện dần.
 * Màn hình không có tiêu đề lớn (ví dụ đang ôn) truyền largeTitle: false để tiêu đề luôn hiện.
 */
export function setNavBar({ title, back, actions = [], largeTitle = true }) {
  const bar = document.getElementById('nav-bar');
  bar.className = largeTitle ? 'nav-bar nav--large' : 'nav-bar';

  const left = document.createElement('div');
  left.className = 'nav__left';
  if (back) {
    const a = document.createElement('a');
    a.className = 'nav-btn nav-btn--back';
    a.href = back.href;
    a.append(icon('caret-left'), Object.assign(document.createElement('span'), { textContent: back.label }));
    left.append(a);
  }
  const heading = document.createElement('p');
  heading.className = 'nav__title';
  heading.textContent = title;
  const right = document.createElement('div');
  right.className = 'nav__right';
  right.append(...actions);
  bar.replaceChildren(left, heading, right);

  // Tiêu đề lớn trượt dưới thanh trên cùng thì tiêu đề nhỏ mới hiện: --header-h là chiều cao thật của khối trên (có/không nhãn môi trường)
  const top = bar.parentElement;
  document.documentElement.style.setProperty('--header-h', `${top.offsetHeight}px`);
}

// ---------- Chuyển màn hình ----------
let root = null;
let current = null;      // { name, instance }
let currentUrl = null;   // địa chỉ của màn hình đang hiện, để đặt lại khi beforeLeave từ chối
let navToken = 0;        // mỗi lần chuyển tăng lên; lần chuyển cũ thấy token đổi thì bỏ dở
let unbindKeys = null;

function renderNotFound(rootEl, path) {
  setNavBar({ title: 'Không có trang này', back: { label: 'Trang chính', href: routeHref('home') } });
  const page = document.createElement('div');
  page.className = 'screen';
  const p = document.createElement('p');
  p.className = 'screen__note';
  p.textContent = `Địa chỉ ${path} không có trong app.`;
  const link = document.createElement('a');
  link.href = routeHref('home');
  link.textContent = 'Về trang chính';
  page.append(createLargeTitle('Không có trang này'), p, link);
  rootEl.append(page);
  return {};
}

async function show() {
  const token = ++navToken;
  const route = parseRoute(location.hash);

  // Hỏi màn hình cũ có cho rời không (ví dụ còn bản nháp chưa lưu)
  if (current?.instance?.beforeLeave) {
    let ok;
    try { ok = await current.instance.beforeLeave(); } catch { ok = true; }
    if (token !== navToken) return;
    if (ok === false) {
      // Đặt lại địa chỉ cũ bằng replaceState: không sinh sự kiện hashchange nên không chạy lại vòng này
      history.replaceState(null, '', currentUrl);
      return;
    }
  }
  if (current?.instance?.unmount) {
    try { await current.instance.unmount(); } catch (err) { console.error(err); }
  }
  current = null;
  root.replaceChildren();

  let instance = {};
  try {
    if (route.name === 'not-found') instance = renderNotFound(root, route.params.path);
    else {
      const mod = await SCREENS[route.name]();
      if (token !== navToken) return;
      instance = (await mod.mount(root, route.params)) ?? {};
    }
  } catch (err) {
    console.error(err);
    root.replaceChildren();
    setNavBar({ title: 'Có lỗi', back: { label: 'Trang chính', href: routeHref('home') }, largeTitle: false });
    const p = document.createElement('p');
    p.className = 'screen__note';
    p.textContent = 'Không mở được màn hình này. Thử quay về trang chính.';
    root.append(p);
  }
  if (token !== navToken) { try { await instance.unmount?.(); } catch { /* bỏ */ } return; }
  current = { name: route.name, instance };
  currentUrl = location.href;
  window.scrollTo(0, 0);
  // Chạy lại hiệu ứng vào màn hình (lò xo; giảm chuyển động thì token thời gian đã gần 0)
  root.classList.remove('is-entering');
  void root.offsetWidth;
  root.classList.add('is-entering');
}

const onHashChange = () => { show(); };

export function startRouter(rootEl) {
  root = rootEl;
  window.addEventListener('hashchange', onHashChange);
  unbindKeys = bindKeys([{
    key: 'Escape',
    handler() {
      // Bảng trượt đang mở thì Esc là của bảng (đóng bảng), không quay lại
      if (document.querySelector('dialog[open]')) return;
      if (current && current.name !== 'home') location.hash = routeHref('home');
    },
  }]);
  show();
}

// Dừng router (khi cửa sổ khác giành khóa): gỡ phím, gỡ màn hình đang hiện.
export function stopRouter() {
  window.removeEventListener('hashchange', onHashChange);
  unbindKeys?.(); unbindKeys = null;
  navToken++;
  const instance = current?.instance;
  current = null;
  try { instance?.unmount?.(); } catch (err) { console.error(err); }
  root?.replaceChildren();
}

export function navigate(name, params = {}) {
  location.hash = routeHref(name, params);
}
