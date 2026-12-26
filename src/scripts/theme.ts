/** 테마 토글: data-theme 속성을 light/dark로 전환하고 localStorage에 저장한다. */
const THEME_KEY = 'honestfruit-theme';
const toggle = document.querySelector<HTMLButtonElement>('#theme-toggle');
const label = toggle?.querySelector<HTMLElement>('[data-theme-label]');

const syncToggle = () => {
  const theme = document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
  if (label) label.textContent = theme === 'light' ? '다크' : '라이트';
  toggle?.setAttribute('aria-label', theme === 'light' ? '다크 모드로 전환' : '라이트 모드로 전환');
  toggle?.setAttribute('aria-pressed', String(theme === 'dark'));
};
syncToggle();

toggle?.addEventListener('click', () => {
  const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
  document.documentElement.dataset.theme = next;
  try {
    window.localStorage.setItem(THEME_KEY, next);
  } catch {
    /* 저장 실패해도 현재 화면 전환은 유지한다 */
  }
  syncToggle();
});
