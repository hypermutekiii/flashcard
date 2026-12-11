// Sửa mẫu lệnh thì sửa cả `docs/mau-lenh-ai.md`; test kiểm tra hai bản giống nhau.
// Mẫu được ghép từ mảng dòng để không phải lo escape; FENCE là ba dấu backtick.

const FENCE = '`'.repeat(3);

export const AI_PROMPT = [
  'Hãy tạo khoảng [SỐ THẺ] flashcard từ nội dung bài giảng ở cuối tin nhắn này.',
  'Chỉ trả về MỘT khối CSV, không viết gì thêm.',
  '',
  'Quy tắc:',
  '- Dòng đầu tiên viết đúng như sau: mat_truoc,mat_sau,chu_thich,tag',
  '- Mọi ô đều đặt trong dấu ngoặc kép. Nếu trong ô có dấu ngoặc kép thì viết thành hai dấu ("").',
  '- Mỗi thẻ hỏi đúng MỘT ý. Mặt trước là câu hỏi ngắn, mặt sau là câu trả lời ngắn gọn.',
  '- Công thức viết bằng LaTeX:',
  '  + công thức đứng riêng (một mình cả ô, hoặc nằm riêng một dòng) thì đặt trong $$...$$, ví dụ $$f_c = \\frac{1}{2\\pi RC}$$;',
  '  + công thức nằm giữa câu chữ thì đặt trong $...$, ví dụ: Biên độ giảm 3 dB tại $f = f_c$.',
  `- Code đặt trong khối ${FENCE}c ... ${FENCE} (được xuống dòng bên trong ô).`,
  '- Không dùng HTML.',
  '- chu_thich: một câu giải thích ngắn, hoặc để trống.',
  '- tag: các tag cách nhau bằng dấu phẩy, ví dụ "công thức, chương 2".',
  '- Viết bằng tiếng Việt, giữ nguyên thuật ngữ chuyên ngành.',
  '',
  'Nội dung bài giảng:',
  '[DÁN NỘI DUNG Ở ĐÂY]',
].join('\n');

// File CSV mẫu cho nút "Tải file mẫu": tiêu đề + 3 dòng (công thức, code C nhiều dòng, thẻ 2 chiều).
export const SAMPLE_CSV_ROWS = [
  ['mat_truoc', 'mat_sau', 'chu_thich', 'tag', 'thu_muc', 'kieu'],
  ['Tần số cắt của mạch RC lọc thông thấp?', '$$f_c = \\frac{1}{2\\pi RC}$$', 'Tại tần số này biên độ giảm còn 70,7%.', 'công thức, mạch điện', 'Thẻ mẫu', ''],
  ['Hàm C trả về tổng hai số nguyên?', `${FENCE}c\nint tong(int a, int b) {\n  return a + b;\n}\n${FENCE}`, '', 'code C', 'Thẻ mẫu', ''],
  ['Điện trở', 'Resistor', 'Từ vựng chuyên ngành.', 'từ vựng', 'Thẻ mẫu', '2 chiều'],
];
