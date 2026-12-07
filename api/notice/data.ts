import type { VercelRequest, VercelResponse } from '@vercel/node';

// 고지질문 비교 자료 API
// - 집 PC 수집기(SunJuChu/notice-collector)가 매달 Supabase 비공개 버킷 'notice-data'에
//   notice-questions.json 을 올린다. 공개 공시자료에서 뽑은 질문 구조라 로그인 없이 내려준다.
// - 버킷에 없으면 저장소의 public/notice-questions.json 으로 돌아간다(화면 쪽에서 처리).
// - 이 파일 하나로 완결되게 유지한다(lib import 금지).

let cache: { at: number; body: string } | null = null;
const CACHE_MS = 10 * 60 * 1000;

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'GET만 지원합니다.' });
  try {
    if (!cache || Date.now() - cache.at > CACHE_MS) {
      const url = (process.env.SUPABASE_URL || '').replace(/\/(rest|storage|auth)\/v1.*$/, '').replace(/\/$/, '');
      const key = process.env.SUPABASE_SECRET_KEY || '';
      const headers: Record<string, string> = { apikey: key };
      if (!key.startsWith('sb_')) headers.Authorization = `Bearer ${key}`;
      const r = await fetch(`${url}/storage/v1/object/notice-data/notice-questions.json`, { headers });
      if (!r.ok) return res.status(404).json({ error: '서버에 고지질문 자료가 아직 없어요.' });
      cache = { at: Date.now(), body: await r.text() };
    }
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'public, s-maxage=600, stale-while-revalidate=3600');
    return res.status(200).send(cache.body);
  } catch (err: any) {
    console.error('고지질문 자료 API 오류:', err?.message);
    return res.status(500).json({ error: '고지질문 자료를 불러오지 못했어요.' });
  }
}
