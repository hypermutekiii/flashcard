# Mẫu lệnh cho AI

Cách dùng:

1. Chép toàn bộ khối lệnh bên dưới (nút "Chép mẫu lệnh" trong màn hình "Nhập CSV" cũng làm việc này).
2. Dán vào khung chat của AI, thay `[SỐ THẺ]` và dán bài giảng vào chỗ `[DÁN NỘI DUNG Ở ĐÂY]`.
3. AI sẽ trả về một khối CSV. Bấm nút chép của AI.
4. Mở màn hình "Nhập CSV" trong app và dán vào.

Nếu bạn sửa mẫu lệnh, sửa cả `js/core/ai-prompt.js`; test kiểm tra hai bản giống nhau.

````
Hãy tạo khoảng [SỐ THẺ] flashcard từ nội dung bài giảng ở cuối tin nhắn này.
Chỉ trả về MỘT khối CSV, không viết gì thêm.

Quy tắc:
- Dòng đầu tiên viết đúng như sau: mat_truoc,mat_sau,chu_thich,tag
- Mọi ô đều đặt trong dấu ngoặc kép. Nếu trong ô có dấu ngoặc kép thì viết thành hai dấu ("").
- Mỗi thẻ hỏi đúng MỘT ý. Mặt trước là câu hỏi ngắn, mặt sau là câu trả lời ngắn gọn.
- Công thức viết bằng LaTeX:
  + công thức đứng riêng (một mình cả ô, hoặc nằm riêng một dòng) thì đặt trong $$...$$, ví dụ $$f_c = \frac{1}{2\pi RC}$$;
  + công thức nằm giữa câu chữ thì đặt trong $...$, ví dụ: Biên độ giảm 3 dB tại $f = f_c$.
- Code đặt trong khối ```c ... ``` (được xuống dòng bên trong ô).
- Không dùng HTML.
- chu_thich: một câu giải thích ngắn, hoặc để trống.
- tag: các tag cách nhau bằng dấu phẩy, ví dụ "công thức, chương 2".
- Viết bằng tiếng Việt, giữ nguyên thuật ngữ chuyên ngành.

Nội dung bài giảng:
[DÁN NỘI DUNG Ở ĐÂY]
````
