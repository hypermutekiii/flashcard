// Màn hình nhập CSV (design.md mục 9.4): dán hoặc chọn file, xem trước mọi dòng, nhập, hoàn tác.
//
// Quy tắc đang giữ:
//  - Nhập và hoàn tác mỗi lần là MỘT giao dịch (data/import.js); màn hình này không ghi gì ở chỗ khác.
//  - Ngay trước khi nhập, đọc lại thư mục và ghi chú rồi phân tích lại: bản xem trước có thể đã cũ.
//  - Chống bấm nhập hai lần: cờ `busy`, cả nút lẫn Ctrl+Enter đều kiểm tra.
//  - Chữ người dùng vào DOM qua textContent; chỉ renderMarkdown (đã chặn HTML thô) mới gắn bằng innerHTML.
//  - Không hỏi "bỏ thay đổi?" khi rời: chữ đã dán có thể dán lại từ AI.
//  - Mount không bao giờ ném lỗi (router không gọi unmount nếu mount hỏng): lỗi thì hiện "Thử lại".
import { setNavBar, routeHref, navigate } from '../router.js';
import { bindKeys } from '../keys.js';
import { confirmDialog } from '../components/dialog.js';
import { showToast } from '../components/toast.js';
import { segmentedControl } from '../components/segmented.js';
import { deckPicker } from '../components/deck-picker.js';
import { downloadFile } from '../components/download.js';
import { icon } from '../icons.js';
import { decodeUtf8, toCsv } from '../../core/csv.js';
import { analyzeCsv, buildImportPlan, formatImportSummary } from '../../core/csv-import.js';
import { AI_PROMPT, SAMPLE_CSV_ROWS } from '../../core/ai-prompt.js';
import { renderMarkdown } from '../../core/render.js';
import { buildDeckTree, flattenTree, deckPath } from '../../core/deck-tree.js';
import { listDecks } from '../../data/decks.js';
import { listNotes } from '../../data/notes.js';
import { importNotes, undoImport } from '../../data/import.js';

const LAST_DECK_KEY = 'flashcard-last-deck'; // cùng khóa với màn hình soạn thẻ
const ANALYZE_DELAY_MS = 300;
const TYPE_LABEL = { basic: 'Cơ bản', 'basic-reverse': '2 chiều' };

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function button(label, { iconName, primary = false, tinted = false } = {}) {
  const b = el('button', [primary ? 'primary' : '', tinted ? 'btn-tinted' : ''].filter(Boolean).join(' '));
  b.type = 'button';
  if (iconName) b.append(icon(iconName));
  b.append(el('span', '', label));
  return b;
}

function recallDeck() { try { return sessionStorage.getItem(LAST_DECK_KEY); } catch { return null; } }
function rememberDeck(id) { try { sessionStorage.setItem(LAST_DECK_KEY, id); } catch { /* bỏ qua */ } }

function pickDefaultDeck(decks) {
  const usable = decks.filter((d) => !d.archived);
  const remembered = recallDeck();
  if (usable.some((d) => d.id === remembered)) return remembered;
  return flattenTree(buildDeckTree(usable))[0]?.deck.id ?? null;
}

function renderMd(host, text) {
  host.innerHTML = renderMarkdown(text); // an toàn: renderMarkdown thoát HTML thô
}

export async function mount(root) {
  setNavBar({ title: 'Nhập CSV', back: { label: 'Trang chính', href: routeHref('home') }, largeTitle: false });
  const page = el('div', 'screen import-page');
  root.append(page);

  const state = {
    mode: 'paste', text: '', fileName: '', deckId: null, type: 'basic', includeDuplicates: false,
    decks: [], notes: [], analysis: null, plan: null,
    view: 'form', result: null, busy: false,
  };
  let alive = true;
  let timer = null;
  let seq = 0;
  let ui = null; // các phần tử của form, để cập nhật mà không dựng lại (giữ focus)

  const dialogOpen = () => !!document.querySelector('dialog[open]');

  // ---------- Phân tích ----------
  function analyzeNow() {
    state.analysis = analyzeCsv({
      text: state.text, defaultDeckId: state.deckId, defaultType: state.type, decks: state.decks, notes: state.notes,
    });
    state.plan = buildImportPlan(state.analysis, {
      decks: state.decks, includeDuplicates: state.includeDuplicates,
      importId: 'xem-truoc', nowIso: new Date().toISOString(),
    });
  }

  function scheduleAnalyze() {
    clearTimeout(timer);
    timer = setTimeout(() => { analyzeNow(); paintPreview(); }, ANALYZE_DELAY_MS);
  }

  async function reloadData() {
    const [decks, notes] = await Promise.all([listDecks(), listNotes()]);
    state.decks = decks;
    state.notes = notes;
  }

  // ---------- Xem trước ----------
  function rowFolder(row) {
    if (row.deckId) return deckPath(state.decks, row.deckId);
    if (row.deckParts) return `${row.deckParts.join(' > ')} (mới)`;
    return 'Chưa có thư mục';
  }

  function previewRow(row) {
    const li = el('li', `prow prow--${row.status}`);
    const head = el('div', 'prow__head');
    head.append(el('span', 'prow__index', `Dòng ${row.index}`));
    if (row.status === 'error') head.append(el('span', 'chip chip--error', 'Lỗi'));
    if (row.status === 'duplicate') head.append(el('span', 'chip chip--dup', 'Trùng'));
    if (row.mathErrors.length > 0) head.append(el('span', 'chip chip--warn', 'Công thức lỗi'));
    const cards = el('div', 'prow__cards');
    const front = el('div', 'card-view prow__side');
    const back = el('div', 'card-view prow__side');
    renderMd(front, row.front);
    // Chú thích vẽ riêng như lúc ôn: gộp vào mặt sau thì công thức đứng một mình trong ô không còn hiện to nữa
    renderMd(back, row.back);
    if (row.extra) {
      const extra = el('div', 'card-view__extra');
      renderMd(extra, row.extra);
      back.append(extra);
    }
    cards.append(front, back);
    const meta = el('p', 'prow__meta');
    meta.append(
      icon('folder'), el('span', '', rowFolder(row)),
      el('span', 'prow__dot', '·'), el('span', '', TYPE_LABEL[row.type] ?? row.type),
    );
    if (row.tags.length) meta.append(el('span', 'prow__dot', '·'), el('span', '', row.tags.map((t) => `#${t}`).join(' ')));
    li.append(head, cards, meta);
    for (const message of row.errors) li.append(el('p', 'prow__msg prow__msg--error', message));
    for (const m of row.mathErrors) li.append(el('p', 'prow__msg prow__msg--warn', `Công thức lỗi: ${m.tex}`));
    return li;
  }

  function paintPreview() {
    if (!alive || state.view !== 'form') return;
    const { analysis, plan } = state;
    const n = plan.notes.length;
    ui.summary.textContent = state.text.trim() === '' ? '' : formatImportSummary({
      toImport: n, duplicates: analysis.summary.duplicates, includeDuplicates: state.includeDuplicates,
      errors: analysis.summary.errors, mathWarnings: analysis.summary.mathWarnings, newDecks: plan.decksToCreate.length,
    });
    ui.warnings.replaceChildren(...analysis.warnings.map((w) => el('p', 'import__warning', w)));
    ui.dupRow.hidden = analysis.summary.duplicates === 0;
    ui.list.replaceChildren(...analysis.rows.map(previewRow));
    ui.importBtn.firstChild.nextSibling.textContent = `Nhập ${n} thẻ`;
    ui.importBtn.disabled = n === 0 || state.busy;
  }

  // ---------- Form ----------
  function buildForm() {
    state.view = 'form';
    const form = el('div', 'import__form');

    // Dán / Chọn file
    const mode = segmentedControl({
      label: 'Cách đưa CSV vào', value: state.mode,
      options: [{ value: 'paste', label: 'Dán nội dung' }, { value: 'file', label: 'Chọn file' }],
      onChange(v) { state.mode = v; paintMode(); },
    });
    const pasteBox = el('div', 'import__box');
    const area = el('textarea', 'import__text');
    area.placeholder = 'Dán CSV vào đây';
    area.setAttribute('aria-label', 'Nội dung CSV');
    area.spellcheck = false;
    area.value = state.text;
    area.addEventListener('input', () => { state.text = area.value; scheduleAnalyze(); });
    pasteBox.append(area);

    const fileBox = el('div', 'import__box import__file');
    const fileBtn = button('Chọn file .csv', { iconName: 'file-csv', tinted: true });
    const fileInput = el('input');
    fileInput.type = 'file';
    fileInput.accept = '.csv,text/csv';
    fileInput.hidden = true;
    const fileName = el('span', 'import__filename');
    const fileError = el('p', 'import__error');
    fileError.setAttribute('role', 'alert');
    fileBtn.addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', async () => {
      const file = fileInput.files[0];
      fileInput.value = '';
      if (!file) return;
      fileError.textContent = '';
      try {
        state.text = decodeUtf8(new Uint8Array(await file.arrayBuffer()));
        state.fileName = file.name;
        fileName.textContent = file.name;
        area.value = state.text;
        analyzeNow();
        paintPreview();
      } catch (err) {
        // Bỏ luôn nội dung cũ: không để nút "Nhập" còn bấm được với thẻ của file trước ngay dưới câu báo lỗi
        clearTimeout(timer);
        state.text = '';
        state.fileName = '';
        fileName.textContent = '';
        area.value = '';
        analyzeNow();
        paintPreview();
        fileError.textContent = err.message; // CSV_NOT_UTF8 hoặc lỗi đọc file
      }
    });
    fileBox.append(fileBtn, fileInput, fileName, fileError);
    fileName.textContent = state.fileName;

    function paintMode() {
      pasteBox.hidden = state.mode !== 'paste';
      fileBox.hidden = state.mode !== 'file';
    }

    // Mặc định thư mục và kiểu
    const group = el('div', 'form-group');
    const deckRow = el('div', 'form-row');
    deckRow.append(el('span', 'form-row__label', 'Thư mục mặc định'), deckPicker({
      decks: state.decks, value: state.deckId, label: 'Thư mục mặc định',
      async onChange(id) {
        state.deckId = id; rememberDeck(id);
        try { await reloadData(); } catch { /* giữ danh sách cũ */ }
        analyzeNow(); paintPreview();
      },
    }));
    const typeRow = el('div', 'form-row');
    typeRow.append(el('span', 'form-row__label', 'Kiểu mặc định'), segmentedControl({
      label: 'Kiểu mặc định', value: state.type,
      options: [{ value: 'basic', label: 'Cơ bản' }, { value: 'basic-reverse', label: '2 chiều' }],
      onChange(v) { state.type = v; analyzeNow(); paintPreview(); },
    }));
    group.append(deckRow, typeRow);

    // Nút phụ
    const tools = el('div', 'import__tools');
    const copyBtn = button('Chép mẫu lệnh cho AI', { iconName: 'code', tinted: true });
    copyBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(AI_PROMPT);
        showToast('Đã chép mẫu lệnh. Dán vào khung chat của AI cùng bài giảng.', { kind: 'success' });
      } catch {
        showToast('Không chép được vào bộ nhớ tạm. Hãy thử lại.', { kind: 'danger' });
      }
    });
    const sampleBtn = button('Tải file CSV mẫu', { iconName: 'file-csv', tinted: true });
    sampleBtn.addEventListener('click', () => downloadFile('the-mau.csv', toCsv(SAMPLE_CSV_ROWS, { bom: true }), 'text/csv'));
    tools.append(copyBtn, sampleBtn);

    // Tóm tắt, cảnh báo, ô "vẫn nhập trùng", nút Nhập
    const summary = el('p', 'import__summary');
    summary.setAttribute('role', 'status');
    const warnings = el('div', 'import__warnings');
    const dupRow = el('label', 'import__dup');
    const dupBox = el('input');
    dupBox.type = 'checkbox';
    dupBox.checked = state.includeDuplicates;
    dupBox.addEventListener('change', () => { state.includeDuplicates = dupBox.checked; analyzeNow(); paintPreview(); });
    dupRow.append(dupBox, el('span', '', 'Vẫn nhập các dòng trùng'));
    dupRow.hidden = true;
    const importBtn = button('Nhập 0 thẻ', { iconName: 'check-circle', primary: true });
    importBtn.append(el('kbd', '', 'Ctrl+Enter'));
    importBtn.classList.add('import__go');
    importBtn.disabled = true;
    importBtn.addEventListener('click', doImport);

    const list = el('ol', 'import__list');
    list.setAttribute('aria-label', 'Xem trước');
    const previewHead = el('h2', 'import__heading', 'Xem trước');

    form.append(mode, pasteBox, fileBox, group, tools, summary, warnings, dupRow, importBtn, previewHead, list);
    page.replaceChildren(form);
    ui = { area, summary, warnings, dupRow, importBtn, list };
    paintMode();
    analyzeNow();
    paintPreview();
    area.focus();
  }

  // ---------- Nhập ----------
  async function doImport() {
    if (state.busy || state.view !== 'form' || dialogOpen()) return;
    if (!state.plan) return; // màn hình mở lỗi, chưa có form
    clearTimeout(timer);
    analyzeNow(); // vừa dán xong chưa hết 300 ms chờ thì kế hoạch còn là của nội dung cũ
    if (state.plan.notes.length === 0) { paintPreview(); return; }
    state.busy = true;
    ui.importBtn.disabled = true;
    try {
      // Đọc lại dữ liệu rồi phân tích lại: thẻ có thể vừa thêm từ nơi khác
      await reloadData();
      analyzeNow();
      const importId = crypto.randomUUID();
      const plan = buildImportPlan(state.analysis, {
        decks: state.decks, includeDuplicates: state.includeDuplicates, importId, nowIso: new Date().toISOString(),
      });
      if (plan.notes.length === 0) {
        paintPreview();
        showToast('Không còn thẻ nào để nhập.', { kind: 'warning' });
        return;
      }
      await importNotes(plan);
      state.result = { count: plan.notes.length, newDecks: plan.decksToCreate.length, importId, createdDeckIds: plan.decksToCreate.map((d) => d.id) };
      showResult();
    } catch (err) {
      showToast(`Không nhập được: ${err.message}`, { kind: 'danger' });
      if (alive && state.view === 'form') paintPreview();
    } finally {
      state.busy = false;
      if (alive && state.view === 'form') paintPreview();
    }
  }

  // ---------- Màn hình kết quả ----------
  function showResult() {
    state.view = 'result';
    const { count, newDecks } = state.result;
    const box = el('section', 'import__result');
    box.append(icon('check-circle', { fill: true }));
    box.append(el('h2', 'import__result-title', `Đã nhập ${count} thẻ${newDecks > 0 ? ` và tạo ${newDecks} thư mục mới` : ''}`));
    const actions = el('div', 'import__result-actions');
    const home = button('Về trang chính', { primary: true });
    home.append(el('kbd', '', 'Enter'));
    home.addEventListener('click', () => navigate('home'));
    const undo = button('Hoàn tác lần nhập này', { iconName: 'arrow-counter-clockwise' });
    undo.addEventListener('click', () => doUndo(undo));
    actions.append(home, undo);
    box.append(actions);
    page.replaceChildren(box);
    home.focus();
  }

  async function doUndo(undoBtn) {
    if (state.busy) return;
    const ok = await confirmDialog({
      title: 'Hoàn tác lần nhập này?',
      message: `Xóa ${state.result.count} thẻ vừa nhập${state.result.newDecks > 0 ? ' và các thư mục mới tạo' : ''}. Chỉ làm được khi chưa thẻ nào được ôn.`,
      confirmLabel: 'Hoàn tác', cancelLabel: 'Giữ lại', danger: true,
    });
    if (!ok || !alive) return;
    state.busy = true;
    undoBtn.disabled = true;
    try {
      await undoImport({ importId: state.result.importId, createdDeckIds: state.result.createdDeckIds });
      showToast('Đã hoàn tác lần nhập', { kind: 'success' });
      state.result = null;
      await reloadData();
      if (!state.decks.some((d) => d.id === state.deckId)) state.deckId = pickDefaultDeck(state.decks);
      if (alive) buildForm(); // về form, chữ đã dán vẫn còn
    } catch (err) {
      showToast(err.message, { kind: 'danger' });
      undoBtn.disabled = false;
    } finally {
      state.busy = false;
    }
  }

  // ---------- Khởi động (không bao giờ ném lỗi) ----------
  async function init() {
    const mySeq = ++seq;
    try {
      await reloadData();
      if (!alive || mySeq !== seq) return;
      if (!state.decks.some((d) => d.id === state.deckId)) state.deckId = pickDefaultDeck(state.decks);
      buildForm();
    } catch (err) {
      if (!alive) return;
      const box = el('div', 'import__fail');
      box.append(el('p', 'import__error', `Không mở được màn hình nhập: ${err.message}`));
      const retry = button('Thử lại', { primary: true });
      retry.addEventListener('click', init);
      box.append(retry);
      page.replaceChildren(box);
    }
  }
  await init();

  const unbind = bindKeys([
    { key: 'Enter', ctrl: true, allowInInput: true, allowOnControls: true,
      handler(e) { if (dialogOpen() || state.view !== 'form') return; e.preventDefault(); doImport(); } },
    // Esc trong ô dán chỉ rời ô; Esc lần hai do router xử lý (về trang chính)
    { key: 'Escape', allowInInput: true,
      handler(e) { if (!dialogOpen() && e.target === ui?.area) { e.preventDefault(); ui.area.blur(); } } },
    { key: 'Enter',
      handler(e) { if (state.view !== 'result' || dialogOpen()) return; e.preventDefault(); navigate('home'); } },
  ]);

  return {
    unmount() {
      alive = false;
      clearTimeout(timer);
      seq++;
      unbind();
    },
  };
}
