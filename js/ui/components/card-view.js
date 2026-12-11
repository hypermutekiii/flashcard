// Vẽ một mặt thẻ. Màn hình soạn thẻ (xem trước) và màn hình ôn dùng CHUNG hàm này,
// nên cái thấy khi soạn giống hệt cái thấy khi ôn.
// Hàm đồng bộ: chỉ đọc mediaUrl(id). Nơi gọi phải `await preloadMediaUrls(findMediaIds(text))` trước.
import { getCardType } from '../../card-types/index.js';
import { renderMarkdown } from '../../core/render.js';
import { mediaUrl } from '../../data/media.js';

function block(className) {
  const div = document.createElement('div');
  div.className = className;
  return div;
}

// renderMarkdown đã chặn HTML thô, nên an toàn để gắn bằng innerHTML.
function markdownBlock(className, src) {
  const div = block(className);
  div.innerHTML = renderMarkdown(src, { mediaUrl });
  return div;
}

export function renderCardView(el, { note, template, showAnswer }) {
  el.classList.add('card-view');
  const type = getCardType(note.type);

  // Kiểu thẻ lạ (ví dụ dữ liệu từ bản app mới hơn): chỉ hiện chữ thô, không dùng Markdown.
  if (!type) {
    const raw = block('card-view__raw');
    const pre = document.createElement('pre');
    pre.textContent = ['front', 'back', 'extra']
      .map((k) => note.fields?.[k] ?? '').filter(Boolean).join('\n\n');
    const warn = document.createElement('p');
    warn.className = 'card-view__unknown';
    warn.textContent = `Kiểu thẻ lạ: ${note.type}`;
    raw.append(pre, warn);
    el.replaceChildren(raw);
    return;
  }

  const parts = [markdownBlock('card-view__question', type.question(note, template))];
  if (showAnswer) {
    const { main, extra } = type.answer(note, template);
    const rule = document.createElement('hr');
    rule.className = 'card-view__rule';
    parts.push(rule, markdownBlock('card-view__main', main));
    if (String(extra ?? '').trim() !== '') parts.push(markdownBlock('card-view__extra', extra));
  }
  el.replaceChildren(...parts);
}
