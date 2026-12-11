// Thanh chọn một trong vài mục (kiểu iOS). Đi bằng phím mũi tên trái/phải; Tab chỉ dừng ở mục đang chọn.
// Trả về phần tử; gọi el.setValue(v) để đổi giá trị từ code (không gọi onChange).
export function segmentedControl({ options, value, onChange, label }) {
  const root = document.createElement('div');
  root.className = 'segmented';
  root.setAttribute('role', 'radiogroup');
  if (label) root.setAttribute('aria-label', label);

  const buttons = options.map((opt) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('role', 'radio');
    b.dataset.value = opt.value;
    b.textContent = opt.label;
    return b;
  });
  root.append(...buttons);

  let current = value;
  function paint() {
    for (const b of buttons) {
      const on = b.dataset.value === String(current);
      b.setAttribute('aria-checked', String(on));
      b.tabIndex = on ? 0 : -1;
    }
  }
  function choose(v, { focus = false } = {}) {
    const changed = v !== current;
    current = v;
    paint();
    if (focus) buttons.find((b) => b.dataset.value === String(v))?.focus();
    if (changed) onChange?.(v);
  }

  root.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b) choose(options.find((o) => String(o.value) === b.dataset.value).value);
  });
  root.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    const i = options.findIndex((o) => o.value === current);
    const next = options[i + (e.key === 'ArrowRight' ? 1 : -1)];
    if (!next) return;
    e.preventDefault();
    choose(next.value, { focus: true });
  });

  root.setValue = (v) => { current = v; paint(); };
  paint();
  return root;
}
