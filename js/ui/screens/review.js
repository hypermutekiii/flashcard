// Màn hình ôn (design.md mục 9.4-9.5): #/on-tap và #/on-tap/<deckId>. Màn hình chủ dự án dùng nhiều nhất.
//
// Quy tắc đang giữ:
//  - Phiên (core/review-session.js) KHÔNG ghi gì; màn hình này ghi bằng recordReview / undoReview.
//  - Mỗi lần chấm: session.rate -> await recordReview -> thẻ tiếp. Trong lúc ghi (và lúc đọc lại dữ liệu)
//    `busy` = true: bốn nút, phím 1-4, Space, Enter, Ctrl+Z, E đều khóa, nên không bao giờ chấm hai lần.
//  - Ghi lỗi (ví dụ thẻ vừa bị xóa) thì session.undo() trong bộ nhớ (chưa ghi gì nên KHÔNG gọi undoReview).
//  - Phím tự lặp bị bindKeys bỏ qua; Space/Enter không bắt khi đang ở nút, để nút tự bấm (không bắn đôi).
//  - Mở bảng sửa thẻ thì gỡ mọi phím của màn hình ôn; đóng bảng thì gắn lại.
//  - appState.isReviewing = true suốt phiên: app không tự tải lại khi đang ôn.
//  - 'review-ended' phát đúng một lần mỗi phiên (lúc hiện tóm tắt hoặc lúc rời màn hình), chỉ khi đã chấm >= 1 thẻ.
import { setNavBar, routeHref, navigate } from '../router.js';
import { bindKeys } from '../keys.js';
import { openSheet } from '../components/dialog.js';
import { showToast } from '../components/toast.js';
import { renderCardView } from '../components/card-view.js';
import { icon } from '../icons.js';
import { mountEditor } from './editor.js';
import { appState, appEvents } from '../../app-state.js';
import { buildQueue } from '../../core/queue.js';
import { createReviewSession } from '../../core/review-session.js';
import { createScheduler, dayStart, nextDayStart, formatInterval } from '../../core/scheduler.js';
import { findMediaIds } from '../../core/media.js';
import { getSettings } from '../../data/meta.js';
import { listCards, getCard, getCardsByNote } from '../../data/cards.js';
import { listNotes, getNote } from '../../data/notes.js';
import { listDecks } from '../../data/decks.js';
import { listReviewLogsSince, recordReview, undoReview } from '../../data/review-logs.js';
import { preloadMediaUrls } from '../../data/media.js';

const GRADES = [
  { rating: 1, className: 'again', label: 'Quên', english: 'Again' },
  { rating: 2, className: 'hard', label: 'Khó', english: 'Hard' },
  { rating: 3, className: 'good', label: 'Nhớ', english: 'Good' },
  { rating: 4, className: 'easy', label: 'Dễ', english: 'Easy' },
];

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

// "HH:mm" theo giờ máy, 24 giờ
function formatClock(iso) {
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

// Mọi ảnh trong ba ô của ghi chú (mặt hỏi lẫn mặt đáp), để lật thẻ không phải chờ tải thêm
function noteMediaIds(note) {
  const f = note.fields ?? {};
  return findMediaIds([f.front, f.back, f.extra].filter(Boolean).join('\n'));
}

export async function mount(root, { deckId = null } = {}) {
  const decks = await listDecks();
  const deck = deckId ? decks.find((d) => d.id === deckId) : null;
  // Địa chỉ cũ trỏ tới thư mục đã xóa: báo rồi thay địa chỉ (không thêm một mục vào lịch sử)
  if (deckId && !deck) {
    showToast('Không tìm thấy thư mục này.');
    location.replace(routeHref('review', {}));
    return {};
  }

  // ---------- Trạng thái ----------
  let alive = true;
  let busy = true;            // true khi đang đọc/ghi dữ liệu hoặc vẽ thẻ: khóa mọi thao tác
  let session = null;
  let scheduler = null;
  let notesById = new Map();
  let sessionCards = [];      // thẻ của phiên lúc nạp (để biết thẻ nào của ghi chú đã bị xóa khi sửa)
  let currentNote = null;
  let phase = 'question';     // pha đang HIỆN trên màn hình (khác pha của phiên sau khi sửa thẻ ở mặt đáp)
  let showing = 'card';       // 'card' | 'summary'
  let questionShownAt = Date.now();
  let startedAt = Date.now();
  let baseReviewed = 0;       // số thẻ đã chấm ở các phiên bị dựng lại (khi hoàn tác ghi lỗi)
  let ended = false;
  let editing = false;
  let unbindKeys = null;
  let renderSeq = 0;

  const reviewedCount = () => baseReviewed + (session?.stats.reviewed ?? 0);

  // ---------- Khung màn hình ----------
  const page = el('div', 'review');
  const card = el('article', 'review__card');
  card.tabIndex = -1; // nhận focus bằng mã, để sau khi lật thì Enter không lỡ chấm điểm
  card.setAttribute('aria-live', 'polite');
  const cardInner = el('div', 'review__face');
  card.append(cardInner);
  const summary = el('section', 'review__summary');
  summary.hidden = true;

  const bar = el('div', 'review__bar');
  const barInner = el('div', 'review__bar-inner');
  const flipBtn = el('button', 'review__flip');
  flipBtn.type = 'button';
  flipBtn.append('Lật thẻ ', el('kbd', '', 'Space'));
  const grades = el('div', 'review__grades');
  grades.hidden = true;
  const gradeBtns = GRADES.map((g) => {
    const b = el('button', `review__grade review__grade--${g.className}`);
    b.type = 'button';
    b.title = g.english;
    b.append(el('kbd', '', String(g.rating)), el('span', 'review__grade-label', g.label), el('span', 'review__grade-time', ''));
    b.addEventListener('click', () => rate(g.rating));
    return b;
  });
  grades.append(...gradeBtns);
  barInner.append(flipBtn, grades);
  bar.append(barInner);
  flipBtn.addEventListener('click', flip);

  // Chưa nạp xong dữ liệu thì chưa hiện khung thẻ trống: showCard / showSummary sẽ hiện đúng phần cần thiết
  card.hidden = true;
  bar.hidden = true;
  page.append(card, summary);
  root.append(page, bar);

  // ---------- Thanh trên cùng ----------
  let undoBtn = null;
  let editBtn = null;

  function navButton(iconName, label, title, onClick) {
    const b = el('button', 'nav-btn nav-btn--icon');
    b.type = 'button';
    b.title = title;
    b.setAttribute('aria-label', label);
    b.append(icon(iconName));
    b.addEventListener('click', onClick);
    return b;
  }

  function updateNav() {
    if (!alive) return;
    const r = session?.remaining ?? { learning: 0, review: 0, new: 0 };
    const counts = `Đang học ${r.learning} · Ôn lại ${r.review} · Mới ${r.new}`;
    const onCard = showing === 'card';
    // Hoàn tác có cả ở màn tóm tắt: chấm nhầm thẻ cuối phiên vẫn sửa được
    undoBtn = navButton('arrow-counter-clockwise', 'Hoàn tác', 'Hoàn tác (Ctrl+Z)', undo);
    editBtn = onCard ? navButton('pencil-simple', 'Sửa thẻ', 'Sửa thẻ (E)', openEdit) : null;
    setNavBar({
      title: onCard ? (deck ? `${deck.name}: ${counts}` : counts) : (deck ? `Ôn ${deck.name}` : 'Ôn tập'),
      back: { label: 'Trang chính', href: routeHref('home') },
      actions: [undoBtn, editBtn].filter(Boolean),
      largeTitle: false,
    });
    // Màn hình hẹp: chỉ giữ mũi tên của nút quay lại cho vừa chỗ (css/review.css); tên đọc cho trình đọc màn hình
    const navEl = document.getElementById('nav-bar');
    navEl.classList.add('nav--review');
    navEl.querySelector('.nav-btn--back')?.setAttribute('aria-label', 'Về trang chính');
    applyBusy();
  }

  function applyBusy() {
    flipBtn.disabled = busy;
    for (const b of gradeBtns) b.disabled = busy;
    if (undoBtn) undoBtn.disabled = busy;
    if (editBtn) editBtn.disabled = busy;
  }

  function setBusy(value) {
    busy = value;
    applyBusy();
  }

  // ---------- Vẽ ----------
  // Chạy lại hiệu ứng lò xo khi đổi thẻ (giảm chuyển động thì css tắt hẳn)
  function restartEnter() {
    card.classList.remove('is-entering');
    void card.offsetWidth;
    card.classList.add('is-entering');
  }

  function drawFace() {
    renderCardView(cardInner, { note: currentNote, template: session.current?.card.template ?? 'forward', showAnswer: phase === 'answer' });
  }

  async function showCard(c) {
    const seq = ++renderSeq;
    currentNote = notesById.get(c.noteId);
    // Ảnh phải nạp xong trước khi vẽ (renderCardView đồng bộ). Lỗi nạp ảnh thì vẫn vẽ: ảnh thiếu hiện là ảnh thiếu.
    try { await preloadMediaUrls(noteMediaIds(currentNote)); } catch { /* vẫn vẽ */ }
    if (!alive || seq !== renderSeq) return;
    showing = 'card';
    appState.isReviewing = true; // hoàn tác từ màn tóm tắt đưa thẻ về: lại đang ôn (review-ended không phát lại, cờ `ended`)
    phase = 'question';
    summary.hidden = true;
    card.hidden = false;
    grades.hidden = true;
    flipBtn.hidden = false;
    bar.hidden = false;
    drawFace();
    restartEnter();
    updateNav();
    window.scrollTo(0, 0); // thẻ trước dài, đang cuộn xuống dưới: thẻ mới phải hiện từ đầu
    questionShownAt = Date.now();
    card.focus({ preventScroll: true });
  }

  function showSummary(laterCount, nextDue) {
    showing = 'summary';
    appState.isReviewing = false;
    endSession();
    card.hidden = true;
    bar.hidden = true;
    summary.replaceChildren();
    const n = reviewedCount();
    const minutes = Math.max(1, Math.ceil((Date.now() - startedAt) / 60000));
    const ico = icon('check-circle', { fill: true });
    ico.classList.add('review__summary-icon');
    const lines = [];
    if (n > 0) lines.push(el('h1', 'review__summary-title', `Đã ôn ${n} thẻ trong ${minutes} phút`));
    else lines.push(el('h1', 'review__summary-title', 'Không có thẻ nào cần ôn lúc này.'));
    if (laterCount > 0) lines.push(el('p', 'review__summary-note', `Còn ${laterCount} thẻ đang học, tới giờ lúc ${formatClock(nextDue)}`));
    const home = el('button', 'review__home', '');
    home.type = 'button';
    home.append('Về trang chính ', el('kbd', '', 'Enter'));
    home.addEventListener('click', () => navigate('home'));
    const hint = el('p', 'review__summary-hint');
    hint.append('Chấm nhầm thẻ cuối? ', el('kbd', '', 'Ctrl+Z'), ' để hoàn tác');
    summary.append(ico, ...lines, home, hint);
    summary.hidden = false;
    restartSummaryEnter();
    updateNav();
    home.focus({ preventScroll: true });
  }

  function restartSummaryEnter() {
    summary.classList.remove('is-entering');
    void summary.offsetWidth;
    summary.classList.add('is-entering');
  }

  // Lấy thẻ kế tiếp của phiên rồi hiện (hoặc hiện tóm tắt). Thẻ mà ghi chú không còn thì bỏ qua.
  async function advance() {
    for (;;) {
      const r = session.next(new Date());
      if (r.done) { showSummary(r.laterCount, r.nextDue); return; }
      if (notesById.has(r.card.noteId)) { await showCard(r.card); return; }
      session.dropCards(new Set([r.card.id]));
    }
  }

  function endSession() {
    if (ended) return;
    ended = true;
    const reviewed = reviewedCount();
    if (reviewed > 0) appEvents.dispatchEvent(new CustomEvent('review-ended', { detail: { reviewed } }));
  }

  // ---------- Nạp dữ liệu và dựng phiên (cũng dùng để dựng lại khi hoàn tác ghi lỗi) ----------
  async function load() {
    const now = new Date();
    const settings = await getSettings();
    const [cards, notes, decksNow, logs] = await Promise.all([
      listCards(), listNotes(), listDecks(), listReviewLogsSince(dayStart(now, settings.dayStartHour).toISOString()),
    ]);
    scheduler = createScheduler(settings);
    const queue = buildQueue({ cards, notes, decks: decksNow, todayLogs: logs, settings, now, deckId, scheduler });
    notesById = new Map(notes.map((n) => [n.id, n]));
    sessionCards = [...queue.learning, ...queue.review, ...queue.newCards];
    session = createReviewSession({
      learning: queue.learning, review: queue.review, newCards: queue.newCards,
      scheduler, dayEnd: nextDayStart(now, settings.dayStartHour),
    });
  }

  // ---------- Hành động ----------
  function flip() {
    if (busy || editing || showing !== 'card' || phase !== 'question') return;
    session.flip(); // phiên đã ở pha đáp (sau khi sửa thẻ) thì không đổi gì
    phase = 'answer';
    const preview = scheduler.preview(session.current.card, new Date());
    gradeBtns.forEach((b, i) => {
      b.querySelector('.review__grade-time').textContent = formatInterval(preview[GRADES[i].rating].intervalMs);
    });
    drawFace();
    flipBtn.hidden = true;
    grades.hidden = false;
    card.focus({ preventScroll: true }); // focus rời nút: Enter sau đó không chấm nhầm
    // questionShownAt giữ nguyên: thời gian ôn tính từ lúc hiện mặt hỏi, không phải từ lúc lật
  }

  async function rate(rating) {
    if (busy || editing || showing !== 'card' || phase !== 'answer') return;
    setBusy(true);
    const c = session.current.card;
    let result;
    try {
      result = session.rate(rating, new Date(), Math.max(0, Date.now() - questionShownAt));
    } catch (err) {
      showToast(err.message, { kind: 'danger' });
      setBusy(false);
      return;
    }
    try {
      await recordReview(result.cardAfter, result.log);
    } catch (err) {
      if (!alive) return;
      showToast(err.message, { kind: 'danger' });
      session.undo(); // chưa ghi gì nên chỉ hoàn tác trong bộ nhớ
      try {
        if (!(await getCard(c.id))) session.dropCards(new Set([c.id]));
      } catch { /* đọc lỗi thì giữ thẻ trong phiên */ }
    }
    if (!alive) return;
    try { await advance(); } finally { if (alive) setBusy(false); }
  }

  async function undo() {
    if (busy || editing) return;
    setBusy(true);
    try {
      const res = session.undo();
      if (!res) { showToast('Không còn gì để hoàn tác'); return; }
      try {
        await undoReview(res.cardBefore, res.logId);
      } catch (err) {
        if (!alive) return;
        showToast('Không hoàn tác được: ' + err.message, { kind: 'danger' });
        // Dựng lại phiên từ IndexedDB để màn hình khớp với dữ liệu đang lưu
        baseReviewed += session.stats.reviewed;
        await load();
      }
      if (!alive) return;
      await advance();
    } finally {
      if (alive) setBusy(false);
    }
  }

  // ---------- Sửa thẻ khi đang ôn (phím E) ----------
  async function openEdit() {
    if (busy || editing || showing !== 'card' || !currentNote) return;
    editing = true;
    unbindKeys?.(); unbindKeys = null; // mọi phím của màn hình ôn tắt trong lúc bảng mở
    const noteId = currentNote.id;
    const content = el('div', 'review__edit');
    let editor = null;
    let sheet = null;
    sheet = openSheet({
      title: 'Sửa thẻ', content, size: 'large',
      // Esc hoặc bấm nền khi còn chữ chưa lưu thì hỏi "Bỏ thay đổi chưa lưu?"
      beforeCancel: () => (editor ? editor.beforeLeave() : true),
    });
    let saved = null;
    try {
      editor = await mountEditor(content, { noteId, onDone: (note) => sheet.close(note ?? true) });
    } catch (err) {
      showToast(err.message || 'Không mở được trình sửa thẻ.', { kind: 'danger' });
      sheet.close(null);
    }
    saved = await sheet.closed;
    editor?.unmount();
    editing = false;
    if (!alive) return;
    unbindKeys = bindKeys(keyBindings());
    if (saved) await afterEdit(noteId);
    else card.focus({ preventScroll: true }); // đóng bảng thì focus về nút "Sửa": để vậy là Space mở lại bảng thay vì lật thẻ
  }

  // Sau khi lưu: đọc lại ghi chú và thẻ của nó, bỏ thẻ không còn, vẽ lại thẻ đang hiện ở mặt hỏi
  async function afterEdit(noteId) {
    setBusy(true);
    try {
      const [note, stored] = await Promise.all([getNote(noteId), getCardsByNote(noteId)]);
      if (!alive) return;
      const keep = new Set(stored.map((c) => c.id));
      const gone = new Set(sessionCards.filter((c) => c.noteId === noteId && !keep.has(c.id)).map((c) => c.id));
      if (gone.size) session.dropCards(gone);
      if (note) notesById.set(noteId, note); else notesById.delete(noteId);
      if (session.current) {
        currentNote = notesById.get(session.current.card.noteId);
        await showCard(session.current.card);
      } else {
        await advance();
      }
    } catch (err) {
      showToast(err.message, { kind: 'danger' });
    } finally {
      if (alive) setBusy(false);
    }
  }

  // ---------- Phím ----------
  function keyBindings() {
    const rateKey = (r, g) => ({
      key: String(r),
      handler() {
        if (busy || showing !== 'card' || phase !== 'answer') return; // chưa lật thì không làm gì, không báo lỗi
        gradeBtns[r - 1].classList.add('is-pressed');
        setTimeout(() => gradeBtns[r - 1].classList.remove('is-pressed'), 150);
        rate(g.rating);
      },
    });
    return [
      // Không allowOnControls: đang ở nút thì nút tự bấm, tránh bắn hai lần
      { key: ' ', handler(e) { e.preventDefault(); if (showing === 'card') flip(); } },
      { key: 'Enter', handler(e) { e.preventDefault(); if (showing === 'summary') navigate('home'); else flip(); } },
      ...GRADES.map((g) => rateKey(g.rating, g)),
      { key: 'z', ctrl: true, handler(e) { e.preventDefault(); undo(); } },
      { key: 'e', handler(e) { e.preventDefault(); openEdit(); } },
    ];
  }

  // ---------- Bắt đầu ----------
  // Không bắt đầu được phiên: coi như CHƯA ôn (isReviewing = false, gỡ phím), không thì nút "Cập nhật" bị chặn tới lúc
  // tải lại trang. Mount không ném lỗi ra ngoài, vì khi đó router không gọi unmount.
  function failToStart(err, text) {
    console.error(err);
    alive = false;
    unbindKeys?.(); unbindKeys = null;
    appState.isReviewing = false;
    showToast(err?.message || 'Không đọc được dữ liệu.', { kind: 'danger' });
    setNavBar({ title: 'Ôn tập', back: { label: 'Trang chính', href: routeHref('home') }, largeTitle: false });
    summary.replaceChildren(el('p', 'review__summary-note', text));
    summary.hidden = false;
    card.hidden = true;
    bar.hidden = true;
    return { unmount() {} };
  }

  try {
    await load();
  } catch (err) {
    return failToStart(err, 'Không đọc được dữ liệu để ôn.');
  }
  appState.isReviewing = true;
  startedAt = Date.now();
  unbindKeys = bindKeys(keyBindings());
  setNavBar({ title: 'Ôn tập', back: { label: 'Trang chính', href: routeHref('home') }, largeTitle: false });
  try {
    await advance();
  } catch (err) {
    return failToStart(err, 'Không hiện được thẻ để ôn. Hãy về trang chính rồi thử lại.');
  }
  setBusy(false);

  return {
    unmount() {
      alive = false;
      unbindKeys?.(); unbindKeys = null;
      appState.isReviewing = false;
      endSession();
    },
  };
}
