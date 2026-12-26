// 페인트 전에 테마를 확정해 깜빡임을 막는다(저장값 우선, 없으면 OS 설정, 기본 라이트).
// CSP script-src 'self' 허용 same-origin 정적 파일. 렌더 블로킹(parser-blocking) 외부 스크립트로
// 첫 페인트 전 실행을 보장한다(defer/async/module 미사용).
try {
  var saved = window.localStorage.getItem('honestfruit-theme');
  document.documentElement.dataset.theme = saved === 'light' || saved === 'dark'
    ? saved
    : (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
} catch (e) {
  document.documentElement.dataset.theme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}
