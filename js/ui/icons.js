// Biểu tượng Phosphor: <span class="icon"> tô bằng mask-image trỏ tới file svg, nên tự đổi màu theo chữ.
// Mọi tên dùng ở đây phải có cả bản thường lẫn bản đặc trong lib/phosphor/ (tests/icons.test.js kiểm tra).
export function icon(name, { fill = false, label = null } = {}) {
  const span = document.createElement('span');
  span.className = 'icon';
  const url = new URL(`../../lib/phosphor/${fill ? 'fill' : 'regular'}/${name}.svg`, import.meta.url).href;
  span.style.setProperty('--icon', `url("${url}")`);
  if (label) {
    span.setAttribute('role', 'img');
    span.setAttribute('aria-label', label);
  } else {
    span.setAttribute('aria-hidden', 'true');
  }
  return span;
}
