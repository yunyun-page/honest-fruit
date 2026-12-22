/** 외부 폰트 스타일시트를 비동기 로드한 뒤 media를 all로 전환한다(CSP 준수, 인라인 onload 미사용). */
const activateFontLink = (link: HTMLLinkElement): void => {
  link.media = 'all';
};

const fontLinks = document.querySelectorAll<HTMLLinkElement>('link[data-async-font]');

for (const link of fontLinks) {
  if (link.sheet || document.readyState === 'complete') {
    activateFontLink(link);
  } else {
    link.addEventListener('load', () => activateFontLink(link), { once: true });
  }
}
