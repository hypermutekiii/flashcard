// Nhận biết app đang chạy ở đâu: bản thử (localhost), bản thật (GitHub Pages) hay không rõ.
// Logic thuần, không đụng DOM. Quy tắc quan trọng: chỉ bản thật mới có `backupSubfolder: 'ban-that'`,
// bản thử luôn là 'ban-thu', môi trường lạ thì null (không backup tự động).

const REAL_HOSTNAME = 'hypermutekiii.github.io';
const TEST_HOSTNAMES = new Set(['localhost', '127.0.0.1']);

/** @param {{hostname: string}} location @returns {{kind:'test'|'real'|'unknown', label:string|null, titlePrefix:string, backupSubfolder:'ban-thu'|'ban-that'|null}} */
export function detectEnvironment({ hostname }) {
  const host = String(hostname).toLowerCase();
  if (host === REAL_HOSTNAME) {
    return { kind: 'real', label: null, titlePrefix: '', backupSubfolder: 'ban-that' };
  }
  if (TEST_HOSTNAMES.has(host)) {
    return { kind: 'test', label: `BẢN THỬ - ${host}`, titlePrefix: '[THỬ] ', backupSubfolder: 'ban-thu' };
  }
  return { kind: 'unknown', label: 'KHÔNG RÕ MÔI TRƯỜNG', titlePrefix: '[?] ', backupSubfolder: null };
}
