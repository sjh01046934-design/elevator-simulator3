const express = require('express');
const cors = require('cors');
const app = express();
const ORIGIN = process.env.ALLOW_ORIGIN || 'https://sjh01046934-design.github.io';
app.use(express.json({ limit: '200kb' }));
app.use(cors({ origin: ORIGIN }));

app.get('/', (_, res) => res.send('AI TL parse server OK'));

app.post('/api/aitl-parse', async (req, res) => {
  try {
    const { text = '', type = 'elevator', titles = [] } = req.body || {};
    const prompt =
`승강기 검사기준 검색 문장을 JSON으로 해석하라. 현재 선택 종류: ${type}.
규칙: 문장에 에스컬레이터/무빙워크가 있으면 type=escalator, 엘리베이터면 elevator, 없으면 null.
연도는 건축허가 연도(2자리면 2000년대, 예 15년→2015). 월/일이 있으면 month, date(YYYY-MM-DD).
keywords: 검사항목 핵심어 1~3개(군더더기·연도 제외).
titles: 아래 [항목명 목록]에서 질문과 의미가 가장 가까운 것을 최대 3개, 목록에 있는 글자 그대로 고르라. 없으면 [].
JSON만 출력: {"type":..,"year":..,"month":..,"date":..,"keywords":[..],"titles":[..]}
[항목명 목록] ${JSON.stringify(titles).slice(0, 12000)}
[문장] ${String(text).slice(0, 200)}`;
    const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${process.env.GEMINI_API_KEY}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseMimeType: 'application/json', temperature: 0 } })
    });
    const j = await r.json();
    if (!j.candidates) console.error('GEMINI RESPONSE:', JSON.stringify(j).slice(0, 500));
    res.json(JSON.parse(j.candidates[0].content.parts[0].text));
  } catch (e) { console.error('AITL ERROR:', e.message); res.status(500).json({ error: 'parse_failed' }); }
});

app.listen(process.env.PORT || 3000);
