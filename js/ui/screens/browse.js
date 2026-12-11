// Màn hình danh sách thẻ (design.md mục 9.6): cột trái là cây thư mục và các việc quản lý thư mục,
// cột phải là ô tìm, lọc tag và danh sách ghi chú.
//
// Quy tắc đang giữ:
//  - Sau MỖI thao tác (tạo, đổi tên, chuyển, xóa thư mục; chuyển, xóa ghi chú) đọc lại decks/notes/cards
//    từ IndexedDB rồi vẽ lại. Không bao giờ sửa trạng thái trong bộ nhớ cho "khớp".
//  - Xóa thư mục còn nội dung thì luôn hỏi, nói rõ số lượng; lịch sử ôn (reviewLogs) không bị đụng tới.
//  - Chữ người dùng (tên thư mục, mặt trước, tag) chỉ vào DOM qua textContent, không qua innerHTML.
//  - Lỗi từ tầng dữ liệu hiện bằng toast đỏ, màn hình vẫn dùng được.
import { setNavBar, routeHref, navigate } from '../router.js';
import { bindKeys } from '../keys.js';
import { confirmDialog, promptDialog, openSheet } from '../components/dialog.js';
import { chooseDeck } from '../components/deck-chooser.js';
import { showToast } from '../components/toast.js';
import { createLargeTitle } from '../components/large-title.js';
import { icon } from '../icons.js';
import { filterNotes } from '../../core/browse.js';
import { collectTags, textKey } from '../../core/text.js';
import { buildDeckTree, flattenTree, subtreeIds, validateDeckName } from '../../core/deck-tree.js';
import { listDecks, createDeck, renameDeck, moveDeck, countDeckContents, deleteDeck } from '../../data/decks.js';
import { listNotes, saveNote, deleteNote } from '../../data/notes.js';
import { listCards } from '../../data/cards.js';

const STORE_KEY = 'flashcard-browse'; // chữ đang tìm và tag đang chọn, để sửa thẻ xong quay lại vẫn còn
const SEARCH_DELAY_MS = 150;
const LIMIT = 500;

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function button(label, onClick, className = '') {
  const b = el('button', className, label);
  b.type = 'button';
  b.addEventListener('click', onClick);
  return b;
}

function recall() {
  try {
    const v = JSON.parse(sessionStorage.getItem(STORE_KEY) ?? 'null');
    return { query: typeof v?.query === 'string' ? v.query : '', tag: typeof v?.tag === 'string' ? v.tag : '' };
  } catch { return { query: '', tag: '' }; }
}
function remember(query, tag) {
  try { sessionStorage.setItem(STORE_KEY, JSON.stringify({ query, tag })); } catch { /* bỏ qua */ }
}

// "2 thư mục con, 5 ghi chú và 8 thẻ"; phần nào bằng 0 thì bỏ.
function describeContents({ subdecks, notes, cards }) {
  const parts = [];
  if (subdecks) parts.push(`${subdecks} thư mục con`);
  if (notes) parts.push(`${notes} ghi chú`);
  if (cards) parts.push(`${cards} thẻ`);
  if (parts.length <= 1) return parts.join('');
  return `${parts.slice(0, -1).join(', ')} và ${parts[parts.length - 1]}`;
}

export async function mount(root, params) {
  let decks = await listDecks();
  const deckId = params.deckId ?? null;

  // Địa chỉ cũ trỏ tới thư mục đã xóa: báo rồi thay địa chỉ (không thêm một mục vào lịch sử).
  if (deckId && !decks.some((d) => d.id === deckId)) {
    showToast('Không tìm thấy thư mục này.');
    location.replace(routeHref('browse', {}));
    return {};
  }

  let notes = await listNotes();
  let cards = await listCards();
  const saved = recall();
  let query = saved.query;
  let tag = saved.tag;
  let alive = true;
  let folderSheet = null;

  setNavBar({
    title: 'Danh sách thẻ',
    back: { label: 'Trang chính', href: routeHref('home') },
    actions: [createButton()],
  });

  function createButton() {
    const a = el('a', 'nav-btn');
    a.href = routeHref('editor', {});
    a.append(icon('plus'), el('span', '', 'Tạo thẻ'));
    return a;
  }

  // ---------- Khung màn hình ----------
  const page = el('div', 'screen');
  const layout = el('div', 'browse');
  const aside = el('aside', 'browse__folders');
  aside.setAttribute('aria-label', 'Thư mục');
  const main = el('section', 'browse__main');
  main.setAttribute('aria-label', 'Danh sách ghi chú');

  const foldersBtn = el('button', 'browse__folders-btn');
  foldersBtn.type = 'button';
  foldersBtn.addEventListener('click', openFolderSheet);

  const search = el('input', 'browse__search');
  search.type = 'text';
  search.placeholder = 'Tìm, gõ không dấu cũng được';
  search.setAttribute('aria-label', 'Tìm thẻ');
  search.autocomplete = 'off';
  search.spellcheck = false;
  search.value = query;

  const tagSelect = el('select', 'browse__tag');
  tagSelect.setAttribute('aria-label', 'Lọc theo tag');

  const toolbar = el('div', 'browse__toolbar');
  toolbar.append(search, tagSelect);
  const countLine = el('p', 'browse__count');
  countLine.setAttribute('aria-live', 'polite');
  const listHost = el('div', 'browse__list-host');
  main.append(foldersBtn, toolbar, countLine, listHost);
  layout.append(aside, main);
  page.append(createLargeTitle('Danh sách thẻ'), layout);
  root.append(page);

  // ---------- Thao tác ----------
  // Chạy một thao tác dữ liệu: lỗi thì báo toast đỏ; xong (dù lỗi hay không) đọc lại từ IndexedDB.
  async function act(fn) {
    try {
      return await fn();
    } catch (err) {
      showToast(err?.message || 'Có lỗi xảy ra.', { kind: 'danger' });
    } finally {
      if (alive) await reload();
    }
    return undefined;
  }

  async function reload() {
    [decks, notes, cards] = await Promise.all([listDecks(), listNotes(), listCards()]);
    if (alive) renderAll();
  }

  const current = () => decks.find((d) => d.id === deckId) ?? null;

  function newDeck() {
    const parentId = deckId;
    return act(async () => {
      const name = await promptDialog({
        title: 'Thư mục mới', label: 'Tên thư mục', placeholder: 'Ví dụ: Trường điện từ',
        validate: (v) => validateDeckName(decks, { name: v, parentId }),
      });
      if (name == null) return;
      await createDeck({ name, parentId });
      showToast('Đã tạo thư mục', { kind: 'success' });
    });
  }

  function rename() {
    const deck = current();
    if (!deck) return undefined;
    return act(async () => {
      const name = await promptDialog({
        title: 'Đổi tên thư mục', label: 'Tên thư mục', value: deck.name,
        validate: (v) => validateDeckName(decks, { name: v, parentId: deck.parentId, exceptId: deck.id }),
      });
      if (name == null) return;
      await renameDeck(deck.id, name);
    });
  }

  function moveFolder() {
    const deck = current();
    if (!deck) return undefined;
    return act(async () => {
      const pick = await chooseDeck({
        decks, title: `Chuyển “${deck.name}” vào…`, allowRoot: true, disabledIds: subtreeIds(decks, deck.id),
      });
      if (!pick) return;
      await moveDeck(deck.id, pick.deckId);
    });
  }

  function removeFolder() {
    const deck = current();
    if (!deck) return undefined;
    let leave = false;
    const result = act(async () => {
      const counts = await countDeckContents(deck.id);
      const empty = !counts.subdecks && !counts.notes && !counts.cards;
      if (!empty) {
        const ok = await confirmDialog({
          title: `Xóa thư mục “${deck.name}”?`,
          message: `Sẽ xóa ${describeContents(counts)}. Lịch sử ôn vẫn được giữ.`,
          confirmLabel: 'Xóa', danger: true,
        });
        if (!ok) return;
      }
      // Đang đứng trong thư mục này hay thư mục con của nó thì xóa xong phải rời đi.
      leave = subtreeIds(decks, deck.id).has(deckId);
      await deleteDeck(deck.id);
      showToast('Đã xóa thư mục', { kind: 'success' });
    });
    return result.then(() => { if (leave && alive) navigate('browse', {}); });
  }

  function moveNote(note) {
    return act(async () => {
      const pick = await chooseDeck({ decks, title: 'Chuyển thẻ vào thư mục…' });
      if (!pick || pick.deckId == null) return;
      await saveNote({ ...note, deckId: pick.deckId });
      showToast('Đã chuyển thẻ', { kind: 'success' });
    });
  }

  function removeNote(note, isReverse) {
    return act(async () => {
      const ok = await confirmDialog({
        title: isReverse ? 'Xóa thẻ này (cả 2 chiều)?' : 'Xóa thẻ này?',
        message: 'Lịch sử ôn vẫn được giữ.',
        confirmLabel: 'Xóa', danger: true,
      });
      if (!ok) return;
      await deleteNote(note.id);
      showToast('Đã xóa thẻ', { kind: 'success' });
    });
  }

  // ---------- Vẽ ----------
  function buildFolders(inSheet) {
    const box = el('div', 'folders');
    const list = el('ul', 'grouped-list folders__list');
    const addRow = (label, id, depth) => {
      const li = el('li');
      const a = el('a', 'folders__row', label);
      a.href = routeHref('browse', { deckId: id });
      a.style.setProperty('--depth', String(depth));
      if ((id ?? null) === deckId) a.setAttribute('aria-current', 'page');
      if (inSheet) a.addEventListener('click', () => folderSheet?.close(null));
      li.append(a);
      list.append(li);
    };
    addRow('Tất cả thư mục', null, 0);
    for (const { deck, depth } of flattenTree(buildDeckTree(decks))) addRow(deck.name, deck.id, depth);

    // Trong bảng trượt: đóng bảng trước rồi mới chạy việc (việc nào cũng mở hộp thoại riêng).
    const wrap = (fn) => () => {
      if (!inSheet) { fn(); return; }
      const sheet = folderSheet;
      sheet.closed.then(fn); // chờ bảng đóng hẳn rồi mới mở hộp thoại tiếp, để focus không bị lạc
      sheet.close(null);
    };
    const actions = el('div', 'folders__actions');
    const specific = !!current();
    const rn = button('Đổi tên', wrap(rename)); rn.disabled = !specific;
    const mv = button('Chuyển vào…', wrap(moveFolder)); mv.disabled = !specific;
    const rm = button('Xóa', wrap(removeFolder), 'folders__danger'); rm.disabled = !specific;
    actions.append(button('Thư mục mới', wrap(newDeck)), rn, mv, rm);
    box.append(list, actions);
    return box;
  }

  function openFolderSheet() {
    const content = buildFolders(true);
    content.classList.add('folders--sheet');
    folderSheet = openSheet({ title: 'Thư mục', content, size: 'medium', onCancel: () => { folderSheet = null; } });
    folderSheet.closed.then(() => { folderSheet = null; });
  }

  function renderTagOptions() {
    const tags = collectTags(notes);
    if (tag && !tags.some((t) => textKey(t) === textKey(tag))) tag = ''; // tag không còn ai dùng
    tagSelect.replaceChildren(new Option('Mọi tag', ''));
    for (const t of tags) tagSelect.append(new Option(t, t));
    tagSelect.value = tag;
  }

  function renderList() {
    const result = filterNotes({ notes, cards, decks, deckId, tag: tag || null, query, limit: LIMIT });
    countLine.textContent = `${result.noteCount} ghi chú · ${result.cardCount} thẻ`;
    listHost.replaceChildren();

    if (result.rows.length === 0) {
      const empty = el('div', 'browse__empty');
      empty.append(el('p', '', 'Không có thẻ nào ở đây.'));
      const a = el('a', 'browse__empty-btn');
      a.href = routeHref('editor', {});
      a.textContent = 'Tạo thẻ';
      empty.append(a);
      listHost.append(empty);
      return;
    }

    const ul = el('ul', 'grouped-list browse__list');
    for (const row of result.rows) {
      const li = el('li', 'note-row');
      const link = el('a', 'note-row__main');
      link.href = routeHref('editor', { noteId: row.note.id });
      const top = el('span', 'note-row__top');
      top.append(el('span', 'note-row__front', row.preview || '(trống)'));
      if (row.isReverse) top.append(el('span', 'note-row__badge', '2 chiều'));
      link.append(top, el('span', 'note-row__path', row.deckPath));
      if (row.note.tags?.length) {
        const tags = el('span', 'note-row__tags');
        for (const t of row.note.tags) tags.append(el('span', 'note-row__tag', t));
        link.append(tags);
      }
      const side = el('div', 'note-row__actions');
      side.append(
        button('Chuyển thư mục', () => moveNote(row.note), 'note-row__btn'),
        button('Xóa', () => removeNote(row.note, row.isReverse), 'note-row__btn note-row__btn--danger'),
      );
      li.append(link, side);
      ul.append(li);
    }
    listHost.append(ul);
    if (result.truncated) listHost.append(el('p', 'browse__more', `Đang hiện ${LIMIT} thẻ đầu. Gõ để tìm thêm.`));
  }

  function renderAll() {
    const deck = current();
    foldersBtn.replaceChildren(icon('folder'), el('span', '', deck ? deck.name : 'Tất cả thư mục'));
    aside.replaceChildren(el('h2', 'browse__heading', 'Thư mục'), buildFolders(false));
    renderTagOptions();
    renderList();
  }

  // ---------- Ô tìm, tag, phím ----------
  let timer = null;
  search.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(applySearch, SEARCH_DELAY_MS);
  });
  function applySearch() {
    clearTimeout(timer);
    query = search.value;
    remember(query, tag);
    renderList();
  }
  tagSelect.addEventListener('change', () => {
    tag = tagSelect.value;
    remember(query, tag);
    renderList();
  });

  const unbind = bindKeys([
    // "/" không có allowInInput: gõ "/" trong một ô vẫn ra chữ "/".
    { key: '/', handler(e) { e.preventDefault(); search.focus(); search.select(); } },
    // Esc trong ô tìm: có chữ thì xóa chữ; ô đã trống thì thoát ô để Esc lần sau về trang chính (do router lo).
    {
      key: 'Escape', allowInInput: true,
      handler(e) {
        if (e.target !== search || document.querySelector('dialog[open]')) return;
        if (search.value) { e.preventDefault(); search.value = ''; applySearch(); } else search.blur();
      },
    },
  ]);

  renderAll();
  return {
    unmount() {
      alive = false;
      clearTimeout(timer);
      unbind();
      folderSheet?.close(null);
    },
  };
}
