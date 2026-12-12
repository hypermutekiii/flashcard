// Màn hình soạn thẻ (design.md mục 9.3): form bên trái, xem trước bên phải.
// `mount` là màn hình theo địa chỉ (#/the/moi, #/the/<id>); `mountEditor` là phần lõi,
// màn hình ôn (Task 18) dùng lại trong một bảng trượt.
//
// Quy tắc đang giữ:
//  - Không bao giờ làm mất chữ đã gõ: lưu lỗi thì giữ nguyên form, chỉ báo lỗi.
//  - Hỏi "Bỏ thay đổi chưa lưu?" ở MỘT chỗ duy nhất là beforeLeave (router gọi khi rời màn hình).
//  - Ảnh dán/thả/chọn xử lý lần lượt từng ảnh; ảnh lỗi chỉ báo lỗi, không bao giờ đụng tới chữ đã gõ.
//  - Ảnh còn đang xử lý là "chưa lưu": rời đi thì hỏi, lưu thì chờ ảnh chèn xong. Không bao giờ báo "Đã lưu" mà thiếu ảnh.
//  - Đóng cửa sổ hay tải lại trang khi chưa lưu thì Edge hỏi trước (beforeunload); unmount() gỡ ra để không chặn nơi khác.
//  - mountEditor không gắn phím Esc (để bảng trượt của màn hình ôn tự lo); chỉ Ctrl+Enter và Ctrl+M.
import { setNavBar, routeHref, navigate } from '../router.js';
import { bindKeys } from '../keys.js';
import { confirmDialog } from '../components/dialog.js';
import { showToast } from '../components/toast.js';
import { icon } from '../icons.js';
import { renderCardView } from '../components/card-view.js';
import { segmentedControl } from '../components/segmented.js';
import { deckPicker } from '../components/deck-picker.js';
import { tagInput } from '../components/tag-input.js';
import { CARD_TYPES, getCardType, missingRequiredFields } from '../../card-types/index.js';
import { newNote } from '../../core/notes.js';
import { parseTags, collectTags } from '../../core/text.js';
import { buildDeckTree, flattenTree } from '../../core/deck-tree.js';
import { findMediaIds, mediaMarkdown, pickPasteAction } from '../../core/media.js';
import { getNote, saveNote, listNotes } from '../../data/notes.js';
import { getCardsByNote } from '../../data/cards.js';
import { listDecks } from '../../data/decks.js';
import { preloadMediaUrls, saveMedia } from '../../data/media.js';
import { prepareImage } from '../../data/images.js';

const LAST_DECK_KEY = 'flashcard-last-deck'; // thư mục dùng lần trước, nhớ trong sessionStorage
const PREVIEW_DELAY_MS = 150;
const MISSING_TEXT = { front: 'Cần nhập mặt trước.', back: 'Cần nhập mặt sau.' };
const TYPE_LABEL = { basic: 'Cơ bản', 'basic-reverse': '2 chiều' };

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

const isField = (t) => !!t?.closest?.('input, textarea, select, [contenteditable]:not([contenteditable="false"])');

function rememberDeck(id) { try { sessionStorage.setItem(LAST_DECK_KEY, id); } catch { /* bỏ qua */ } }
function recallDeck() { try { return sessionStorage.getItem(LAST_DECK_KEY); } catch { return null; } }

// Chèn chữ vào ô đang soạn: bọc phần đang chọn bằng before/after. `select`: 'between' đặt con trỏ giữa,
// 'inner' bôi đen phần giữa để gõ đè lên.
function insertAround(textarea, before, after, { inner = '', select = 'between' } = {}) {
  if (textarea.readOnly) return; // đang chờ ảnh để lưu
  const { selectionStart: a, selectionEnd: b, value } = textarea;
  const chosen = value.slice(a, b);
  const middle = chosen || inner;
  textarea.focus();
  textarea.setRangeText(before + middle + after, a, b, 'end');
  const start = a + before.length;
  if (chosen) textarea.setSelectionRange(start + chosen.length + after.length, start + chosen.length + after.length);
  else if (select === 'inner') textarea.setSelectionRange(start, start + middle.length);
  else textarea.setSelectionRange(start, start);
  textarea.dispatchEvent(new Event('input', { bubbles: true }));
}

export async function mountEditor(root, { noteId = null, onDone } = {}) {
  const [decks, notes] = await Promise.all([listDecks(), listNotes()]);
  let oldNote = noteId ? await getNote(noteId) : null;
  root.replaceChildren();

  if (noteId && !oldNote) {
    root.append(el('p', 'screen__note', 'Không tìm thấy thẻ này. Có thể nó đã bị xóa.'));
    return { title: 'Không tìm thấy thẻ', isNew: false, readOnly: true, async beforeLeave() { return true; }, unmount() {} };
  }

  // ---------- Ghi chú có kiểu lạ: chỉ xem, không sửa ----------
  if (oldNote && !getCardType(oldNote.type)) {
    const page = el('div', 'editor-unknown');
    const view = el('div');
    renderCardView(view, { note: oldNote, template: 'forward', showAnswer: true });
    page.append(
      el('p', 'editor-unknown__note', `Kiểu thẻ lạ: ${oldNote.type}. Chỉ xem, không sửa được.`),
      view,
    );
    root.append(page);
    return { title: 'Xem thẻ', isNew: false, readOnly: true, async beforeLeave() { return true; }, unmount() {} };
  }

  const isNew = !oldNote;

  // ---------- Trạng thái ----------
  const state = {
    type: oldNote?.type ?? CARD_TYPES[0].id,
    deckId: oldNote?.deckId ?? null,
    direction: 'forward',
    fields: { front: oldNote?.fields.front ?? '', back: oldNote?.fields.back ?? '', extra: oldNote?.fields.extra ?? '' },
    tags: oldNote ? [...oldNote.tags] : [],
  };
  if (isNew) {
    const remembered = recallDeck();
    const usable = decks.filter((d) => !d.archived);
    state.deckId = usable.some((d) => d.id === remembered)
      ? remembered
      : (flattenTree(buildDeckTree(usable))[0]?.deck.id ?? null);
  }

  // ---------- Dựng giao diện ----------
  const layout = el('div', 'editor');
  const form = el('section', 'editor__form');
  form.setAttribute('aria-label', 'Soạn thẻ');
  const previewSection = el('section', 'editor__preview');
  previewSection.setAttribute('aria-labelledby', 'editor-preview-label');
  layout.append(form, previewSection);

  const textareas = {};
  const errors = {};
  function contentField(key, label, rows) {
    const wrap = el('div', 'field');
    const id = `editor-field-${key}`;
    const lab = el('label', 'field__label', label);
    lab.htmlFor = id;
    const ta = el('textarea');
    ta.id = id;
    ta.rows = rows;
    ta.value = state.fields[key];
    ta.spellcheck = false;
    const err = el('p', 'field__error');
    err.id = `${id}-error`;
    err.setAttribute('role', 'alert');
    err.hidden = true;
    ta.addEventListener('input', () => {
      state.fields[key] = ta.value;
      clearError(key);
      schedulePreview();
    });
    ta.addEventListener('focus', () => { lastTextarea = ta; });
    // Chỉ ba ô nội dung nhận ảnh (ô tag và thư mục thì không).
    ta.addEventListener('paste', (e) => {
      const files = imageFiles(e.clipboardData?.files);
      const action = pickPasteAction({ types: [...(e.clipboardData?.types ?? [])], hasImageFile: files.length > 0 });
      if (action !== 'image') return; // dán chữ: để trình duyệt tự dán
      e.preventDefault();
      addImages(files, ta);
    });
    ta.addEventListener('dragover', (e) => { e.preventDefault(); });
    ta.addEventListener('drop', (e) => {
      e.preventDefault(); // không để trang chuyển sang file vừa thả
      addImages(imageFiles(e.dataTransfer?.files), ta); // file không phải ảnh: bỏ qua, không báo lỗi
    });
    wrap.append(lab, ta, err);
    textareas[key] = ta;
    errors[key] = err;
    return wrap;
  }
  function showError(key, message) {
    errors[key].textContent = message;
    errors[key].hidden = false;
    textareas[key].setAttribute('aria-invalid', 'true');
    textareas[key].setAttribute('aria-describedby', errors[key].id);
  }
  function clearError(key) {
    errors[key].hidden = true;
    textareas[key].removeAttribute('aria-invalid');
    textareas[key].removeAttribute('aria-describedby');
  }
  let lastTextarea = null;

  // Thứ tự trong DOM = thứ tự Tab: Mặt trước, Mặt sau, Chú thích, Tag, Thư mục, Kiểu.
  // Nhóm Thư mục/Kiểu được CSS đẩy lên đầu form cho giống bản vẽ (xem css/editor.css, `order`).
  const contentGroup = el('div', 'form-group');
  contentGroup.append(contentField('front', 'Mặt trước', 2), contentField('back', 'Mặt sau', 2));

  // Chú thích thu gọn khi trống, bấm "Chú thích" để mở
  const extraWrap = el('div', 'field field--extra');
  const extraToggle = el('button', 'field__toggle');
  extraToggle.type = 'button';
  extraToggle.append(icon('caret-down'), el('span', null, 'Chú thích'));
  const extraBody = contentField('extra', 'Chú thích', 5);
  extraBody.classList.add('field--bare');
  textareas.extra.setAttribute('aria-label', 'Chú thích');
  extraBody.querySelector('label').classList.add('visually-hidden');
  function setExtraOpen(open) {
    extraBody.hidden = !open;
    extraToggle.setAttribute('aria-expanded', String(open));
    extraToggle.classList.toggle('is-collapsed', !open);
  }
  extraToggle.addEventListener('click', () => {
    setExtraOpen(extraBody.hidden);
    if (!extraBody.hidden) textareas.extra.focus();
  });
  extraWrap.append(extraToggle, extraBody);
  contentGroup.append(extraWrap);
  setExtraOpen(state.fields.extra.trim() !== '');

  const tags = tagInput({
    value: state.tags,
    suggestions: collectTags(notes),
    onChange: (v) => { state.tags = v; },
  });
  const tagRow = el('div', 'form-row form-row--tags');
  const tagLabel = el('span', 'form-row__label', 'Tag');
  tagRow.append(tagLabel, tags);
  const tagGroup = el('div', 'form-group');
  tagGroup.append(tagRow);

  const picker = deckPicker({
    decks, value: state.deckId,
    onChange: (id) => { state.deckId = id; if (id) rememberDeck(id); },
  });
  const deckRow = el('div', 'form-row');
  const deckLabel = el('span', 'form-row__label', 'Thư mục');
  deckRow.append(deckLabel, picker, Object.assign(icon('caret-down'), { className: 'icon form-row__chev' }));
  const typeSeg = segmentedControl({
    options: CARD_TYPES.map((t) => ({ value: t.id, label: TYPE_LABEL[t.id] ?? t.name })),
    value: state.type,
    label: 'Kiểu thẻ',
    onChange: (v) => {
      state.type = v;
      if (!getCardType(v).templates.includes(state.direction)) state.direction = 'forward';
      syncDirection();
      schedulePreview();
    },
  });
  const typeRow = el('div', 'form-row');
  typeRow.append(el('span', 'form-row__label', 'Kiểu'), typeSeg);
  const metaGroup = el('div', 'form-group form-group--meta');
  metaGroup.append(deckRow, typeRow);

  // Thanh công cụ chèn
  const toolbar = el('div', 'insert-bar');
  toolbar.setAttribute('role', 'toolbar');
  toolbar.setAttribute('aria-label', 'Chèn vào nội dung');
  const toolButton = (iconName, text, hint) => {
    const b = el('button', 'btn-tinted');
    b.type = 'button';
    b.append(icon(iconName), el('span', null, text));
    if (hint) b.append(el('kbd', null, hint));
    return b;
  };
  const mathBtn = toolButton('function', 'Công thức', 'Ctrl+M');
  const codeBtn = toolButton('code', 'Code');
  const imageBtn = toolButton('image', 'Ảnh');
  const imageInput = el('input');
  imageInput.type = 'file';
  imageInput.accept = 'image/*';
  imageInput.multiple = true;
  imageInput.hidden = true;
  imageInput.tabIndex = -1;
  const imageStatus = el('p', 'insert-bar__hint', 'Đang xử lý ảnh…');
  imageStatus.setAttribute('role', 'status');
  imageStatus.hidden = true;
  toolbar.append(mathBtn, codeBtn, imageBtn, imageInput, imageStatus);

  const saveBtn = el('button', 'primary editor__save');
  saveBtn.type = 'button';
  saveBtn.append(el('span', null, isNew ? 'Lưu và tạo thẻ tiếp' : 'Lưu'), el('kbd', null, 'Ctrl+Enter'));
  const actions = el('div', 'editor__actions');
  actions.append(saveBtn);

  form.append(contentGroup, tagGroup, metaGroup, toolbar, actions);

  // Xem trước
  const previewHead = el('div', 'preview-head');
  const previewTitle = el('h2', null, 'Xem trước');
  previewTitle.id = 'editor-preview-label';
  const dirSeg = segmentedControl({
    options: [{ value: 'forward', label: 'Chiều xuôi' }, { value: 'reverse', label: 'Chiều ngược' }],
    value: state.direction,
    label: 'Chiều của thẻ',
    onChange: (v) => { state.direction = v; schedulePreview(0); },
  });
  previewHead.append(previewTitle, dirSeg);
  const previewCard = el('article', 'editor__card');
  const previewEmpty = el('p', 'editor__empty', 'Gõ mặt trước và mặt sau, thẻ sẽ hiện ở đây đúng như lúc ôn.');
  previewSection.append(previewHead, previewEmpty, previewCard);

  function syncDirection() {
    const two = getCardType(state.type).templates.length > 1;
    dirSeg.hidden = !two;
    dirSeg.setValue(state.direction);
  }
  syncDirection();

  // ---------- Xem trước: chờ 150 ms sau lần gõ cuối ----------
  let previewTimer = null;
  let previewSeq = 0;
  function schedulePreview(delay = PREVIEW_DELAY_MS) {
    clearTimeout(previewTimer);
    previewTimer = setTimeout(updatePreview, delay);
  }
  async function updatePreview() {
    const seq = ++previewSeq;
    const { front, back, extra } = state.fields;
    const empty = [front, back, extra].every((t) => t.trim() === '');
    previewEmpty.hidden = !empty;
    previewCard.hidden = empty;
    if (empty) return;
    // Nạp ảnh lỗi thì vẫn hiện xem trước: ảnh thiếu chỉ hiện là ảnh thiếu.
    try { await preloadMediaUrls(findMediaIds(`${front}\n${back}\n${extra}`)); } catch { /* bỏ qua */ }
    if (seq !== previewSeq || !previewCard.isConnected) return; // có lần gõ mới hơn, bỏ lần này
    renderCardView(previewCard, {
      note: { type: state.type, fields: { ...state.fields } },
      template: state.direction,
      showAnswer: true,
    });
  }

  // ---------- Thay đổi chưa lưu ----------
  // Tạo mới: chỉ nội dung tính là "chưa lưu" (thư mục, kiểu, tag được giữ giữa các thẻ).
  // Sửa: so cả kiểu, thư mục và tag với lúc mở.
  function signature() {
    const content = [state.fields.front, state.fields.back, state.fields.extra];
    if (isNew) return JSON.stringify([content, tags.pending().trim()]);
    return JSON.stringify([content, state.type, state.deckId, parseTags([...state.tags, ...tags.pending().split(',')]).sort()]);
  }
  let cleanSignature = signature();
  const isDirty = () => imageWorker !== null || signature() !== cleanSignature;

  // ---------- Lưu ----------
  let saving = false;
  let closed = false; // đã unmount

  // Chờ hàng đợi ảnh trống; ảnh thêm vào trong lúc chờ cũng được chờ. Ba ô nhập bị khóa để chữ gõ cho thẻ kế không
  // lọt vào thẻ đang lưu. Trả về false nếu có ảnh không chèn được (processOne đã báo lỗi).
  async function waitForImages() {
    if (!imageWorker) return true;
    let allInserted = true;
    const boxes = Object.values(textareas);
    for (const box of boxes) box.readOnly = true;
    try {
      while (imageWorker) if (!await imageWorker) allInserted = false;
    } finally {
      for (const box of boxes) box.readOnly = false;
    }
    return allInserted;
  }

  async function save() {
    if (saving) return null;
    saving = true;
    // Lỗi lúc lưu: giữ nguyên mọi thứ đã gõ, chỉ báo
    const showSaveError = (err) => showToast(err?.message ?? 'Không lưu được thẻ.', { kind: 'danger', timeoutMs: 8000 });
    try {
      // Ảnh lỗi thì không lưu thẻ thiếu ảnh; người dùng đã rời màn hình ("Bỏ thay đổi") trong lúc chờ thì cũng không lưu.
      if (!await waitForImages() || closed) return null;
      tags.commit();
      const type = getCardType(state.type);
      const missing = missingRequiredFields(type, state.fields);
      for (const key of ['front', 'back']) clearError(key);
      if (missing.length) {
        for (const key of missing) showError(key, MISSING_TEXT[key] ?? 'Cần nhập nội dung.');
        textareas[missing[0]].focus();
        return null;
      }
      if (!state.deckId) {
        showToast('Hãy chọn thư mục trước khi lưu.', { kind: 'warning' });
        picker.focus();
        return null;
      }
      // Đổi sang kiểu ít chiều hơn: hỏi trước khi bỏ thẻ (lịch sử ôn của thẻ đó vẫn được giữ)
      // Đọc thẻ hiện có NGAY LÚC LƯU (không dùng danh sách lúc mở): trình soạn thẻ có thể còn mở sau một lần lưu,
      // và lần lưu trước có thể đã tạo thêm thẻ chiều ngược.
      let existingCards = [];
      try {
        if (oldNote) existingCards = await getCardsByNote(oldNote.id);
      } catch (err) {
        showSaveError(err);
        return null;
      }
      if (existingCards.some((c) => !type.templates.includes(c.template))) {
        const ok = await confirmDialog({
          title: 'Bỏ thẻ chiều ngược?',
          message: 'Lịch sử ôn của nó vẫn được giữ.',
          confirmLabel: 'Bỏ thẻ', danger: true,
        });
        if (!ok) return null;
      }
      const now = new Date().toISOString();
      const draft = isNew
        ? newNote({ type: state.type, deckId: state.deckId, tags: state.tags, fields: state.fields }, now)
        : { ...oldNote, type: state.type, deckId: state.deckId, tags: parseTags(state.tags), fields: { ...state.fields } };
      // Chụp lại nội dung đang lưu: chữ gõ thêm trong lúc lưu không được xóa nhầm.
      const snapshot = { ...state.fields };
      let result;
      try {
        result = await saveNote(draft);
      } catch (err) {
        showSaveError(err);
        return null;
      }
      rememberDeck(result.note.deckId);
      showToast('Đã lưu thẻ', { kind: 'success' });
      if (isNew) {
        for (const key of ['front', 'back', 'extra']) {
          if (state.fields[key] !== snapshot[key]) continue; // đã gõ thêm: giữ nguyên
          state.fields[key] = ''; textareas[key].value = ''; clearError(key);
        }
        setExtraOpen(state.fields.extra.trim() !== '');
        updatePreview();
        textareas.front.focus();
        cleanSignature = signature();
      } else {
        oldNote = result.note; // lần lưu sau dựa trên bản vừa lưu
        cleanSignature = signature();
      }
      onDone?.(result.note);
      return result.note;
    } finally {
      saving = false;
    }
  }
  saveBtn.addEventListener('click', save);

  // ---------- Thanh công cụ ----------
  const target = () => lastTextarea ?? textareas.front;
  function insertMath() {
    // "$ $" với phần giữa được bôi đen: gõ là thay luôn khoảng trắng (quy tắc Pandoc không nhận "$ x $")
    insertAround(target(), '$', '$', { inner: ' ', select: 'inner' });
  }
  function insertCode() {
    const ta = target();
    const atLineStart = ta.selectionStart === 0 || ta.value[ta.selectionStart - 1] === '\n';
    insertAround(ta, `${atLineStart ? '' : '\n'}\`\`\`c\n`, '\n```\n', { inner: '' });
  }
  mathBtn.addEventListener('click', insertMath);
  codeBtn.addEventListener('click', insertCode);

  // ---------- Ảnh: dán, thả, chọn file ----------
  const imageFiles = (list) => [...(list ?? [])].filter((f) => f.type.startsWith('image/'));
  const imageQueue = [];
  let imageWorker = null; // lời hứa của lần xử lý đang chạy: xong thì cho biết mọi ảnh có chèn được không. Không chạy: null.

  // Chèn tại con trỏ HIỆN TẠI (lúc chèn, không phải lúc bắt đầu xử lý): người dùng có thể đã gõ tiếp.
  function insertImageMarkdown(ta, id) {
    const { selectionStart: a, selectionEnd: b, value } = ta;
    const before = a === 0 || value[a - 1] === '\n' ? '' : '\n';
    const after = b >= value.length || value[b] === '\n' ? '' : '\n';
    ta.setRangeText(before + mediaMarkdown(id) + after, a, b, 'end');
    ta.dispatchEvent(new Event('input', { bubbles: true })); // cập nhật state, xem trước và cờ "chưa lưu"
  }

  // Trả về false nếu ảnh không đọc hay không lưu được (đã báo lỗi).
  async function processOne({ file, ta }) {
    try {
      const image = await prepareImage(file);
      await saveMedia({ ...image, createdAt: new Date().toISOString() });
      try { await preloadMediaUrls([image.id]); } catch { /* xem trước tự thử lại */ }
      if (ta.isConnected) insertImageMarkdown(ta, image.id);
      return true;
    } catch (err) {
      showToast(err?.message ?? 'Không chèn được ảnh này.', { kind: 'danger' });
      return false;
    }
  }

  // Xử lý lần lượt từng ảnh theo thứ tự; "Đang xử lý ảnh…" hiện một lần cho tới khi hết hàng đợi.
  function addImages(files, ta) {
    if (!files.length) return;
    for (const file of files) imageQueue.push({ file, ta });
    imageStatus.hidden = false;
    imageWorker ??= (async () => {
      let allInserted = true;
      while (imageQueue.length) if (!await processOne(imageQueue.shift())) allInserted = false;
      imageStatus.hidden = true;
      imageWorker = null;
      return allInserted;
    })();
  }

  imageBtn.addEventListener('click', () => imageInput.click());
  imageInput.addEventListener('change', () => {
    addImages(imageFiles(imageInput.files), target());
    imageInput.value = '';
  });

  // Thả nhầm file ra ngoài ô nội dung không được làm trang chuyển sang file đó.
  const stopStrayDrop = (e) => { if (e.dataTransfer?.types?.includes('Files')) e.preventDefault(); };
  window.addEventListener('dragover', stopStrayDrop);
  window.addEventListener('drop', stopStrayDrop);

  // Đóng cửa sổ, Ctrl+R, Ctrl+W khi chưa lưu: để Edge hỏi trước (câu hỏi do Edge viết, trang không đổi được).
  const askBeforeUnload = (e) => { if (isDirty()) e.preventDefault(); };
  window.addEventListener('beforeunload', askBeforeUnload);

  // Chỉ nhận phím khi sự kiện xảy ra trong chính màn hình soạn thẻ: phím trong hộp thoại khác
  // (ví dụ hộp "Thư mục mới…") không được lưu thẻ. Không dùng "có dialog đang mở" vì màn hình ôn
  // gắn trình soạn thẻ trong một <dialog>.
  const unbind = bindKeys([
    { key: 'Enter', ctrl: true, allowInInput: true, allowOnControls: true, handler(e) { if (!root.contains(e.target)) return; e.preventDefault(); save(); } },
    { key: 'm', ctrl: true, allowInInput: true, handler(e) { if (!root.contains(e.target)) return; e.preventDefault(); insertMath(); } },
  ]);

  root.append(layout);
  updatePreview();
  textareas.front.focus();
  // Chưa có thư mục nào: mở ngay hộp "Thư mục mới…"
  if (isNew && state.deckId == null) picker.openNew();

  return {
    title: isNew ? 'Thẻ mới' : 'Sửa thẻ',
    isNew,
    readOnly: false,
    save,
    isDirty,
    async beforeLeave() {
      if (!isDirty()) return true;
      return confirmDialog({
        title: 'Bỏ thay đổi chưa lưu?',
        message: 'Những gì bạn vừa gõ sẽ mất.',
        confirmLabel: 'Bỏ thay đổi', cancelLabel: 'Ở lại', danger: true,
      });
    },
    unmount() {
      closed = true;
      unbind();
      window.removeEventListener('beforeunload', askBeforeUnload);
      window.removeEventListener('dragover', stopStrayDrop);
      window.removeEventListener('drop', stopStrayDrop);
      clearTimeout(previewTimer);
      previewSeq++;
    },
  };
}

// ---------- Màn hình theo địa chỉ ----------
export async function mount(root, { noteId = null } = {}) {
  setNavBar({
    title: noteId ? 'Sửa thẻ' : 'Thẻ mới',
    back: { label: 'Trang chính', href: routeHref('home') },
    largeTitle: false,
  });
  const page = el('div', 'screen');
  root.append(page);

  const editor = await mountEditor(page, {
    noteId,
    onDone() {
      if (noteId) goBack(); // sửa xong thì quay về màn hình trước; tạo mới thì ở lại để gõ thẻ tiếp
    },
  });
  if (editor.title) setNavBar({ title: editor.title, back: { label: 'Trang chính', href: routeHref('home') }, largeTitle: false });

  // Esc trong ô nhập: router không bắt được (nó bỏ qua phím trong ô nhập), nên màn hình tự bắt.
  // Chỉ ĐI về trang chính; câu hỏi "Bỏ thay đổi chưa lưu?" do beforeLeave hỏi, nên không bao giờ hỏi hai lần.
  // Ngoài ô nhập thì router lo.
  const unbindEsc = bindKeys([{
    key: 'Escape',
    allowInInput: true,
    handler(e) {
      if (document.querySelector('dialog[open]')) return;
      if (!isField(e.target)) return;
      e.preventDefault();
      navigate('home');
    },
  }]);

  return {
    beforeLeave: () => editor.beforeLeave(),
    unmount() { unbindEsc(); editor.unmount(); },
  };
}

// Về màn hình trước; mở thẳng địa chỉ (không có màn hình trước trong app) thì về trang chính.
function goBack() {
  const canGoBack = globalThis.navigation?.canGoBack ?? history.length > 1;
  if (canGoBack) history.back(); else navigate('home');
}
