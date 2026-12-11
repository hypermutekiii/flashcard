// Chọn thư mục: liệt kê theo cây, ghi đường dẫn đầy đủ; mục cuối "＋ Thư mục mới…" mở hộp nhập đường dẫn.
// Phần tử trả về là <select>, thêm: setValue(id), getValue(), openNew().
import { listDecks, ensureDeckPath } from '../../data/decks.js';
import { buildDeckTree, flattenTree, deckPath, parseDeckPath } from '../../core/deck-tree.js';
import { promptDialog } from './dialog.js';
import { showToast } from './toast.js';

const NEW = '__new__';

export function deckPicker({ decks, value, onChange, label = 'Thư mục' }) {
  const select = document.createElement('select');
  select.className = 'deck-picker';
  select.setAttribute('aria-label', label);
  let all = decks;
  let current = value ?? null;

  function paint() {
    // Thư mục đã lưu trữ ẩn khỏi danh sách, trừ khi ghi chú đang nằm trong đó
    const visible = all.filter((d) => !d.archived || d.id === current);
    const options = flattenTree(buildDeckTree(visible)).map(({ deck }) => {
      const o = document.createElement('option');
      o.value = deck.id;
      o.textContent = deckPath(all, deck.id);
      return o;
    });
    if (current == null) {
      const o = document.createElement('option');
      o.value = '';
      o.textContent = 'Chọn thư mục…';
      o.disabled = true;
      options.unshift(o);
    }
    const add = document.createElement('option');
    add.value = NEW;
    add.textContent = '＋ Thư mục mới…';
    select.replaceChildren(...options, add);
    select.value = current ?? '';
  }

  // Hỏi đường dẫn rồi tạo phần còn thiếu. Lỗi thì báo và hỏi lại với chữ đã gõ, không mất công người dùng.
  async function openNew() {
    let text = '';
    for (;;) {
      const answer = await promptDialog({
        title: 'Thư mục mới',
        label: 'Đường dẫn, ngăn cấp bằng dấu >',
        value: text,
        placeholder: 'Kỳ 20261 > Mạch điện tử',
        validate: (v) => (parseDeckPath(v).length ? null : 'Cần nhập tên thư mục.'),
      });
      if (answer == null) break;
      text = answer;
      try {
        const id = await ensureDeckPath(parseDeckPath(answer));
        all = await listDecks();
        current = id;
        paint();
        onChange?.(id);
        return;
      } catch (err) {
        showToast(err.message, { kind: 'danger' });
      }
    }
    paint(); // hủy: trả ô chọn về thư mục cũ
  }

  select.addEventListener('change', () => {
    if (select.value === NEW) { openNew(); return; }
    current = select.value;
    onChange?.(current);
  });

  select.setValue = (id) => { current = id ?? null; paint(); };
  select.getValue = () => current;
  select.openNew = openNew;
  paint();
  return select;
}
