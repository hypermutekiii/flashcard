// Màn hình Cài đặt (design.md mục 9.9). Thứ tự nhóm: Ôn tập, Giao diện, Backup, Lưu trữ, Nâng cao, Thông tin.
//
// Quy tắc đang giữ:
//  - Mỗi ô lưu khi rời ô hoặc bấm Enter; giá trị sai không bao giờ được lưu (settings-field.js).
//  - Chữ người dùng (tên thư mục) chỉ vào DOM qua textContent.
//  - Mount không bao giờ ném lỗi ra ngoài (router không gọi unmount nếu mount hỏng).
import { setNavBar, routeHref, navigate } from '../router.js';
import { createLargeTitle } from '../components/large-title.js';
import { mountBackupStatus, backupNow } from '../components/backup-status.js';
import { chooseBackupFolderFlow } from '../components/backup-folder-flow.js';
import { downloadFile } from '../components/download.js';
import { showToast } from '../components/toast.js';
import { exportFileName } from '../../core/backup-policy.js';
import { exportBackupText } from '../../data/restore.js';
import { getSavedFolder } from '../../data/backup-folder.js';
import { appState, appEvents } from '../../app-state.js';
import { icon } from '../icons.js';
import { segmentedControl } from '../components/segmented.js';
import { toggle } from '../components/toggle.js';
import { settingsField, checkSetting } from '../components/settings-field.js';
import { applyTheme } from '../theme.js';
import { getSettings, saveSettings, getCollection } from '../../data/meta.js';
import { parseSteps, STEPS_ERROR, SCHEMA_VERSION, normalizeSettings } from '../../core/schema.js';
import { APP_VERSION } from '../../version.js';

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function row(label, valueNode) {
  const r = el('li', 'settings__row');
  r.append(el('span', 'settings__label', label), valueNode);
  return r;
}

function toNumber(text) {
  const t = text.trim().replace(',', '.');
  return /^-?\d+(\.\d+)?$/.test(t) ? Number(t) : NaN;
}
const LOCKED_TEXT = 'Không đọc được cài đặt. Các mục ôn tập và giao diện tạm khóa; hãy tải lại trang.';
const stepsToText = (steps) => steps.join(', ');

// Nhóm có tiêu đề + khung các dòng
function makeGroup(id, title) {
  const group = el('section', 'settings__group');
  const heading = el('h2', 'settings__heading', title);
  heading.id = `settings-${id}-heading`;
  group.setAttribute('aria-labelledby', heading.id);
  group.append(heading);
  return group;
}

export async function mount(root) {
  let alive = true;
  setNavBar({ title: 'Cài đặt', back: { label: 'Trang chính', href: routeHref('home') } });

  const page = el('div', 'screen settings');
  page.append(createLargeTitle('Cài đặt'));

  // ---------- Nhóm Backup ----------
  const group = makeGroup('backup', 'Backup');

  const folderName = el('span', 'settings__value', 'Chưa chọn');
  const statusHost = el('div', 'settings__status');
  const list = el('ul', 'settings__list');
  const statusRow = el('li', 'settings__row settings__row--status');
  statusRow.append(statusHost);
  list.append(row('Thư mục', folderName), statusRow);

  const supported = typeof globalThis.showDirectoryPicker === 'function';
  const canBackup = !!appState.env?.backupSubfolder;
  const chooseBtn = el('button', '');
  chooseBtn.type = 'button';
  const nowBtn = el('button', 'primary');
  nowBtn.type = 'button';
  nowBtn.append(icon('arrow-counter-clockwise'), el('span', '', 'Backup ngay'));
  const buttons = el('div', 'settings__buttons');
  buttons.append(chooseBtn, nowBtn);

  const hint = el('p', 'settings__hint', 'Khi Edge hỏi quyền, nên chọn “Cho phép mỗi lần truy cập”.');
  // Xuất file một mình (ảnh nằm trong file) và khôi phục
  const exportBtn = el('button', '');
  exportBtn.type = 'button';
  exportBtn.append(el('span', '', 'Xuất backup (.json)'));
  const restoreBtn = el('button', '');
  restoreBtn.type = 'button';
  restoreBtn.append(el('span', '', 'Khôi phục…'));
  const dataButtons = el('div', 'settings__buttons');
  dataButtons.append(exportBtn, restoreBtn);

  group.append(list, buttons, hint, dataButtons);
  if (!supported) {
    group.append(el('p', 'settings__hint settings__hint--warn', 'Trình duyệt này không cho chọn thư mục. Hãy dùng Microsoft Edge hoặc Chrome trên máy tính.'));
  }

  // ---------- Dữ liệu cho các nhóm khác ----------
  // Đọc cài đặt hỏng thì màn hình vẫn mở (Backup, Xuất, Khôi phục vẫn dùng được), nhưng các nhóm cài đặt bị ẩn:
  // lưu dựa trên giá trị mặc định tạm sẽ ghi đè cài đặt thật của người dùng.
  let settingsOk = true;
  let settings;
  try { settings = await getSettings(); } catch (e) {
    console.error(e);
    settingsOk = false;
    settings = normalizeSettings();
  }
  const collection = await getCollection().catch(() => null);
  if (!alive) return { unmount() {} };
  const saveOne = async (partial) => {
    if (!settingsOk) throw new Error('Cài đặt chưa đọc được.');
    settings = await saveSettings(partial);
  };
  const onSaveError = (e) => showToast(`Không lưu được cài đặt: ${e?.message || 'lỗi không rõ'}`, { kind: 'danger', timeoutMs: 6000 });
  const field = (opts) => settingsField({ getSettings: () => settings, save: saveOne, onError: onSaveError, ...opts });

  // 1. Ôn tập
  const studyGroup = makeGroup('study', 'Ôn tập');
  const studyList = el('ul', 'settings__list');
  studyList.append(field({
    key: 'newCardsPerDay', label: 'Thẻ mới mỗi ngày', inputMode: 'numeric',
    toText: String, fromText: toNumber,
  }));
  studyGroup.append(studyList);

  // 2. Giao diện: đổi màu ngay, rồi mới lưu
  const themeGroup = makeGroup('theme', 'Giao diện');
  const themeList = el('ul', 'settings__list');
  const themeRow = el('li', 'settings__row');
  const themeSeg = segmentedControl({
    label: 'Giao diện',
    options: [{ value: 'auto', label: 'Tự động' }, { value: 'light', label: 'Sáng' }, { value: 'dark', label: 'Tối' }],
    value: settings.theme,
    onChange: async (theme) => {
      applyTheme(theme);
      try { await saveOne({ theme }); } catch (e) { console.error(e); onSaveError(e); }
    },
  });
  themeRow.append(el('span', 'settings__label', 'Màu giao diện'), themeSeg);
  themeList.append(themeRow);
  themeGroup.append(themeList);

  // 4. Lưu trữ bền vững
  const storageGroup = makeGroup('storage', 'Lưu trữ');
  const storageText = el('p', 'settings__hint settings__hint--plain', 'Đang kiểm tra…');
  const storageBtn = el('button', '', 'Xin lưu trữ bền vững');
  storageBtn.type = 'button';
  storageBtn.hidden = true;
  storageGroup.append(storageText, storageBtn);
  async function refreshStorage() {
    let persisted = null;
    try { persisted = await navigator.storage.persisted(); } catch { persisted = null; }
    if (!alive) return;
    const canAsk = typeof navigator.storage?.persist === 'function';
    if (persisted === true) {
      storageText.textContent = 'Lưu trữ bền vững: Đã bật';
      storageBtn.hidden = true;
    } else {
      storageText.textContent = 'Chưa bật: Edge có thể xóa dữ liệu khi máy thiếu chỗ. Hãy cài app và giữ backup.';
      storageBtn.hidden = !canAsk || persisted === null;
    }
  }
  storageBtn.addEventListener('click', async () => {
    storageBtn.disabled = true;
    try { await navigator.storage.persist(); } catch (e) { console.error(e); showToast('Không xin được lưu trữ bền vững.', { kind: 'warning' }); }
    storageBtn.disabled = false;
    refreshStorage();
  });

  // 5. Nâng cao (thu gọn sẵn)
  const advGroup = makeGroup('advanced', 'Nâng cao');
  const advToggle = el('button', 'settings__disclosure');
  advToggle.type = 'button';
  advToggle.setAttribute('aria-expanded', 'false');
  advToggle.setAttribute('aria-controls', 'settings-advanced-panel');
  advToggle.append(el('span', '', 'Cài đặt nâng cao'), icon('caret-right'));
  const advPanel = el('div', 'settings__panel');
  advPanel.id = 'settings-advanced-panel';
  advPanel.hidden = true;
  const advList = el('ul', 'settings__list');
  const stepField = (key, label) => field({
    key, label, hint: 'Cách nhau bằng dấu phẩy, ví dụ 1m, 10m (m = phút, h = giờ, d = ngày).',
    toText: stepsToText, fromText: parseSteps, errorText: STEPS_ERROR,
  });
  advList.append(
    field({ key: 'desiredRetention', label: 'Mức nhớ mong muốn', hint: 'Từ 0,70 đến 0,99. Mặc định 0,90.', inputMode: 'decimal', toText: (v) => String(v).replace('.', ','), fromText: toNumber }),
    field({ key: 'dayStartHour', label: 'Giờ bắt đầu ngày mới', hint: 'Từ 0 đến 23. Ôn lúc 2 giờ sáng vẫn tính là hôm qua nếu đặt 4.', inputMode: 'numeric', suffix: 'giờ', toText: String, fromText: toNumber }),
    stepField('learningSteps', 'Bước học'),
    stepField('relearningSteps', 'Bước học lại'),
    field({ key: 'maximumInterval', label: 'Khoảng ôn tối đa', inputMode: 'numeric', suffix: 'ngày', toText: String, fromText: toNumber }),
  );
  const fuzzRow = el('li', 'settings__row');
  const fuzzLabel = el('span', 'settings__label', 'Xáo trộn nhẹ ngày ôn');
  const fuzzSwitch = toggle({
    checked: settings.enableFuzz, label: 'Xáo trộn nhẹ ngày ôn',
    onChange: async (on) => {
      const r = checkSetting(settings, 'enableFuzz', on);
      if (r.error) return;
      try { await saveOne({ enableFuzz: on }); } catch (e) { console.error(e); fuzzSwitch.setChecked(!on); onSaveError(e); }
    },
  });
  fuzzRow.append(fuzzLabel, fuzzSwitch);
  advList.append(fuzzRow);
  advPanel.append(advList);
  advToggle.addEventListener('click', () => {
    const open = advToggle.getAttribute('aria-expanded') !== 'true';
    advToggle.setAttribute('aria-expanded', String(open));
    advPanel.hidden = !open;
  });
  advGroup.append(advToggle, advPanel);

  // 6. Thông tin
  const infoGroup = makeGroup('info', 'Thông tin');
  const infoList = el('ul', 'settings__list');
  infoList.append(
    row('Phiên bản app', el('span', 'settings__value', APP_VERSION)),
    row('Phiên bản dữ liệu', el('span', 'settings__value', String(SCHEMA_VERSION))),
    row('Mã bộ dữ liệu', el('span', 'settings__value', collection?.collectionId ? String(collection.collectionId).slice(0, 8) : 'Chưa có')),
  );
  infoGroup.append(infoList);

  if (settingsOk) {
    page.append(studyGroup, themeGroup, group, storageGroup, advGroup, infoGroup);
  } else {
    const notice = makeGroup('locked', 'Cài đặt');
    notice.append(el('p', 'settings__hint settings__hint--warn', LOCKED_TEXT));
    page.append(notice, group, storageGroup, infoGroup);
    showToast(LOCKED_TEXT, { kind: 'danger', timeoutMs: 8000 });
  }
  root.append(page);

  async function refreshFolder() {
    let handle = null;
    try { handle = await getSavedFolder(); } catch (e) { console.error(e); }
    if (!alive) return;
    folderName.textContent = handle ? handle.name : 'Chưa chọn';
    chooseBtn.textContent = handle ? 'Đổi thư mục…' : 'Chọn thư mục…';
  }

  async function guarded(button, fn) {
    if (button.disabled) return;
    button.disabled = true;
    try { await fn(); } catch (e) {
      console.error(e);
      showToast(`Không làm được: ${e?.message || 'lỗi không rõ'}`, { kind: 'danger', timeoutMs: 6000 });
    } finally { button.disabled = false; }
    refreshFolder();
  }
  chooseBtn.addEventListener('click', () => guarded(chooseBtn, chooseBackupFolderFlow));
  nowBtn.addEventListener('click', () => guarded(nowBtn, backupNow));
  exportBtn.addEventListener('click', () => guarded(exportBtn, async () => {
    try {
      downloadFile(exportFileName(new Date()), await exportBackupText());
      showToast('Đã xuất file backup. Xem thư mục Tải xuống.', { kind: 'success' });
    } catch (e) {
      console.error(e);
      showToast(`Không xuất được file backup: ${e?.message || 'lỗi không rõ'}`, { kind: 'danger', timeoutMs: 6000 });
    }
  }));
  restoreBtn.addEventListener('click', () => navigate('restore'));
  chooseBtn.disabled = !supported || !canBackup;
  nowBtn.disabled = !canBackup;

  const unmountStatus = mountBackupStatus(statusHost, { actions: false });
  appEvents.addEventListener('backup-status', refreshFolder);
  await refreshFolder();
  refreshStorage();

  return {
    unmount() {
      alive = false;
      unmountStatus();
      appEvents.removeEventListener('backup-status', refreshFolder);
    },
  };
}
