import { describe, expect, it } from 'vitest';
import { GET, prerender } from '../../src/pages/models.json';
import { models } from '../../src/data/models';
import { CHECKED_AT } from '../../src/data/constants';

describe('/models.json', () => {
  it('정적 프리렌더 설정을 유지하고 들여쓰기 없는 축소 JSON을 반환한다', async () => {
    expect(prerender).toBe(true);

    const response = await GET({} as Parameters<typeof GET>[0]);
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe('application/json; charset=utf-8');

    const body = await response.text();
    const parsed = JSON.parse(body);

    expect(parsed).toEqual({ checked_at: CHECKED_AT, models });
    expect(body).toBe(JSON.stringify(parsed));
    expect(body).not.toContain('\n');
  });
});
