import { models } from '../data/models';

/** FNV-1a 32bit — 데이터셋 문자열에서 짧고 안정적인 버전 해시를 만듭니다. */
export const hashVersion = (input: string): string => {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
};

/** 빌드 시점의 모델 데이터셋 버전 해시. */
export const BUILD_VERSION = hashVersion(JSON.stringify(models));
