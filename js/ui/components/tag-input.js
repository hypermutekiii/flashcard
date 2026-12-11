// Ô nhập tag: Enter hoặc dấu phẩy thì thêm; Backspace ở ô trống thì bỏ tag cuối; gợi ý bằng <datalist>.
// Phần tử trả về có thêm: getValue(), setValue(tags), commit() (thêm chữ đang gõ dở), pending() (chữ đang gõ dở).
import { parseTags } from '../../core/text.js';
import { icon } from '../icons.js';

let seq = 0;

export function tagInput({ value = [], suggestions = [], onChange }) {
  let tags = parseTags(value);
  const root = document.createElement('div');
  root.className = 'tag-input';

  const list = document.createElement('span');
  list.className = 'tag-input__list';
  const input = document.createElement('input');
  input.type = 'text';
  input.className = 'tag-input__field';
  input.placeholder = 'Thêm tag…';
  input.autocomplete = 'off';
  input.spellcheck = false;
  input.setAttribute('aria-label', 'Thêm tag');
  const listId = `tag-suggest-${++seq}`;
  input.setAttribute('list', listId);
  const datalist = document.createElement('datalist');
  datalist.id = listId;
  for (const s of suggestions) {
    const o = document.createElement('option');
    o.value = s;
    datalist.append(o);
  }
  root.append(list, input, datalist);

  function paint() {
    list.replaceChildren(...tags.map((t) => {
      const chip = document.createElement('span');
      chip.className = 'tag';
      const text = document.createElement('span');
      text.textContent = t;
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'tag__remove';
      remove.setAttribute('aria-label', `Bỏ tag ${t}`);
      remove.append(icon('x'));
      remove.addEventListener('click', () => { set(tags.filter((x) => x !== t)); input.focus(); });
      chip.append(text, remove);
      return chip;
    }));
  }
  function set(next, { silent = false } = {}) {
    tags = parseTags(next);
    paint();
    if (!silent) onChange?.([...tags]);
  }
  function commit() {
    const text = input.value;
    input.value = '';
    if (text.trim() !== '') set([...tags, ...text.split(',')]);
  }

  input.addEventListener('keydown', (e) => {
    if (e.isComposing) return; // bộ gõ tiếng Việt đang ghép chữ
    if (e.key === 'Enter' && !e.ctrlKey && !e.metaKey) { e.preventDefault(); commit(); }
    else if (e.key === ',') { e.preventDefault(); commit(); }
    else if (e.key === 'Backspace' && input.value === '' && tags.length) set(tags.slice(0, -1));
  });
  input.addEventListener('input', () => { if (input.value.includes(',')) commit(); }); // dán nhiều tag một lúc

  root.getValue = () => [...tags];
  root.setValue = (v) => set(v, { silent: true });
  root.commit = commit;
  root.pending = () => input.value;
  root.focusInput = () => input.focus();
  paint();
  return root;
}
