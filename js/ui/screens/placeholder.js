import { setNavBar, parseRoute, routeHref } from '../router.js';
import { createLargeTitle } from '../components/large-title.js';
import { icon } from '../icons.js';

const TITLES = {
  home: 'Flashcard', review: 'Ôn tập', editor: 'Soạn thẻ', browse: 'Danh sách thẻ',
  import: 'Nhập CSV', settings: 'Cài đặt', restore: 'Khôi phục',
};

// Màn hình tạm cho tới khi từng màn hình thật được làm.
export function mount(root) {
  const { name } = parseRoute(location.hash);
  const title = TITLES[name] ?? 'Flashcard';
  const isHome = name === 'home';
  setNavBar({ title, back: isHome ? undefined : { label: 'Trang chính', href: routeHref('home') } });

  const page = document.createElement('div');
  page.className = 'screen';
  page.append(createLargeTitle(title));
  const p = document.createElement('p');
  p.className = 'screen__note';
  p.textContent = 'Màn hình này sẽ có ở bước sau.';
  page.append(p);

  if (isHome) {
    // Lối đi tạm giữa các màn hình, để thử điều hướng
    const links = [['review', 'Ôn tập', 'play'], ['editor', 'Soạn thẻ', 'note-pencil'], ['browse', 'Danh sách thẻ', 'cards'],
      ['import', 'Nhập CSV', 'file-csv'], ['settings', 'Cài đặt', 'gear-six']];
    const list = document.createElement('ul');
    list.className = 'grouped-list';
    for (const [target, label, iconName] of links) {
      const li = document.createElement('li');
      const a = document.createElement('a');
      a.className = 'grouped-list__row';
      a.href = routeHref(target, target === 'editor' ? { noteId: null } : {});
      a.append(icon(iconName), Object.assign(document.createElement('span'), { textContent: label }));
      li.append(a);
      list.append(li);
    }
    page.append(list);
  }
  root.append(page);
  return {};
}
