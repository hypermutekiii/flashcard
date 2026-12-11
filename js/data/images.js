// Chuẩn bị ảnh trước khi lưu: thu nhỏ (cạnh dài tối đa 1600 px), đổi sang WebP, lấy SHA-256 làm id.
// Cùng nội dung WebP thì cùng id, nên dán lại một ảnh không tạo thêm bản sao (saveMedia bỏ qua id đã có).
import { fitWithin, bytesToHex } from '../core/media.js';

const MAX_EDGE = 1600;
const WEBP_QUALITY = 0.85;
const UNREADABLE = 'Không đọc được ảnh này.';

/** @returns {Promise<{id:string, blob:Blob, mime:'image/webp', width:number, height:number, bytes:number}>} */
export async function prepareImage(blob) {
  let bitmap;
  try {
    bitmap = await createImageBitmap(blob);
  } catch {
    throw new Error(UNREADABLE);
  }
  try {
    const { width, height } = fitWithin(bitmap.width, bitmap.height, MAX_EDGE);
    const canvas = new OffscreenCanvas(width, height);
    const ctx = canvas.getContext('2d');
    ctx.drawImage(bitmap, 0, 0, width, height);
    const webp = await canvas.convertToBlob({ type: 'image/webp', quality: WEBP_QUALITY });
    if (webp.type !== 'image/webp') throw new Error(UNREADABLE); // trình duyệt không xuất được WebP
    const digest = await crypto.subtle.digest('SHA-256', await webp.arrayBuffer());
    return { id: bytesToHex(new Uint8Array(digest)), blob: webp, mime: 'image/webp', width, height, bytes: webp.size };
  } catch (err) {
    throw err?.message === UNREADABLE ? err : new Error(UNREADABLE);
  } finally {
    bitmap.close();
  }
}
