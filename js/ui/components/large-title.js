// Tiêu đề lớn nằm trong nội dung màn hình; khi cuộn, thanh điều hướng hiện tiêu đề nhỏ thay cho nó
// (CSS scroll-driven animation trong css/components.css, theo dõi phần tử .large-title này).
export function createLargeTitle(text) {
  const wrap = document.createElement('div');
  wrap.className = 'large-title';
  const h1 = document.createElement('h1');
  h1.textContent = text;
  wrap.append(h1);
  return wrap;
}
