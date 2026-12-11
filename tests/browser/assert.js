// Các hàm khẳng định tối giản cho test trong trình duyệt (không có node:assert ở đây).
function show(v) {
  try { return JSON.stringify(v); } catch { return String(v); }
}

function fail(message, detail) {
  throw new Error(detail ? `${message} (${detail})` : message);
}

export function ok(value, message = 'cần đúng (truthy)') {
  if (!value) fail(message, `nhận ${show(value)}`);
}

export function equal(actual, expected, message = 'không bằng nhau') {
  if (!Object.is(actual, expected)) fail(message, `nhận ${show(actual)}, cần ${show(expected)}`);
}

// So sánh sâu: kể cả thứ tự khóa không quan trọng, nhưng kiểu và giá trị phải khớp.
function same(a, b) {
  if (Object.is(a, b)) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const ka = Object.keys(a), kb = Object.keys(b);
  if (ka.length !== kb.length) return false;
  return ka.every((k) => Object.hasOwn(b, k) && same(a[k], b[k]));
}

export function deepEqual(actual, expected, message = 'không giống nhau') {
  if (!same(actual, expected)) fail(message, `nhận ${show(actual)}, cần ${show(expected)}`);
}

export function match(text, regex, message = 'không khớp mẫu') {
  if (!regex.test(String(text))) fail(message, `nhận ${show(text)}, mẫu ${regex}`);
}

// matcher: RegExp (thử trên câu lỗi) hoặc lớp lỗi (kiểm tra bằng instanceof). Không có thì chỉ cần ném lỗi.
function checkError(e, matcher) {
  if (matcher == null) return;
  if (matcher instanceof RegExp) match(e?.message, matcher, 'câu lỗi không khớp');
  else if (!(e instanceof matcher)) fail('sai loại lỗi', `nhận ${e?.name}: ${e?.message}`);
}

export function throws(fn, matcher) {
  try { fn(); } catch (e) { checkError(e, matcher); return; }
  fail('cần ném lỗi nhưng không có lỗi');
}

export async function rejects(promise, matcher) {
  try { await promise; } catch (e) { checkError(e, matcher); return; }
  fail('cần bị từ chối nhưng đã thành công');
}
