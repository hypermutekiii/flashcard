// Công tắc bật/tắt (kiểu iOS). Là một <button role="switch">: Space và Enter gạt được
// (trình duyệt tự gửi "click" cho cả hai phím), Tab dừng ở đây và có vòng focus.
// Gọi el.setChecked(v) để đổi từ code (không gọi onChange).
export function toggle({ checked = false, onChange, label }) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'toggle';
  btn.setAttribute('role', 'switch');
  if (label) btn.setAttribute('aria-label', label);
  const knob = document.createElement('span');
  knob.className = 'toggle__knob';
  btn.append(knob);

  let on = !!checked;
  const paint = () => btn.setAttribute('aria-checked', String(on));
  btn.addEventListener('click', () => {
    on = !on;
    paint();
    onChange?.(on);
  });
  btn.setChecked = (v) => { on = !!v; paint(); };
  paint();
  return btn;
}
