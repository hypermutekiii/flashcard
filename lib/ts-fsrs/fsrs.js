// File bọc (tự viết). Bản .mjs của ts-fsrs 6.0.1 import gói khác bằng tên gói,
// nên không chạy được khi không có bước build. Bản UMD đã gộp đủ và tự gắn vào
// globalThis.FSRS; file này chỉ xuất lại object đó dưới dạng ES module.
import './index.umd.js';
const FSRS = globalThis.FSRS;
export default FSRS;
