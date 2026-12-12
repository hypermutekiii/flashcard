// Đăng ký service worker (design.md mục 6.6) và báo khi có bản mới.
//
// Quy tắc đang giữ:
//  - Bản thử (localhost) mặc định KHÔNG đăng ký, và gỡ service worker + cache cũ, để code mới luôn được nạp từ máy chủ.
//    Muốn thử offline trên localhost thì mở với ?sw=1.
//  - Không bao giờ tự tải lại trang. Bản mới chỉ báo qua onUpdateReady(applyUpdate); chỉ nút "Cập nhật" gọi applyUpdate.
//  - Lỗi đăng ký chỉ ghi console.warn, không chặn app khởi động.
//  - Tin nhắn { type: 'SKIP_WAITING' } KHÔNG BAO GIỜ đổi tên: trang của bản này sẽ gửi nó cho sw.js của bản SAU
//    (tests/sw.test.js giữ quy tắc này ở cả hai phía).
const UPDATE_CHECK_MS = 60 * 60 * 1000; // kiểm tra bản mới khi cửa sổ được focus, tối đa mỗi giờ một lần
const SW_URL = new URL('../../sw.js', import.meta.url); // luôn trỏ về thư mục gốc của app, dù trang đang ở đâu

async function removeOldWorkers() {
  for (const reg of await navigator.serviceWorker.getRegistrations()) await reg.unregister();
  for (const name of await caches.keys()) if (name.startsWith('flashcard-')) await caches.delete(name);
}

export async function registerServiceWorker({ env, onUpdateReady }) {
  if (!('serviceWorker' in navigator)) return;
  try {
    if (env?.kind === 'test' && !new URLSearchParams(location.search).has('sw')) {
      await removeOldWorkers();
      return;
    }
    const reg = await navigator.serviceWorker.register(SW_URL);
    let notified = false;
    const notify = () => {
      if (notified) return;
      notified = true;
      onUpdateReady(applyUpdate);
    };
    // Chỉ coi là "bản mới" khi trang đã được một worker điều khiển; lần cài đầu tiên thì không có gì để cập nhật.
    const check = () => { if (reg.waiting && navigator.serviceWorker.controller) notify(); };
    check();
    reg.addEventListener('updatefound', () => {
      const worker = reg.installing;
      worker?.addEventListener('statechange', () => { if (worker.state === 'installed') check(); });
    });
    let lastCheck = Date.now();
    window.addEventListener('focus', () => {
      if (Date.now() - lastCheck < UPDATE_CHECK_MS) return;
      lastCheck = Date.now();
      reg.update().catch((e) => console.warn('Không kiểm tra được bản mới:', e));
    });

    // Chỉ gọi từ nút "Cập nhật" (người dùng chủ động, nên được tải lại trang)
    function applyUpdate() {
      // reg là đối tượng sống: waiting tự về null khi bản mới đã chạy
      if (reg.waiting) {
        navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true });
        reg.waiting.postMessage({ type: 'SKIP_WAITING' });
      } else {
        location.reload(); // bản mới đã được kích hoạt ở nơi khác
      }
    }
  } catch (e) {
    console.warn('Không đăng ký được service worker:', e);
  }
}
