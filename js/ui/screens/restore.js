// Màn hình khôi phục (design.md mục 9.7 quy tắc 10): chọn nguồn → kiểm tra → tóm tắt để xác nhận → thay dữ liệu.
//
// Quy tắc đang giữ:
//  - Kiểm tra trước, ghi sau: chọn nguồn và xem tóm tắt chỉ ĐỌC. File bị từ chối thì dữ liệu hiện tại không bị đụng tới.
//  - Trước khi thay, nếu app đang có dữ liệu thì lưu dữ liệu hiện tại ra chỗ khác; bước đó lỗi thì DỪNG, không khôi phục.
//    Không có thư mục backup thì tải file về; trang web không biết file đã về thật chưa nên phải HỎI, chưa xác nhận thì không thay gì.
//  - Câu "Dữ liệu hiện tại không bị đụng tới" chỉ được nói khi chính bước thay dữ liệu bị lỗi (bước đó hoặc xong hết, hoặc không đổi gì).
//  - File truoc-khoi-phuc-… không bao giờ bị ghi chồng (uniqueFileName).
//  - Bản thử chỉ đọc ban-that/, không bao giờ ghi vào đó (js/data/backup-folder.js chặn ở tầng ghi).
//  - Không tải lại trang sau khi khôi phục: về trang chính.
//  - Chữ từ file backup chỉ vào DOM qua textContent. Mount không bao giờ ném lỗi ra ngoài.
import { setNavBar, routeHref, navigate } from '../router.js';
import { createLargeTitle } from '../components/large-title.js';
import { confirmDialog } from '../components/dialog.js';
import { showToast } from '../components/toast.js';
import { downloadFile } from '../components/download.js';
import { applyTheme } from '../theme.js';
import { formatDateTime as formatDate } from '../format-date.js';
import { icon } from '../icons.js';
import { appState } from '../../app-state.js';
import { beforeRestoreFileName, exportFileName, uniqueFileName, sortHistoryNames } from '../../core/backup-policy.js';
import { getSavedFolder, folderPermission, requestFolderPermission, listNames } from '../../data/backup-folder.js';
import { writeSnapshot } from '../../data/backup.js';
import { readDump, isAppEmpty } from '../../data/dump.js';
import { exportBackupText, prepareFromText, prepareFromFolder, replaceAllData } from '../../data/restore.js';

const SOURCE_KEY = 'flashcard-restore-source'; // 'folder-latest': mở sẵn "bản mới nhất" (Task 27 dùng)
const ENV_LABEL = { 'ban-that': 'Bản thật', 'ban-thu': 'Bản thử' };
const COUNT_ROWS = [['decks', 'Thư mục'], ['notes', 'Ghi chú'], ['cards', 'Thẻ'], ['reviewLogs', 'Lần ôn'], ['media', 'Ảnh']];

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export async function mount(root) {
  let alive = true;
  let busy = false;
  let folder = null; // thư mục backup đã chọn (nếu có)
  const env = appState.env;
  const sub = env?.backupSubfolder ?? null;
  setNavBar({ title: 'Khôi phục', back: { label: 'Cài đặt', href: routeHref('settings') }, largeTitle: false });

  const page = el('div', 'screen restore');
  page.append(createLargeTitle('Khôi phục'));
  const body = el('div', 'restore__body');
  page.append(body);
  root.append(page);

  // ---------- Dựng các phần ----------
  function sourceRow(label, hint, onClick, { disabled = false } = {}) {
    const li = el('li', 'restore__item');
    const b = el('button', 'restore__row');
    b.type = 'button';
    b.disabled = disabled || busy;
    const text = el('span', 'restore__rowtext');
    text.append(el('span', 'restore__label', label));
    if (hint) text.append(el('span', 'restore__hint', hint));
    b.append(text, icon('caret-right'));
    b.addEventListener('click', onClick);
    li.append(b);
    return li;
  }

  function group(title, rows) {
    const section = el('section', 'restore__group');
    section.append(el('h2', 'restore__heading', title));
    const list = el('ul', 'restore__list');
    list.append(...rows);
    section.append(list);
    return section;
  }

  function backButton(label = 'Chọn nguồn khác') {
    const b = el('button', 'restore__back', label);
    b.type = 'button';
    b.addEventListener('click', showSources);
    return b;
  }

  // ---------- Màn chọn nguồn ----------
  function showSources() {
    if (!alive) return;
    const noFolder = folder === null || sub === null;
    const folderRows = (subfolder, intro) => [
      sourceRow('Bản mới nhất trong thư mục backup', intro, () => checkFolder(`${subfolder}/moi-nhat.json`), { disabled: noFolder }),
      sourceRow('Một bản trong lịch sử', 'Các bản ngày và bản “trước khi khôi phục”', () => showHistory(subfolder), { disabled: noFolder }),
    ];
    const parts = [];
    parts.push(group('Từ thư mục backup', folderRows(sub, noFolder ? 'Chưa chọn thư mục backup. Hãy chọn trong Cài đặt.' : null)));
    if (env?.kind === 'test') {
      parts.push(group('Từ bản thật (ban-that, chỉ đọc)', folderRows('ban-that', 'Chỉ đọc, không ghi gì vào ban-that')));
    }
    const input = el('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.hidden = true;
    input.addEventListener('change', () => { const f = input.files?.[0]; if (f) checkFile(f); input.value = ''; });
    parts.push(group('Từ một file', [sourceRow('Chọn file .json…', 'File xuất từ nút “Xuất backup (.json)”', () => input.click())]), input);
    body.replaceChildren(...parts);
  }

  async function showHistory(subfolder) {
    if (busy) return;
    busy = true;
    showChecking('Đang đọc danh sách…');
    try {
      await ensureReadPermission();
      const names = (await listNames(folder, env, `${subfolder}/lich-su`)).filter((n) => n.endsWith('.json'));
      busy = false;
      if (!alive) return;
      const rows = sortHistoryNames(names).map((n) => sourceRow(n.replace(/\.json$/, ''), null, () => checkFolder(`${subfolder}/lich-su/${n}`)));
      const section = rows.length
        ? group('Một bản trong lịch sử', rows)
        : el('p', 'restore__empty', 'Chưa có bản nào trong lịch sử.');
      body.replaceChildren(section, backButton());
    } catch (e) {
      busy = false;
      showRejected(`Không đọc được thư mục backup: ${e?.message || e?.name || 'lỗi không rõ'}`);
    }
  }

  function showChecking(text) {
    body.replaceChildren(el('p', 'restore__status', text));
  }

  // Edge có thể hỏi lại quyền đọc thư mục (khi chọn “Cho phép mỗi lần truy cập”); phải gọi ngay trong cú bấm.
  async function ensureReadPermission() {
    if (await folderPermission(folder) === 'granted') return;
    if (await requestFolderPermission(folder) !== 'granted') throw new Error('Edge chưa cho phép đọc thư mục backup.');
  }

  // ---------- Kiểm tra nguồn ----------
  async function runCheck(task) {
    if (busy) return;
    busy = true;
    showChecking('Đang kiểm tra file backup…');
    try {
      const prepared = await task();
      busy = false;
      if (!alive) return;
      if (prepared.ok) await showSummary(prepared);
      else showRejected(prepared.reason);
    } catch (e) {
      busy = false;
      showRejected(`Không đọc được nguồn này: ${e?.message || e?.name || 'lỗi không rõ'}`);
    }
  }

  function checkFolder(relPath) {
    return runCheck(async () => {
      await ensureReadPermission();
      return prepareFromFolder({ root: folder, env, relPath });
    });
  }

  function checkFile(file) {
    return runCheck(async () => prepareFromText(await file.text()));
  }

  function showRejected(reason) {
    if (!alive) return;
    const box = el('div', 'restore__box restore__box--danger');
    box.setAttribute('role', 'alert');
    box.append(el('p', 'restore__box-title', reason), el('p', '', 'Dữ liệu hiện tại không bị đụng tới.'));
    body.replaceChildren(box, backButton());
  }

  // ---------- Tóm tắt và xác nhận ----------
  async function showSummary(prepared) {
    const { summary, warnings } = prepared;
    let current = null;
    try { current = await readDump(); } catch (e) { console.error(e); }
    if (!alive) return;

    const parts = [];
    if (summary.environment === 'ban-thu') {
      const box = el('div', 'restore__box restore__box--danger', 'Đây là backup của BẢN THỬ, không phải dữ liệu thật.');
      box.setAttribute('role', 'alert');
      parts.push(box);
    }

    const table = el('table', 'restore__table');
    const head = el('tr');
    head.append(el('th', '', ''), el('th', '', 'Trong backup'), el('th', '', 'Hiện tại'));
    const thead = el('thead');
    thead.append(head);
    const tbody = el('tbody');
    const addRow = (label, a, b) => {
      const tr = el('tr');
      tr.append(el('th', '', label), el('td', '', a), el('td', '', b));
      tr.firstChild.scope = 'row';
      tbody.append(tr);
    };
    addRow('Ngày backup', formatDate(summary.exportedAt), '—');
    addRow('Môi trường', ENV_LABEL[summary.environment] ?? String(summary.environment), env?.kind === 'real' ? 'Bản thật' : env?.kind === 'test' ? 'Bản thử' : '—');
    for (const [key, label] of COUNT_ROWS) {
      addRow(label, String(summary.counts[key]), current ? String(current[key].length) : '—');
    }
    table.append(thead, tbody);
    parts.push(table);

    for (const w of warnings) parts.push(el('p', 'restore__warning', w));

    const error = el('p', 'restore__error');
    error.hidden = true;
    error.setAttribute('role', 'alert');
    const go = el('button', 'restore__go', 'Khôi phục');
    go.type = 'button';
    const back = el('button', 'restore__back', 'Chọn nguồn khác');
    back.type = 'button';
    back.addEventListener('click', showSources);
    const actions = el('div', 'restore__actions');
    actions.append(go, back);
    parts.push(error, actions);
    body.replaceChildren(...parts);

    go.addEventListener('click', async () => {
      if (busy) return;
      const agreed = await confirmDialog({
        title: 'Khôi phục', message: 'Thay toàn bộ dữ liệu hiện tại bằng bản backup này?', confirmLabel: 'Khôi phục', danger: true,
      });
      if (!agreed) return;
      if (summary.environment === 'ban-thu' && !await confirmDialog({
        title: 'Backup của bản thử',
        message: 'Đây là backup của BẢN THỬ, không phải dữ liệu thật. Vẫn thay toàn bộ dữ liệu hiện tại bằng nó?',
        confirmLabel: 'Vẫn khôi phục', danger: true,
      })) return;

      busy = true;
      go.disabled = true;
      back.disabled = true;
      go.textContent = 'Đang khôi phục…';
      error.hidden = true;
      // Chưa thay gì: nói lý do và cho bấm lại.
      const stopped = (message) => {
        busy = false;
        go.disabled = false;
        back.disabled = false;
        go.textContent = 'Khôi phục';
        error.textContent = message;
        error.hidden = false;
      };
      try {
        if (!await saveCurrentData()) {
          stopped('Đã dừng. Chưa khôi phục gì; dữ liệu hiện tại còn nguyên.');
          return;
        }
      } catch (e) {
        stopped(`Không lưu được dữ liệu hiện tại trước khi khôi phục (${e?.message || 'lỗi không rõ'}). Chưa khôi phục gì; dữ liệu hiện tại còn nguyên.`);
        return;
      }
      let settings;
      try {
        settings = await replaceAllData(prepared);
      } catch (e) {
        console.error(e);
        stopped(`Khôi phục không thành công (${e?.message || 'lỗi không rõ'}). Dữ liệu hiện tại không bị đụng tới.`);
        return;
      }
      // Từ đây dữ liệu ĐÃ được thay: lỗi nào cũng không được nói là chưa đụng tới. Nút Khôi phục để tắt, không cần bấm lại.
      busy = false;
      try {
        applyTheme(settings.theme);
        showToast('Đã khôi phục', { kind: 'success' });
        navigate('home');
      } catch (e) {
        console.error(e);
        back.disabled = false;
        go.textContent = 'Đã khôi phục';
        error.textContent = `Đã khôi phục xong, nhưng có lỗi khi cập nhật màn hình (${e?.message || 'lỗi không rõ'}). Hãy tải lại trang.`;
        error.hidden = false;
      }
    });
  }

  // Bước 1 của quy tắc 10: lưu dữ liệu hiện tại. Có thư mục backup và có quyền thì ghi truoc-khoi-phuc-…;
  // không thì tải file về và hỏi đã thấy file chưa. Trả về true khi đã an toàn để thay dữ liệu, false khi người dùng dừng lại.
  async function saveCurrentData() {
    if (await isAppEmpty()) return true;
    const now = new Date();
    let granted = false;
    if (folder && sub) {
      try { granted = await folderPermission(folder) === 'granted' || await requestFolderPermission(folder) === 'granted'; } catch { granted = false; }
    }
    if (granted) {
      const names = await listNames(folder, env, `${sub}/lich-su`);
      const relPath = `${sub}/` + uniqueFileName(beforeRestoreFileName(now), names);
      await writeSnapshot({ root: folder, env, relPath });
      return true;
    }
    const name = exportFileName(now);
    downloadFile(name, await exportBackupText());
    return confirmDialog({
      title: 'Đã thấy file trong thư mục Tải xuống chưa?',
      message: `App vừa tải dữ liệu hiện tại về máy, tên file: ${name}. Hãy mở thư mục Tải xuống và kiểm tra có file này rồi mới tiếp tục.`,
      confirmLabel: 'Đã có file, tiếp tục', cancelLabel: 'Dừng lại', danger: true,
    });
  }

  // ---------- Khởi động ----------
  try { folder = await getSavedFolder(); } catch (e) { console.error(e); }
  showSources();
  let preset = null;
  try { preset = sessionStorage.getItem(SOURCE_KEY); sessionStorage.removeItem(SOURCE_KEY); } catch { /* bỏ qua */ }
  if (preset === 'folder-latest' && folder && sub) checkFolder(`${sub}/moi-nhat.json`);

  return { unmount() { alive = false; } };
}
