import { track } from '~/lib/analytics';

const LOCATIONS: Array<[string, string]> = [
  ['.utility-bar', 'utility_bar'],
  ['.action-bar', 'action_bar'],
  ['.site-footer', 'footer'],
  ['[data-closing-panel]', 'closing_panel'],
  ['.site-header', 'header'],
  ['main', 'page'],
];

function locationOf(el: Element): string {
  for (const [selector, name] of LOCATIONS) if (el.closest(selector)) return name;
  return 'page';
}

document.addEventListener(
  'click',
  (event) => {
    const link = (event.target as Element | null)?.closest('a');
    if (!link) return;
    const href = link.getAttribute('href') ?? '';
    if (href.startsWith('tel:')) track('click_to_call', { location: locationOf(link) });
    else if (/remote|screenconnect|teamviewer|anydesk/i.test(link.textContent ?? ''))
      track('remote_support_clicked', { location: locationOf(link) });
  },
  { passive: true },
);
