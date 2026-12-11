// Màn hình chính (design.md mục 9.1): số thẻ cần ôn hôm nay, cây thư mục kèm số thẻ, các lối tắt.
//
// Quy tắc đang giữ:
//  - Số liệu lấy từ computeHomeData (cùng bộ chọn với "Ôn thư mục này") nên số trên màn hình khớp phiên ôn.
//  - "App đang trống" = không có ghi chú nào VÀ không có lần ôn nào. Chỉ đọc toàn bộ lịch sử ôn khi chưa có ghi chú;
//    lần vẽ bình thường chỉ đọc log của hôm nay (listReviewLogsSince).
//  - Tự làm mới: hẹn giờ tới đầu ngày mới và làm mới khi cửa sổ hiện lại. Mỗi lần tải có số thứ tự;
//    lần tải cũ xong sau lần tải mới thì bị bỏ, nên các lần tải không bao giờ ghi đè lẫn nhau.
//  - Hai chỗ trống data-slot sống suốt đời màn hình (làm mới chỉ vẽ lại các khối quanh chúng),
//    để task sau gắn nội dung vào mà không bị xóa.
//  - Chữ người dùng (tên thư mục) chỉ vào DOM qua textContent.
import { setNavBar, routeHref, navigate } from '../router.js';
import { bindKeys } from '../keys.js';
import { choiceDialog } from '../components/dialog.js';
import { createLargeTitle } from '../components/large-title.js';
import { mountBackupStatus } from '../components/backup-status.js';
import { mountUpdateBanner } from '../components/update-banner.js';
import { icon } from '../icons.js';
import { computeHomeData } from '../../core/queue.js';
import { dayStart, nextDayStart } from '../../core/scheduler.js';
import { buildDeckTree, flattenTree } from '../../core/deck-tree.js';
import { listCards } from '../../data/cards.js';
import { listNotes } from '../../data/notes.js';
import { listDecks } from '../../data/decks.js';
import { getSettings } from '../../data/meta.js';
import { listReviewLogs, listReviewLogsSince } from '../../data/review-logs.js';

const MAX_TIMER_MS = 2 ** 31 - 1; // setTimeout không nhận số lớn hơn
const MIN_TIMER_MS = 1000;        // chặn vòng lặp nếu giờ máy lệch

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

// Liên kết trông như nút: thẻ <a> thật, nên Enter/chuột giữa/"mở trong tab mới" đều hoạt động
function link(route, params, className, ...children) {
  const a = el('a', className);
  a.href = routeHref(route, params);
  a.append(...children);
  return a;
}

function kbd(text) { return el('kbd', '', text); }

// "(3 đang học · 40 ôn lại · 20 mới)": chỉ ghi phần khác 0
function describeCounts(counts) {
  const parts = [];
  if (counts.learning) parts.push(`${counts.learning} đang học`);
  if (counts.review) parts.push(`${counts.review} ôn lại`);
  if (counts.new) parts.push(`${counts.new} mới`);
  return parts.length ? `(${parts.join(' · ')})` : '';
}

export async function mount(root) {
  let alive = true;
  let loadSeq = 0;
  let timer = null;
  let shown = null;      // chữ ký của dữ liệu đang hiện; giống thì khỏi vẽ lại (giữ focus, đỡ nháy)
  let counts = { learning: 0, review: 0, new: 0, total: 0 };

  setNavBar({
    title: 'Hôm nay',
    actions: [(() => {
      const a = el('a', 'nav-btn');
      a.href = routeHref('editor', {});
      a.append(icon('plus'), el('span', '', 'Tạo thẻ'));
      return a;
    })()],
  });

  // ---------- Khung màn hình ----------
  const page = el('div', 'screen home');
  const updateSlot = el('div', 'home__slot');
  updateSlot.dataset.slot = 'update-banner';
  const todayHost = el('div', 'home__today-host');
  const backupSlot = el('div', 'home__slot');
  backupSlot.dataset.slot = 'backup-status';
  const foldersHost = el('section', 'home__folders');
  const leftCol = el('div', 'home__col');
  leftCol.append(todayHost, backupSlot, buildTools());
  const grid = el('div', 'home__grid');
  grid.append(leftCol, foldersHost);
  page.append(createLargeTitle('Hôm nay'), updateSlot, grid);
  root.append(page);
  const unmountBackupStatus = mountBackupStatus(backupSlot);
  const unmountUpdateBanner = mountUpdateBanner(updateSlot);

  // ---------- Vẽ ----------
  function buildTools() {
    const items = [
      ['editor', 'Tạo thẻ', 'N', 'note-pencil', 'blue'],
      ['import', 'Nhập CSV', 'I', 'file-csv', 'green'],
      ['browse', 'Danh sách thẻ', 'D', 'cards', 'orange'],
      ['settings', 'Cài đặt', 'C', 'gear-six', 'gray'],
    ];
    const nav = el('nav', 'home__tools');
    nav.setAttribute('aria-label', 'Công cụ');
    for (const [route, label, key, iconName, tile] of items) {
      const tileEl = el('span', `home__tile home__tile--${tile}`);
      tileEl.append(icon(iconName));
      nav.append(link(route, {}, 'home__tool', tileEl, el('span', 'home__tool-label', label), kbd(key), icon('caret-right')));
    }
    return nav;
  }

  function renderToday({ isEmpty }) {
    const card = el('section', 'home__today');
    if (isEmpty) {
      card.append(
        el('h2', 'home__label', 'Chào mừng'),
        el('p', 'home__invite', 'Chưa có thẻ nào. Hãy tạo thẻ đầu tiên, hoặc nhập nhiều thẻ một lúc từ file CSV.'),
        link('editor', {}, 'home__btn home__btn--primary', icon('note-pencil'), el('span', '', 'Tạo thẻ đầu tiên')),
        link('import', {}, 'home__btn', icon('file-csv'), el('span', '', 'Nhập CSV')),
      );
    } else if (counts.total === 0) {
      const done = el('p', 'home__done');
      done.append(icon('check-circle', { fill: true }), el('span', '', 'Hôm nay xong rồi'));
      card.append(el('h2', 'home__label', 'Hôm nay cần ôn'), done,
        el('p', 'home__detail', 'Không còn thẻ nào cần ôn lúc này.'));
    } else {
      const num = el('p', 'home__count');
      num.append(el('span', 'home__num', String(counts.total)), el('span', 'home__unit', 'thẻ'));
      card.append(el('h2', 'home__label', 'Hôm nay cần ôn'), num, el('p', 'home__detail', describeCounts(counts)),
        link('review', {}, 'home__btn home__btn--primary', icon('play', { fill: true }), el('span', '', 'Ôn ngay'), kbd('Enter')));
    }
    todayHost.replaceChildren(card);
  }

  async function openFolder(deck) {
    const choice = await choiceDialog({
      title: deck.name,
      message: 'Bạn muốn làm gì với thư mục này?',
      choices: [
        { id: 'review', label: 'Ôn thư mục này' },
        { id: 'browse', label: 'Xem thẻ' },
      ],
    });
    if (!alive) return;
    if (choice === 'review') navigate('review', { deckId: deck.id });
    else if (choice === 'browse') navigate('browse', { deckId: deck.id });
  }

  function renderFolders(rows, perDeck) {
    foldersHost.replaceChildren();
    if (rows.length === 0) return;
    const head = el('div', 'home__section-head');
    head.append(el('h2', '', 'Thư mục'), el('span', '', 'Đến hạn'));
    const list = el('ul', 'home__tree');
    for (const { deck, depth } of rows) {
      const due = perDeck.get(deck.id)?.total ?? 0;
      const li = el('li', 'home__row');
      li.style.setProperty('--depth', String(depth));
      const btn = el('button', 'home__row-main');
      btn.type = 'button';
      const count = el('span', 'home__row-count', due ? String(due) : '');
      if (due) count.setAttribute('aria-label', `${due} thẻ đến hạn`);
      btn.append(icon('folder', { fill: true }), el('span', 'home__row-name', deck.name), count, icon('caret-right'));
      btn.addEventListener('click', () => openFolder(deck));
      li.append(btn);
      list.append(li);
    }
    foldersHost.append(head, list);
  }

  // ---------- Nạp dữ liệu ----------
  async function load() {
    const seq = ++loadSeq;
    try {
      await loadInner(seq);
    } catch (err) {
      if (alive && seq === loadSeq) throw err; // lỗi của lần tải đã cũ hoặc màn hình đã rời: bỏ qua
    }
  }

  async function loadInner(seq) {
    const now = new Date();
    const [decks, notes, cards, settings] = await Promise.all([listDecks(), listNotes(), listCards(), getSettings()]);
    const todayLogs = await listReviewLogsSince(dayStart(now, settings.dayStartHour).toISOString());
    // Chưa có ghi chú nào: xem đã từng ôn chưa (lịch sử còn lại sau khi xóa hết thẻ) để phân biệt app mới với app trống
    const isEmpty = notes.length === 0 && (await listReviewLogs()).length === 0;
    if (!alive || seq !== loadSeq) return; // đã rời màn hình, hoặc có lần tải mới hơn

    const data = computeHomeData({ cards, notes, decks, todayLogs, settings, now });
    const rows = flattenTree(buildDeckTree(decks));
    scheduleRefresh(settings.dayStartHour);

    const signature = JSON.stringify([isEmpty, data.counts, rows.map((r) => [r.deck.id, r.deck.name, r.depth, data.perDeck.get(r.deck.id)?.total ?? 0])]);
    if (signature === shown) return;
    shown = signature;
    counts = data.counts;
    renderToday({ isEmpty });
    renderFolders(rows, data.perDeck);
  }

  // Hẹn giờ tới đầu ngày mới. Luôn tính lại từ giờ máy hiện tại: đồng hồ đổi hoặc máy ngủ dậy thì hẹn giờ có thể lệch.
  function scheduleRefresh(dayStartHour) {
    clearTimeout(timer);
    const wait = nextDayStart(new Date(), dayStartHour).getTime() - Date.now();
    timer = setTimeout(refresh, Math.min(Math.max(wait, MIN_TIMER_MS), MAX_TIMER_MS));
  }

  // Không bao giờ ném lỗi ra ngoài: mount luôn trả về unmount để router dọn được phím và hẹn giờ.
  async function refresh() {
    if (!alive) return;
    try {
      await load();
    } catch (err) {
      console.error(err);
      if (!alive) return;
      // Chưa có gì để hiện thì báo lỗi; đang hiện nội dung cũ thì giữ nguyên và thử lại sau
      if (shown === null) renderError(err);
      clearTimeout(timer);
      if (!document.hidden) timer = setTimeout(refresh, 60_000); // lỗi tạm: thử lại sau 1 phút
    }
  }

  function renderError(err) {
    counts = { learning: 0, review: 0, new: 0, total: 0 }; // Enter không bắt đầu ôn khi đang lỗi
    const box = el('section', 'home__today');
    const retry = el('button', 'home__btn home__btn--primary', 'Thử lại');
    retry.type = 'button';
    retry.addEventListener('click', () => refresh());
    box.append(el('p', 'home__error', `Không đọc được dữ liệu: ${err?.message ?? err}`), retry);
    todayHost.replaceChildren(box);
    foldersHost.replaceChildren();
  }

  const onVisible = () => { if (document.visibilityState === 'visible') refresh(); };
  document.addEventListener('visibilitychange', onVisible);

  // ---------- Phím ----------
  // Không bắt Enter/Space trên nút: bindKeys tự bỏ qua, nên nút đang focus bấm bằng cách thường, không bắn đôi.
  const go = (route) => (e) => {
    if (document.querySelector('dialog[open]')) return; // đang có hộp thoại
    e.preventDefault();
    navigate(route, {});
  };
  const unbind = bindKeys([
    { key: 'Enter', handler(e) { if (counts.total > 0) go('review')(e); } },
    { key: 'n', handler: go('editor') },
    { key: 'i', handler: go('import') },
    { key: 'd', handler: go('browse') },
    { key: 'c', handler: go('settings') },
  ]);

  await refresh();
  return {
    unmount() {
      alive = false;
      loadSeq++; // mọi lần tải còn dang dở sẽ bị bỏ
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisible);
      unbind();
      unmountBackupStatus();
      unmountUpdateBanner();
    },
  };
}
