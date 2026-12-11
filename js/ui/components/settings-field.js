// Một ô cài đặt trong màn hình Cài đặt: lưu khi rời ô hoặc bấm Enter.
// Quy tắc: giá trị sai KHÔNG BAO GIỜ được lưu; câu báo hiện ngay dưới ô.
import { normalizeSettings, validateSettings } from '../../core/schema.js';

let seq = 0;

// Bước kiểm tra chung cho cả ô và công tắc: trả { error } hoặc { ok: true, changed }.
export function checkSetting(current, key, value) {
  const errors = validateSettings(normalizeSettings({ ...current, [key]: value }));
  if (errors[key]) return { error: errors[key] };
  return { ok: true, changed: JSON.stringify(current[key]) !== JSON.stringify(value) };
}

// getSettings(): cài đặt hiện tại. save(partial): lưu (ném lỗi nếu hỏng).
// toText(value): giá trị -> chữ trong ô. fromText(text): chữ -> giá trị, hoặc null nếu sai dạng.
export function settingsField({ key, label, hint, suffix, inputMode, toText, fromText, errorText, getSettings, save, onError }) {
  const id = `setting-${key}-${++seq}`;
  const li = document.createElement('li');
  li.className = 'settings__row settings__row--field';

  const lab = document.createElement('label');
  lab.className = 'settings__label';
  lab.htmlFor = id;
  lab.textContent = label;

  const input = document.createElement('input');
  input.id = id;
  input.type = 'text';
  input.className = 'settings__input';
  if (inputMode) input.inputMode = inputMode;
  input.autocomplete = 'off';
  input.value = toText(getSettings()[key]);

  const msg = document.createElement('p');
  msg.className = 'settings__msg';
  msg.id = `${id}-msg`;
  msg.setAttribute('role', 'status');

  const note = document.createElement('p');
  note.className = 'settings__note';
  if (hint) note.textContent = hint;

  const wrap = document.createElement('span');
  wrap.className = 'settings__control';
  wrap.append(input);
  if (suffix) {
    const s = document.createElement('span');
    s.className = 'settings__suffix';
    s.textContent = suffix;
    wrap.append(s);
  }
  li.append(lab, wrap);
  if (hint) li.append(note);
  li.append(msg);

  function showError(text) {
    msg.textContent = text;
    msg.classList.add('settings__msg--error');
    input.setAttribute('aria-invalid', 'true');
    input.setAttribute('aria-describedby', msg.id);
  }
  function clearError() {
    input.removeAttribute('aria-invalid');
    input.removeAttribute('aria-describedby');
    msg.classList.remove('settings__msg--error');
    msg.textContent = '';
  }

  let saving = false;
  async function commit() {
    if (saving) return;
    const value = fromText(input.value);
    const result = value === null ? { error: errorText } : checkSetting(getSettings(), key, value);
    if (result.error) { showError(result.error); return; }
    clearError();
    if (!result.changed) { input.value = toText(getSettings()[key]); return; }
    saving = true;
    try {
      await save({ [key]: value });
      input.value = toText(getSettings()[key]);
      msg.textContent = 'Đã lưu';
    } catch (e) {
      console.error(e);
      onError?.(e);
    } finally { saving = false; }
  }
  input.addEventListener('blur', commit);
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); commit(); } });
  input.addEventListener('input', () => { if (msg.textContent === 'Đã lưu') msg.textContent = ''; });
  return li;
}
