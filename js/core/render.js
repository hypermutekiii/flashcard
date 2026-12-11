// Hiển thị nội dung thẻ (design.md mục 9.3). Logic thuần, không đụng DOM.
// Kết quả của renderMarkdown được gắn bằng innerHTML, nên phải an toàn:
// không HTML thô, link chỉ http/https, ảnh chỉ media:<id>.
import katex from '../../lib/katex/katex.esm.js';
import { Marked } from '../../lib/marked/marked.esm.js';
import hljs from '../../lib/highlight/core.min.js';
import c from '../../lib/highlight/languages/c.min.js';
import cpp from '../../lib/highlight/languages/cpp.min.js';

hljs.registerLanguage('c', c);
hljs.registerLanguage('cpp', cpp);

// Chỗ giữ công thức dùng hai ký tự vùng riêng của Unicode: người dùng gần như
// không bao giờ gõ chúng, và marked giữ nguyên chúng. Để không ai giả mạo được
// chỗ giữ, ta xóa hai ký tự này khỏi nguồn trước khi tìm công thức.
const OPEN = '\uE000';
const CLOSE = '\uE001';
const PLACEHOLDER = /\uE000(\d+)\uE001/g;
const STRAY = /[\uE000\uE001]/g;

export function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

const isSpace = (ch) => ch === undefined || /\s/.test(ch);

// Độ dài cụm ký tự `ch` liên tiếp bắt đầu tại i.
function runLength(s, i, ch) {
  let n = 0;
  while (s[i + n] === ch) n++;
  return n;
}

/**
 * Thay mỗi công thức bằng chỗ giữ, quét chuỗi một lần.
 * Bỏ qua khối code rào, code trong dòng và `\$` (marked sẽ đổi `\$` thành `$`).
 */
export function extractMath(src) {
  const s = String(src).replace(STRAY, '');
  const math = [];
  let out = '';
  let i = 0;
  const put = (tex, display) => {
    out += OPEN + math.length + CLOSE;
    math.push({ tex, display });
  };

  while (i < s.length) {
    const atLineStart = i === 0 || s[i - 1] === '\n';
    const ch = s[i];

    // Khối code rào: từ dòng mở tới dòng đóng cùng loại.
    if (atLineStart) {
      const m = /^ {0,3}(`{3,}|~{3,})/.exec(s.slice(i, i + 200));
      if (m) {
        const fence = m[1];
        const re = new RegExp('(^|\\n) {0,3}' + (fence[0] === '`' ? '`' : '~') + '{' + fence.length + ',}[ \\t]*(?=\\n|$)', 'g');
        re.lastIndex = i + m[0].length;
        const close = re.exec(s);
        const end = close ? close.index + close[0].length : s.length;
        out += s.slice(i, end);
        i = end;
        continue;
      }
    }

    // Code trong dòng: từ cụm backtick tới cụm có cùng số dấu.
    if (ch === '`') {
      const n = runLength(s, i, '`');
      let j = i + n;
      let end = -1;
      while (j < s.length) {
        if (s[j] === '`') {
          const k = runLength(s, j, '`');
          if (k === n) { end = j + k; break; }
          j += k;
        } else j++;
      }
      if (end === -1) end = i + n; // không có cụm đóng: chỉ là dấu backtick thường
      out += s.slice(i, end);
      i = end;
      continue;
    }

    // Dấu gạch chéo ngược: giữ nguyên cùng ký tự theo sau (kể cả `\$`).
    if (ch === '\\') {
      out += s.slice(i, i + 2);
      i += 2;
      continue;
    }

    if (ch === '$') {
      // $$…$$ : công thức riêng dòng, được xuống dòng bên trong.
      if (s[i + 1] === '$') {
        const end = s.indexOf('$$', i + 2);
        if (end > i + 2) {
          put(s.slice(i + 2, end), true);
          i = end + 2;
        } else {
          out += '$$';
          i += 2;
        }
        continue;
      }
      // $…$ : quy tắc Pandoc.
      if (!isSpace(s[i + 1])) {
        let j = i + 1;
        let found = -1;
        while (j < s.length && s[j] !== '\n') {
          if (s[j] === '\\') { j += 2; continue; }
          if (s[j] === '$' && !isSpace(s[j - 1]) && !/[0-9]/.test(s[j + 1] ?? '')) { found = j; break; }
          j++;
        }
        if (found > i + 1) {
          put(s.slice(i + 1, found), false);
          i = found + 1;
          continue;
        }
      }
      out += '$'; // không tìm được $ đóng: chữ thường
      i++;
      continue;
    }

    out += ch;
    i++;
  }
  return { text: out, math };
}

/**
 * Như extractMath, thêm một quy tắc cho cả ô (mặt trước, mặt sau, chú thích):
 * ô chỉ có đúng một công thức `$...$` (không tính khoảng trắng) thì hiện như
 * `$$...$$`. Công thức đứng một mình mà hiện kiểu trong dòng thì phân số bị
 * thu nhỏ, khó đọc (design.md mục 9.3). Hiển thị và kiểm tra lỗi cùng dùng hàm
 * này, để công thức nào hiện được thì cũng không bị báo lỗi, và ngược lại.
 */
function extractCellMath(src) {
  const { text, math } = extractMath(src);
  if (math.length === 1 && text.replace(PLACEHOLDER, '').trim() === '') {
    return { text, math: [{ ...math[0], display: true }] };
  }
  return { text, math };
}

/** Các công thức KaTeX không hiểu (để báo khi lưu ghi chú). */
export function findMathErrors(src) {
  const errors = [];
  for (const { tex, display } of extractCellMath(src).math) {
    try {
      katex.renderToString(tex, { displayMode: display, throwOnError: true });
    } catch (e) {
      if (e instanceof katex.ParseError) errors.push({ tex, message: e.message });
    }
  }
  return errors;
}

const SAFE_LANG = /^[A-Za-z0-9+#-]+$/;

function renderCode({ text, lang }) {
  const name = (lang || '').trim().split(/\s+/)[0];
  const cls = name && SAFE_LANG.test(name) ? ' language-' + name : '';
  const body = name && hljs.getLanguage(name)
    ? hljs.highlight(text, { language: name, ignoreIllegals: true }).value
    : escapeHtml(text);
  return `<pre><code class="hljs${cls}">${body}</code></pre>\n`;
}

/** Tạo marked riêng cho từng lần gọi vì mediaUrl khác nhau. */
function makeMarked(mediaUrl) {
  const marked = new Marked({ gfm: true, breaks: true });
  marked.use({
    renderer: {
      // HTML thô hiện như chữ thường.
      html: ({ text }) => escapeHtml(text),
      // Chỉ http/https mới là link; link khác (javascript:, data:…) chỉ còn chữ.
      // href có chỗ giữ công thức cũng bỏ, để công thức không lọt vào thuộc tính.
      link({ href, tokens }) {
        const inner = this.parser.parseInline(tokens);
        if (!/^https?:\/\//i.test(href) || /[\uE000\uE001]/.test(href)) return inner;
        return `<a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer">${inner}</a>`;
      },
      // Chỉ ảnh media:<id> (ảnh lưu trong máy) mới thành <img>.
      image({ href, text }) {
        const m = /^media:([0-9a-f]{64})$/.exec(href);
        if (!m) return escapeHtml(`![${text.replace(STRAY, '')}](${href})`);
        const url = mediaUrl(m[1]);
        if (url == null) return '<span class="media-missing">[thiếu ảnh]</span>';
        return `<img src="${escapeHtml(url)}" alt="${escapeHtml(text.replace(STRAY, ''))}">`;
      },
      code: renderCode,
    },
  });
  return marked;
}

export function renderMarkdown(src, { mediaUrl = () => null } = {}) {
  const { text, math } = extractCellMath(src);
  const html = makeMarked(mediaUrl).parse(text);
  return html.replace(PLACEHOLDER, (whole, n) => {
    const item = math[Number(n)];
    if (!item) return whole; // số ngoài phạm vi: để nguyên
    return katex.renderToString(item.tex, { displayMode: item.display, throwOnError: false });
  });
}
