// 교양국어 교재 비교 — 데이터: data/books.json, data/excluded.json
{
/* 영역 분류: 의사소통 3기능(읽기·쓰기·말하기) + 기반 지식(어문 규범·연구 윤리). 쓰기는 기초·학술·실용 3갈래 */
const AREAS = [
  ['read', '읽기'],
  ['process', '쓰기 기초'],
  ['academic', '학술적 글쓰기'],
  ['practical', '실용적 글쓰기'],
  ['speak', '말하기'],
  ['norms', '어문 규범'],
  ['cite', '인용과 연구 윤리']
];
const AREA_GROUPS = [
  ['읽기', ['read'], '비판적 읽기, 요약, 읽기 자료(제재)'],
  ['쓰기', ['process', 'academic', 'practical'], '쓰기 기초: 주제·자료·개요·단락·초고·고쳐 쓰기, 서술 방법(정의·비교·분석·논증 등) / 학술적 글쓰기: 보고서·논문·서평·학술 에세이 / 실용적 글쓰기: 자기소개서·기획서·이메일 등'],
  ['말하기', ['speak'], '발표, 토의·토론, 대화'],
  ['기반 지식', ['norms', 'cite'], '어문 규범: 맞춤법·띄어쓰기·표준어·문장 / 인용·연구 윤리: 인용·주석·참고문헌·표절']
];
const AMAX = AREAS.length * 2;
const SHORT = {read: '읽기', process: '쓰기 기초', academic: '학술 글', practical: '실용 글', speak: '말하기', norms: '어문 규범', cite: '연구 윤리'};
const LV = {2: ['다룸', 'y'], 1: ['일부', 'p'], 0: ['목차·소개에 없음', 'n']};
const AI = {
  whole:   ['AI 중심 교재', 'hot', 4],
  chapter: ['AI 단원 있음', 'hot', 3],
  section: ['AI 절 있음', 'hot', 3],
  title:   ['AI는 제목에만', 'warm', 2],
  topic:   ['AI를 읽기 글감으로', 'warm', 1],
  mention: ['AI는 책 소개에만', 'cool', 1],
  none:    ['AI 없음', 'none', 0]
};
const KINDS = ['대학 교재', '시중 교재', '교수자용 참고서'];
const FOCUS = ['글쓰기', '글쓰기+말하기', '주제 읽기·토론', '말하기'];
const MAX = 3;

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const yr = b => +String(b.date).slice(0, 4);
const ai = b => AI[b.ai && b.ai.level] || AI.none;
const nf = v => v === null || v === undefined ? '—' : Number(v).toLocaleString('ko-KR');
const rt = v => v === null || v === undefined ? '' : ` · 평점 ${Number(v).toFixed(1)}`;
const M = b => b.market || {};
const revTotal = b => { const m = M(b); return ((m.yes24 || {}).reviews || 0) + ((m.yes24 || {}).oneline || 0) + ((m.kyobo || {}).reviews || 0) + ((m.aladin || {}).short || 0) + ((m.aladin || {}).reviews || 0); };
const kyoboTxt = m => m.kyobo.url ? `교보 ${m.kyobo.reviews}건${rt(m.kyobo.rating)}` : '교보 미등록';
const depth = t => t.length - t.trimStart().length;
const tocHtml = b => `<ul class="toc">${b.toc.map(t => `<li class="d${Math.min(depth(t), 2)}">${esc(t.trim())}</li>`).join('')}</ul>`;
const fullTitle = b => b.title + (b.edition ? ` (${b.edition})` : '');
const who = b => b.school || b.publisher;
const priceNum = b => +String(b.price || '').replace(/[^0-9]/g, '') || null;
const median = a => { const s = a.filter(v => v != null).sort((x, y) => x - y); if (!s.length) return null; const m = s.length >> 1; return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2); };

let BOOKS = [], EXCL = [];
const st = {q: '', yr: '전체', kind: '전체', focus: '전체', ai: '전체', need: [], sort: 'new'};
let picks = [];
try { picks = JSON.parse(localStorage.getItem('gy-picks') || '[]'); } catch (e) {}
const byId = id => BOOKS.find(b => b.id === id);
const savePicks = () => { try { localStorage.setItem('gy-picks', JSON.stringify(picks)); } catch (e) {} $('#pickCount').textContent = picks.length; };
function togglePick(id) {
  if (picks.includes(id)) picks = picks.filter(x => x !== id);
  else { if (picks.length >= MAX) picks.shift(); picks.push(id); }
  savePicks();
}
const cell = (b, k) => { const v = b.areas[k]; return `<span class="lv ${LV[v][1]}">${LV[v][0]}</span>`; };

function marketTable(b) {
  const m = M(b); if (!m.yes24) return '';
  const y = m.yes24, a = m.aladin, k = m.kyobo;
  const yRev = [`회원리뷰 ${y.reviews}건${rt(y.reviewRating)}`, `한줄평 ${y.oneline}건${rt(y.onelineRating)}`].join('<br>') + (y.avg ? `<br><small>전체 평균 별점 ${y.avg.toFixed(1)}${y.avgN ? ` (${y.avgN}명)` : ''}</small>` : '');
  return `<div class="scroll"><table class="mkt"><thead><tr><th>서점</th><th>판매 지표</th><th>리뷰</th><th></th></tr></thead><tbody>
    <tr><th>YES24</th><td><b>판매지수 ${nf(y.index)}</b>${y.note ? `<br><small>${esc(y.note)}</small>` : ''}</td><td>${yRev}</td><td><a href="${esc(y.url)}" target="_blank" rel="noopener">리뷰 보기</a></td></tr>
    <tr><th>알라딘</th><td><b>세일즈포인트 ${nf(a.point)}</b></td><td>100자평 ${a.short}건${rt(a.shortRating)}<br>리뷰 ${a.reviews}건</td><td><a href="${esc(a.url)}" target="_blank" rel="noopener">리뷰 보기</a></td></tr>
    <tr><th>교보문고</th><td><small>${k.url ? '판매 지표 비공개' : esc(k.note || '')}</small></td><td>${k.url ? `Klover 리뷰 ${k.reviews}건${rt(k.rating)}` : '—'}</td><td>${k.url ? `<a href="${esc(k.url)}" target="_blank" rel="noopener">리뷰 보기</a>` : ''}</td></tr>
  </tbody></table></div>
  <p class="note">${esc(m.asof)} 기준. YES24 판매지수·알라딘 세일즈포인트는 최근 판매량에 가중치를 둔 서점별 점수(서점 간 직접 비교 불가). 평점은 10점 만점.</p>`;
}

/* ---------- 목록 ---------- */
function match(b) {
  const y = yr(b);
  if (st.yr === '2025~2026년' && y < 2025) return false;
  if (st.yr === '2023~2024년' && (y < 2023 || y > 2024)) return false;
  if (st.yr === '2020~2022년' && y > 2022) return false;
  if (st.kind !== '전체' && b.kind !== st.kind) return false;
  if (st.focus !== '전체' && b.focus !== st.focus) return false;
  if (st.ai === 'AI 단원 있음' && ai(b)[2] < 3) return false;
  if (st.ai === 'AI 조금이라도' && ai(b)[2] < 1) return false;
  if (st.ai === 'AI 없음' && ai(b)[2] > 0) return false;
  if (st.need.length && !st.need.every(k => b.areas[k] === 2)) return false;
  const q = st.q.trim().toLowerCase();
  if (q && ![b.title, b.subtitle, b.authors, b.school, b.usedAt, b.publisher, b.summary, (b.toc || []).join(' ')].join(' ').toLowerCase().includes(q)) return false;
  return true;
}
const countBy = (key, v) => BOOKS.filter(b => b[key] === v).length;
const chips = (f, opts, cur, counts) => opts.map(o => `<button class="chip" data-f="${f}" data-v="${esc(o)}" aria-pressed="${o === cur}">${esc(o)}${counts && o !== '전체' ? ` <small>${counts(o)}</small>` : ''}</button>`).join('');

function card(b) {
  const a = ai(b), on = picks.includes(b.id);
  const dots = AREAS.map(([k, l]) => { const v = b.areas[k] || 0; return `<span class="ar ${LV[v][1]}" title="${l}: ${LV[v][0]}">${SHORT[k]}</span>`; }).join('');
  const covered = AREAS.filter(([k]) => b.areas[k] === 2).map(([k]) => SHORT[k]).join(' · ');
  return `<article class="card${b.id === 'kw' ? ' kwcard' : ''}">
    <div class="c-meta"><span>${esc(b.date.slice(0, 7).replace('-', '.'))}</span><span>${esc(who(b))}</span><span class="evs">평가 ${evalOf(b).total}점</span></div>
    <h3><a href="${b.href || '#b-' + esc(b.id)}">${esc(b.title)}</a>${b.edition ? ` <small class="ed">${esc(b.edition)}</small>` : ''}</h3>
    <dl class="c-facts"><dt>구성</dt><dd>${esc(b.structure)}</dd><dt>분량</dt><dd>${b.pages ? b.pages + '쪽' : '—'} · ${esc(b.price)}</dd><dt>사용처</dt><dd>${esc(b.usedAt)}</dd></dl>
    <div class="tags"><span class="ai ${a[1]}">${a[0]}</span><span class="tag">${esc(b.kind)}</span><span class="tag">${esc(b.focus)}</span></div>
    <p class="cov"><b>다루는 영역 ${AREAS.filter(([k]) => b.areas[k] === 2).length}/7</b> ${covered}</p>
    <p>${esc(b.summary)}</p>
    ${b.id === 'kw' ? '<div class="mline"><span>미출간 원고 · 판매·리뷰 자료 없음</span></div>' : `<div class="mline"><span>YES24 판매지수 <b>${nf(M(b).yes24.index)}</b></span><span>알라딘 <b>${nf(M(b).aladin.point)}</b></span><span>리뷰 <b>${revTotal(b)}</b>건</span></div>`}
    <div class="foot">
      <a class="btn solid" href="${b.href || '#b-' + esc(b.id)}">${b.id === 'kw' ? '30종과 비교 보기' : '분석 보기'}</a>
      ${b.id === 'kw' ? '' : `<button class="btn" data-pick="${esc(b.id)}" aria-pressed="${on}">${on ? '비교에서 빼기' : '비교에 담기'}</button>`}
    </div>
  </article>`;
}

function viewList() {
  const n = BOOKS.length, aiN = BOOKS.filter(b => ai(b)[2] >= 3).length, newN = BOOKS.filter(b => yr(b) >= 2025).length, uniN = new Set(BOOKS.filter(b => b.school).map(b => b.school.split(' ')[0])).size;
  $('#app').innerHTML = `
  <section class="hero">
    <h1>2020년 이후 교양국어 교재 ${n}종, 목차로 뜯어보고 나란히 비교하기</h1>
    <ul class="lead">
      <li>대상: 대학생 대상 교양국어(대학 글쓰기·사고와 표현·말하기) 교재</li>
      <li>근거: 교보문고·YES24 원문 목차, 출판사 소개</li>
      <li>시장 반응: YES24·알라딘·교보문고 판매 지표, 독자 리뷰</li>
      <li>쓰는 법: 교재 클릭 → 상세 분석 / 최대 ${MAX}권 담기 → 표 비교 / ‘강원대 교재와 비교’에서 집필 중인 강원대 교재 대조</li>
    </ul>
    <div class="stats">
      <div><strong>${n}</strong>교재</div>
      <div><strong>${uniN}</strong>대학</div>
      <div class="hot"><strong>${aiN}</strong>AI 단원 있음</div>
      <div><strong>${newN}</strong>2025년 이후 출간</div>
    </div>
  </section>
  <section class="filters" aria-label="검색과 분류">
    <label class="fl" for="q">검색</label>
    <div class="fv"><input id="q" type="search" placeholder="제목, 대학, 저자, 목차" value="${esc(st.q)}"></div>
    <span class="fl">유형</span><div class="fv">${chips('kind', ['전체', ...KINDS], st.kind, o => countBy('kind', o))}</div>
    <span class="fl">과목 성격</span><div class="fv">${chips('focus', ['전체', ...FOCUS], st.focus, o => countBy('focus', o))}</div>
    <span class="fl">출간</span><div class="fv">${chips('yr', ['전체', '2025~2026년', '2023~2024년', '2020~2022년'], st.yr)}</div>
    <span class="fl">AI</span><div class="fv">${chips('ai', ['전체', 'AI 단원 있음', 'AI 조금이라도', 'AI 없음'], st.ai)}</div>
    <span class="fl">꼭 다룰 영역</span><div class="fv">${AREAS.map(([k, l]) => `<button class="chip" data-need="${k}" aria-pressed="${st.need.includes(k)}">${l}</button>`).join('')}</div>
    <span class="fl">정렬</span>
    <div class="fv fv-end">
      <select class="chip" id="sort" aria-label="정렬">
        ${[['new', '최신순'], ['eval', '평가 점수 높은 순'], ['old', '오래된 순'], ['title', '제목 가나다순'], ['school', '대학 가나다순'], ['cover', '다루는 영역 많은 순'], ['pages', '쪽수 많은 순'], ['price', '정가 낮은 순'], ['yes', 'YES24 판매지수 높은 순'], ['ala', '알라딘 세일즈포인트 높은 순'], ['rev', '리뷰 많은 순']].map(([v, l]) => `<option value="${v}"${st.sort === v ? ' selected' : ''}>${l}</option>`).join('')}
      </select>
      <span id="count" class="count"></span>
      <button class="btn reset" data-reset="1">조건 초기화</button>
    </div>
  </section>
  
  <details class="excl"><summary>평가 점수 기준 (100점)</summary>${rubricHtml()}</details>
  <div class="list" id="list"></div>
  ${EXCL.length ? `<details class="excl"><summary>제외한 교재 ${EXCL.length}건과 이유</summary><ul>${EXCL.map(x => `<li><b>${esc(x.title)}</b> — ${esc(x.reason)}${x.url ? ` <a href="${esc(x.url)}" target="_blank" rel="noopener">출처</a>` : ''}</li>`).join('')}</ul></details>` : ''}`;
  drawCards();
  $('#q').addEventListener('input', e => { st.q = e.target.value; drawCards(); });
  $('#sort').addEventListener('change', e => { st.sort = e.target.value; drawCards(); });
}
const score = b => AREAS.reduce((s, [k]) => s + (b.areas[k] || 0), 0);
/* 평가 점수: 교재 내용만. 100점 = 영역 범위 70 + AI 대응 30 */
const RUBRIC = [
  ['국어 7개 영역', 70, `위 7개 영역 점수 합(최대 ${AMAX}점)을 70점으로 환산`],
  ['AI 글쓰기', 20, 'AI 중심 교재 20점, AI 단원 15점, 제목에만 10점, 책 소개에만 5점, 없음 0점']
];
const evalOf = b => {
  const area = Math.round(score(b) / AMAX * 70 * 10) / 10;
  const aiP = ai(b)[2] * 5, task = (b.tasks || 0) * 5;
  return {area, task, ai: aiP, total: Math.round((area + task + aiP) * 10) / 10};
};
const rankOf = (b, key) => 1 + BOOKS.filter(x => evalOf(x)[key] > evalOf(b)[key]).length;
const AREA_DESC = {read: '비판적 읽기, 요약, 읽기 자료', process: '주제 정하기, 개요, 단락, 고쳐 쓰기', academic: '보고서, 논문, 서평', practical: '자기소개서, 기획서', speak: '발표, 토론', norms: '맞춤법, 띄어쓰기, 문장', cite: '인용, 참고문헌, 표절'};
const rubricHtml = () => `<table class="minet rub2"><thead><tr><th>항목</th><th>보는 단원</th><th>배점</th></tr></thead><tbody>${AREAS.map(([k, l]) => `<tr><th>${l}</th><td>${AREA_DESC[k]}</td><td>10점</td></tr>`).join('')}
<tr><th>학습 활동, 과제</th><td>연습문제, 실습 과제, 활동, 프로젝트, 활동지</td><td>10점</td></tr>
<tr><th>AI 글쓰기</th><td>AI 활용법, AI 윤리, AI와 함께 쓰기</td><td>20점</td></tr>
<tr><th>합계</th><td></td><td><b>100점</b></td></tr></tbody></table>
<ul class="kwlist note"><li>10점 항목: 장으로 다루면 10점, 일부만 다루면 5점, 없으면 0점</li><li>AI 글쓰기: AI 중심 교재면 20점, AI 장이나 절이 있으면 15점, 제목에만 있으면 10점, 책 소개에만 나오면 5점</li><li>교재 목차와 출판사 소개로 판정. 판매량, 가격, 출간 연도는 넣지 않음</li></ul>`;
const desc = (f) => (a, b) => (f(b) ?? -1) - (f(a) ?? -1);
function sorter() {
  const tie = (a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title, 'ko');
  const s = {
    new: tie,
    old: (a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title, 'ko'),
    title: (a, b) => a.title.localeCompare(b.title, 'ko') || tie(a, b),
    school: (a, b) => (a.school ? 0 : 1) - (b.school ? 0 : 1) || who(a).localeCompare(who(b), 'ko') || tie(a, b),
    eval: (a, b) => evalOf(b).total - evalOf(a).total || tie(a, b),
    cover: (a, b) => score(b) - score(a) || tie(a, b),
    pages: (a, b) => desc(x => x.pages)(a, b) || tie(a, b),
    price: (a, b) => (priceNum(a) ?? 1e9) - (priceNum(b) ?? 1e9) || tie(a, b),
    yes: (a, b) => desc(x => M(x).yes24?.index)(a, b) || tie(a, b),
    ala: (a, b) => desc(x => M(x).aladin?.point)(a, b) || tie(a, b),
    rev: (a, b) => revTotal(b) - revTotal(a) || desc(x => M(x).yes24?.index)(a, b) || tie(a, b)
  };
  return s[st.sort] || tie;
}
function drawCards() {
  const rows = BOOKS.filter(match).sort(sorter());
  $('#list').innerHTML = card(kwBook()) + (rows.length ? rows.map(card).join('') : '<p class="empty">조건에 맞는 교재 없음. 조건을 줄여 보세요.</p>');
  $('#count').textContent = `${rows.length}권 / 전체 ${BOOKS.length}권`;
}

/* ---------- 상세 분석 ---------- */
function viewBook(b) {
  const a = ai(b), on = picks.includes(b.id);
  const list = arr => arr && arr.length ? `<ul class="plain">${arr.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '';
  const cov = `<div class="covt">${AREAS.map(([k, l]) => `<div class="row"><div class="k">${l}</div><div>${cell(b, k)}</div><div class="why">${esc((b.areaNotes || {})[k] || (b.areas[k] === 0 ? '목차·출판사 소개에 해당 단원 없음.' : ''))}</div></div>`).join('')}</div>`;
  $('#app').innerHTML = `
  <a class="back" href="#list">← 교재 목록</a>
  <section class="dhead">
    <div>
      <div class="tags" style="margin-bottom:12px"><span class="ai ${a[1]}">${a[0]}</span><span class="tag">${esc(b.kind)}${b.kindNote ? ` · ${esc(b.kindNote)}` : ''}</span><span class="tag">${esc(b.focus)}</span></div>
      <h1>${esc(b.title)}${b.edition ? ` <small class="ed">${esc(b.edition)}</small>` : ''}</h1>
      ${b.subtitle ? `<p class="sub">${esc(b.subtitle)}</p>` : ''}
      <p class="by">${esc(b.authors)}${b.authorNote ? ` (${esc(b.authorNote)})` : ''}</p>
    </div>
    <dl class="facts">
      <dt>사용처</dt><dd>${esc(b.usedAt)}</dd>
      <dt>본문 구성</dt><dd>${esc(b.structure)}</dd>
      <dt>출판사</dt><dd>${esc(b.publisher)}</dd>
      <dt>출간일</dt><dd>${esc(b.date)}${b.dateNote ? `<br><small>${esc(b.dateNote)}</small>` : ''}</dd>
      <dt>쪽수</dt><dd>${b.pages ? b.pages + '쪽' : '—'}</dd>
      <dt>정가</dt><dd>${esc(b.price)}</dd>
      <dt>ISBN</dt><dd>${esc(b.isbn)}</dd>
    </dl>
  </section>
  <section class="sec"><h2>한눈에</h2><p>${esc(b.summary)}</p></section>
  ${(() => { const e = evalOf(b); return `<section class="sec"><h2>평가 점수</h2><div><p class="evbig"><b>${e.total}</b>점 / 100 <small>30종 중 ${rankOf(b, 'total')}위</small></p><table class="minet"><tbody>${[['국어 7개 영역', e.area, 70], ['학습 활동, 과제', e.task, 10], ['AI 글쓰기', e.ai, 20]].map(([l, v, p]) => `<tr><th>${l}</th><td><span class="pbar"><i style="width:${100 * v / p}%"></i></span>${v} / ${p}</td></tr>`).join('')}${b.tasksNote ? `<p class="note">학습 활동, 과제: ${esc(b.tasksNote)}</p>` : ''}</tbody></table><details><summary class="note">점수 기준 보기</summary>${rubricHtml()}</details></div></section>`; })()}
  <section class="sec"><h2>AI 대응</h2><div class="aibox"><strong>${a[0]}</strong>${esc(b.ai.note)}</div></section>
  <section class="sec"><h2>다루는 영역</h2><div>${cov}</div></section>
  <section class="sec"><h2>목차</h2><div><p class="note" style="margin-top:0">본문 구성: <b>${esc(b.structure)}</b></p>${tocHtml(b)}<p class="note">${b.tocNote ? esc(b.tocNote) : '교보문고·YES24 게재 목차 전체.'}</p></div></section>
  ${(b.fit && b.fit.length) || (b.watch && b.watch.length) ? `<section class="sec"><h2>수업에 쓸 때</h2><div class="two">${b.fit && b.fit.length ? `<div><h3>맞는 수업</h3>${list(b.fit)}</div>` : ''}${b.watch && b.watch.length ? `<div><h3>살펴볼 점</h3>${list(b.watch)}</div>` : ''}</div></section>` : ''}
  <section class="sec"><h2>판매·리뷰</h2><div>${marketTable(b)}${b.reviewSummary ? `<div class="aibox"><strong>독자 리뷰 요지</strong>${esc(b.reviewSummary)}</div>` : ''}</div></section>
  ${b.prev ? `<section class="sec"><h2>판 이력</h2><p>${esc(b.prev)}</p></section>` : ''}
  <section class="sec"><h2>출처</h2><ul class="plain">${b.sources.map(s => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.label)}</a></li>`).join('')}</ul></section>
  <div class="dact">
    <button class="btn" data-pick="${esc(b.id)}" aria-pressed="${on}">${on ? '비교에서 빼기' : '비교에 담기'}</button>
    <a class="btn solid" href="#compare">나란히 비교로 가기</a>
  </div>`;
}

/* ---------- 나란히 비교 ---------- */
const ROWS = [
  ['사용처', b => esc(b.usedAt)],
  ['유형 · 성격', b => `${esc(b.kind)} · ${esc(b.focus)}`],
  ['출판사 · 출간일', b => `${esc(b.publisher)}<br>${esc(b.date)}`],
  ['학습 활동, 과제', b => `${['없음', '일부', '있음'][b.tasks || 0]}${b.tasksNote ? `<br><small>${esc(b.tasksNote)}</small>` : ''}`],
  ['평가 점수', b => { const e = evalOf(b); return `<b>${e.total}점</b> <br><small>국어 영역 ${e.area}점, 과제 ${e.task}점, AI ${e.ai}점</small>`; }],
  ['본문 구성', b => esc(b.structure)],
  ['쪽수 · 정가', b => `${b.pages ? b.pages + '쪽' : '—'} · ${esc(b.price)}`],
  ['AI 대응', b => `<span class="lv y">${ai(b)[0]}</span><br>${esc(b.ai.note)}`],
  ...AREAS.map(([k, l]) => [l, b => `${cell(b, k)}${b.areaNotes && b.areaNotes[k] ? `<br><small>${esc(b.areaNotes[k])}</small>` : ''}`]),
  ['판매 지표', b => `YES24 판매지수 ${nf(M(b).yes24.index)}<br>알라딘 세일즈포인트 ${nf(M(b).aladin.point)}<br><small>${esc(M(b).asof)} 기준</small>`],
  ['리뷰', b => { const m = M(b); return `${kyoboTxt(m)}<br>YES24 리뷰 ${m.yes24.reviews}건 · 한줄평 ${m.yes24.oneline}건<br>알라딘 100자평 ${m.aladin.short}건${rt(m.aladin.shortRating)}${b.reviewSummary ? `<br><small>${esc(b.reviewSummary)}</small>` : ''}`; }],
  ['목차', b => `<div class="toccell">${tocHtml(b)}</div>`],
  ['맞는 수업', b => (b.fit || []).map(esc).join('<br>') || '—'],
  ['살펴볼 점', b => (b.watch || []).map(esc).join('<br>') || '—'],
  ['분석', b => `<a href="#b-${esc(b.id)}">상세 분석 보기</a>`]
];
let cmpMsg = '';
function viewCompare(go) {
  const sel = picks.map(byId).filter(Boolean);
  if (go && sel.length >= 2) {
    $('#app').innerHTML = `
  <section class="cmphead">
    <h1>나란히 비교</h1>
    <p>${sel.length}권 비교 결과. <a class="btn sm" href="#compare">← 다시 고르기</a></p>
  </section>
  <div class="scroll"><table><thead><tr><th></th>${sel.map(b => `<th>${esc(fullTitle(b))}<br><small>${esc(who(b))}</small></th>`).join('')}</tr></thead>
  <tbody>${ROWS.map(([k, f]) => `<tr><th>${k}</th>${sel.map(b => `<td>${f(b)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    return;
  }
  const all = [...BOOKS].sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title, 'ko'));
  const n = sel.length;
  $('#app').innerHTML = `
  <section class="cmphead">
    <h1>나란히 비교</h1>
    <p>비교할 교재를 2~${MAX}권 눌러 선택한 뒤 <b>비교하기</b>를 누르세요. 다시 누르면 선택이 풀려요.</p>
  </section>
  <div class="selbar">
    <span><b>${n}</b> / ${MAX}권 선택${n ? ': ' + sel.map(b => esc(b.title)).join(', ') : ''}</span>
    <span>${n ? '<button class="btn sm" data-clear="1">선택 해제</button>' : ''}<a class="btn go${n >= 2 ? '' : ' off'}" href="${n >= 2 ? '#compare/go' : '#compare'}" aria-disabled="${n < 2}">비교하기 →</a></span>
  </div>
  ${cmpMsg ? `<p class="selmsg">${cmpMsg}</p>` : ''}
  <div class="add">${all.map(b => { const i = picks.indexOf(b.id); return `<button class="${i >= 0 ? 'on' : ''}" data-sel="${esc(b.id)}" aria-pressed="${i >= 0}">${i >= 0 ? `<em class="selno">${i + 1}</em>` : ''}${esc(fullTitle(b))}<small>${esc(b.date.slice(0, 7).replace('-', '.'))} · ${esc(who(b))} · ${esc(b.structure)} · ${ai(b)[0]}</small></button>`; }).join('')}</div>`;
  cmpMsg = '';
}

/* ---------- 강원대 교재와 비교 ---------- */
const KW = {
  title: 'AI 시대의 대학 국어', subtitle: '읽고, 쓰고, 말하는 힘', authors: '남기택·최도식·김영일 (강원대학교 자유전공학부)',
  version: '2026년 12월 19일 원고', pages: 376, price: '', chapters: 21, ai: 'chapter',
  structure: '5부 21장 + 부록 5',
  aiText: 'AI 전용 3장(2·17·18장) + 모든 장에 ‘AI 연계 활동’ + 과제마다 AI 사용 수준(사용 불가·보조 허용·적극 활용) 표시',
  areas: {read: 2, process: 2, academic: 2, practical: 2, speak: 2, norms: 2, cite: 2},
  evidence: {process: '7장 문장 다듬기와 고쳐 쓰기 · 8장 글의 구상과 개요 · 12장 글의 기술 양식', read: '9장 자료와 매체 읽기 · 10장 비판적 읽기 · 11장 요약과 논평', speak: '19장 발표 · 20장 토론', norms: '4~7장 맞춤법·띄어쓰기·표준어·문장', cite: '3장 글쓰기의 윤리: 인용과 표절', academic: '13장 논증하는 글 · 14장 학술 보고서 · 15장 서평과 비평문', practical: '16장 성찰 에세이와 자기소개서 · 21장 정책 제안서'},
  toc: ['머리말', '들어가며: 대학에서 읽고 쓰고 말한다는 것', '제1부 AI 시대의 교양과 글쓰기', ' 1장 글쓰기는 왜 필요한가', ' 2장 생성형 AI의 이해와 윤리', ' 3장 글쓰기의 윤리: 인용과 표절', '제2부 대학 글쓰기의 기초', ' 4장 한글 맞춤법의 원리: 소리와 형태', ' 5장 헷갈리는 말과 띄어쓰기', ' 6장 표준어, 외래어 표기, 문장 부호', ' 7장 문장 다듬기와 고쳐 쓰기', '제3부 글의 구상과 자료 활용', ' 8장 글의 구상과 개요', ' 9장 자료와 매체 읽기', ' 10장 비판적 읽기', ' 11장 요약과 논평', '제4부 학술적 글쓰기의 실제', ' 12장 글의 기술 양식과 설명하는 글', ' 13장 논증하는 글', ' 14장 학술 보고서', ' 15장 서평과 비평문', ' 16장 성찰 에세이와 자기소개서', ' 17장 AI와 함께 과제 쓰기', ' 18장 AI로 고치고 평가받기', '제5부 프레젠테이션과 발표', ' 19장 발표', ' 20장 토론', ' 21장 글쓰기 프로젝트: AI와 함께 푸는 우리 지역 문제', '부록', ' 부록 1. 자주 틀리는 표기 모음', ' 부록 2. 평가 기준표', ' 부록 3. 활동지', ' 부록 4. 정답과 해설', ' 부록 5. 참고문헌']
};
const kwBook = () => ({tasks: 2, tasksNote: '모든 장에 ‘AI 연계 활동’, 부록 활동지·평가 기준표·정답과 해설.', id: 'kw', href: '#mine', title: KW.title, edition: '집필 중 원고', date: '2026-12-19', school: '강원대학교', publisher: '', structure: KW.structure, pages: +mine.pages || KW.pages, price: mine.price ? nf(+String(mine.price).replace(/[^0-9]/g, '')) + '원' : '정가 미정', usedAt: '강원대학교 (집필 중)', kind: '대학 교재', focus: '글쓰기+말하기', ai: {level: mine.ai}, areas: {...mine.areas}, summary: '남기택·최도식·김영일 지음. ' + KW.aiText + '.', market: null, toc: KW.toc});
const kwMine = () => ({title: KW.title, pages: String(KW.pages), price: KW.price, chapters: String(KW.chapters), ai: KW.ai, areas: {...KW.areas}});
let mine = null;
try { mine = JSON.parse(localStorage.getItem('gy-mine-kw3') || 'null'); } catch (e) {}
if (!mine || !mine.areas) mine = kwMine();
const saveMine = () => { try { localStorage.setItem('gy-mine-kw3', JSON.stringify(mine)); } catch (e) {} };
const selHtml = (name, val, opts) => `<select name="${name}">${opts.map(([v, l]) => `<option value="${v}"${String(val) === String(v) ? ' selected' : ''}>${l}</option>`).join('')}</select>`;
const tocHas = (b, re) => b.toc.some(l => re.test(l));
function kwFindings() {
  const n = BOOKS.length, by = id => BOOKS.find(b => b.id === id);
  const all6 = BOOKS.filter(b => AREAS.every(([k]) => b.areas[k] === 2)).length;
  const five = BOOKS.filter(b => AREAS.filter(([k]) => b.areas[k] === 2).length === AREAS.length - 1);
  const maxP = BOOKS.reduce((a, b) => (b.pages > a.pages ? b : a));
  const aiBody = BOOKS.filter(b => ai(b)[2] >= 3).length, aiNone = BOOKS.filter(b => ai(b)[2] === 0).length;
  const whole = BOOKS.filter(b => b.ai && b.ai.level === 'whole');
  const cnt = re => BOOKS.filter(b => tocHas(b, re)).length;
  const link = b => `<a href="#b-${esc(b.id)}">${esc(fullTitle(b))}</a>`;
  const g = by('ai-gicho-2026'), t = by('taehak-ai-2024');
  const kwB = kwBook(), kwE = evalOf(kwB);
  const all = [...BOOKS, kwB].sort((x, y) => evalOf(y).total - evalOf(x).total || (x.id === 'kw' ? -1 : 1));
  const kwRank = 1 + BOOKS.filter(b => evalOf(b).total > kwE.total).length;
  const rowsR = all.map(b => { const e = evalOf(b), r = 1 + all.filter(x => evalOf(x).total > e.total).length; const nm = b.id === 'kw' ? '강원대 『AI 시대의 대학 국어』 (원고)' : `${link(b)} <small>${esc(who(b))}</small>`; return `<tr${b.id === 'kw' ? ' class="kwrow"' : ''}><td>${r}</td><th>${nm}</th><td>${e.area}</td><td>${e.task}</td><td>${e.ai}</td><td><b>${e.total}</b></td></tr>`; }).join('');
  return `
  <h2 class="h2s">평가 점수 (31종 모두 같은 기준)</h2>
  <p class="evbig"><b>${kwE.total}</b>점 / 100 <small>31종 중 ${kwRank}위</small></p>
  <p class="note">국어 7개 영역 70점, 학습 활동과 과제 10점, AI 글쓰기 20점.</p>
  <details><summary class="note">점수 기준 보기</summary>${rubricHtml()}</details>
  <details class="kwtoc" open><summary>31종 점수 순위표</summary>
  <div class="scroll"><table class="minet"><thead><tr><th>순위</th><th>교재</th><th>국어 7개 영역 (70점)</th><th>학습 활동, 과제 (10점)</th><th>AI 글쓰기 (20점)</th><th>합계 (100점)</th></tr></thead><tbody>${rowsR}</tbody></table></div></details>
  <h2 class="h2s">한눈에 보기</h2>
  <ul class="kwlist">
    <li><b>영역</b>: 7개 영역을 모두 장 단위로 다룸. 30종 중 7개 모두 ‘다룸’인 교재 ${all6}권. 6개 ‘다룸’인 교재 ${five.length}권(${five.map(link).join(', ')})</li>
    <li><b>AI</b>: 30종 중 본문에 AI 장·절이 있는 교재 ${aiBody}권, AI 없음 ${aiNone}권. 책 전체가 AI인 ${whole.length}권(${whole.map(link).join(', ')})은 읽기 자료·말하기 없음</li>
    <li><b>분량</b>: ${KW.pages}쪽 · ${KW.chapters}장. 30종 최대 ${maxP.pages}쪽(${link(maxP)}), 중앙값 ${median(BOOKS.map(b => b.pages))}쪽. 장 수도 30종보다 많음</li>
  </ul>
  <h2 class="h2s">30종에서 드문 강점</h2>
  <ul class="kwlist">
    <li>과제별 AI 사용 수준 3단계 표시: 30종 목차·책소개에서 찾지 못함</li>
    <li>면접: 목차에 둔 교재 ${cnt(/면접/)}권</li>
    <li>전 문항 정답·해설 부록: 정답을 실은 교재 ${cnt(/정답/)}권</li>
    <li>서평: ${cnt(/서평/)}권 · 요약: ${cnt(/요약/)}권 · 토론: ${cnt(/토론/)}권</li>
  </ul>
  <h2 class="h2s">구성이 겹치는 장</h2>
  <ul class="kwlist">
    <li><b>21장 지역 프로젝트</b> ↔ ${link(g)} (${esc(g.publisher)}, ${esc(g.date.slice(0, 7).replace('-', '.'))}) 8장: ${g.toc.filter(l => /^ 8\.\d/.test(l)).map(l => esc(l.trim().replace(/ \(\d+\)$/, '').replace(/^8\.\d\. /, ''))).join(' → ')}</li>
    <li><b>21장·19~20장</b> ↔ ${link(t)} 2부 PBL: 문제 발견 → 팀 프로젝트·프레젠테이션 → 기획안</li>
    <li>차별화 지점: 정책 제안서·카드 뉴스, 강원 지역 사례</li>
  </ul>`;
}
function viewMine() {
  const m = mine;
  $('#app').innerHTML = `
  <section class="cmphead">
    <h1>강원대 교재와 비교</h1>
    <p class="kwtitle">『${esc(KW.title)}』 <span>${esc(KW.subtitle)}</span></p>
    <ul class="lead">
      <li>${esc(KW.authors)} · ${esc(KW.version)}</li>
      <li>${esc(KW.structure)} · ${KW.pages}쪽 · ${esc(KW.aiText)}</li>
    </ul>
  </section>
  <div id="kwFind">${kwFindings()}</div>
  <div id="mineOut"></div>
  <details class="kwtoc"><summary>강원대 교재 차례</summary><ul class="toc">${KW.toc.map(l => `<li class="d${l.startsWith(' ') ? 1 : 0}">${esc(l.trim())}</li>`).join('')}</ul></details>
  <details class="kwedit"><summary>값을 바꿔서 다시 비교해 보기</summary>
  <p class="note">원고가 바뀌면 여기서 고치면 됨. 고친 값은 이 브라우저에만 저장.</p>
  <form id="mineForm" class="mine" onsubmit="return false">
    <div class="mf"><label>교재 이름</label><input name="title" value="${esc(m.title)}"></div>
    <div class="mf"><label>쪽수</label><input name="pages" inputmode="numeric" value="${esc(m.pages)}"></div>
    <div class="mf"><label>정가(원)</label><input name="price" inputmode="numeric" value="${esc(m.price)}" placeholder="미정"></div>
    <div class="mf"><label>본문 장 수</label><input name="chapters" inputmode="numeric" value="${esc(m.chapters)}"></div>
    <div class="mf"><label>AI 대응</label>${selHtml('ai', m.ai, [['whole', 'AI 중심 교재'], ['chapter', 'AI 단원 있음'], ['section', 'AI 절 있음'], ['mention', 'AI는 책 소개에만'], ['none', '없음']])}</div>
    ${AREAS.map(([k, l]) => `<div class="mf"><label>${l}</label>${selHtml('a-' + k, m.areas[k], [[2, '다룸'], [1, '일부'], [0, '없음']])}</div>`).join('')}
  </form>
  <button class="btn sm" id="kwReset" type="button">원고 값으로 되돌리기</button>
  </details>`;
  const form = $('#mineForm');
  const read = () => {
    const f = new FormData(form);
    mine = {title: f.get('title'), pages: f.get('pages'), price: f.get('price'), chapters: f.get('chapters'), ai: f.get('ai'), areas: Object.fromEntries(AREAS.map(([k]) => [k, +f.get('a-' + k)]))};
    saveMine(); drawMine();
  };
  form.addEventListener('input', read); form.addEventListener('change', read);
  $('#kwReset').addEventListener('click', () => { mine = kwMine(); saveMine(); viewMine(); });
  drawMine();
}
function drawMine() {
  const m = mine;
  const n = BOOKS.length;
  const cnt = k => BOOKS.filter(b => b.areas[k] === 2).length;
  const newer = BOOKS.filter(b => yr(b) >= 2025);
  const aiShare = Math.round(100 * BOOKS.filter(b => ai(b)[2] >= 3).length / n), aiNew = Math.round(100 * newer.filter(b => ai(b)[2] >= 3).length / newer.length);
  const medPages = median(BOOKS.map(b => b.pages)), medPrice = median(BOOKS.map(priceNum));
  const mp = +m.pages || null, mpr = +String(m.price).replace(/[^0-9]/g, '') || null;
  const rows = AREAS.map(([k, l]) => {
    const c = cnt(k), p = Math.round(100 * c / n), v = +m.areas[k];
    const flag = v < 2 && p >= 50 ? '<span class="lv n">다수 교재가 다룸</span>' : v === 2 && p < 35 ? '<span class="lv y">차별점</span>' : '';
    const ev = (v === 2 && KW.areas[k] === 2 && KW.evidence[k]) ? `<br><small class="ev">${esc(KW.evidence[k])}</small>` : '';
    return `<tr><th>${l}</th><td>${LV[v] ? LV[v][0].replace('목차·소개에 없음', '없음') : '—'}${ev}</td><td><span class="pbar"><i style="width:${p}%"></i></span>${p}% (${c}권)</td><td>${flag}</td></tr>`;
  }).join('');
  const myScore = AREAS.reduce((s, [k]) => s + (+m.areas[k] || 0), 0);
  const similar = BOOKS.map(b => ({b, d: AREAS.reduce((s, [k]) => s + Math.abs((b.areas[k] || 0) - (+m.areas[k] || 0)), 0) + Math.abs(ai(b)[2] - (AI[m.ai] || AI.none)[2]) / 2}))
    .sort((x, y) => x.d - y.d || y.b.date.localeCompare(x.b.date)).slice(0, 5);
  const pg = BOOKS.map(b => b.pages).filter(Boolean), pr = BOOKS.map(priceNum).filter(Boolean);
  $('#mineOut').innerHTML = `
  <h2 class="h2s">영역별 비교</h2>
  <div class="scroll"><table class="minet"><thead><tr><th>영역</th><th>강원대 교재</th><th>30종 중 ‘다룸’ 비율</th><th>판단</th></tr></thead><tbody>${rows}</tbody></table></div>
  <h2 class="h2s">분량·가격·AI</h2>
  <div class="scroll"><table class="minet"><thead><tr><th>항목</th><th>강원대 교재</th><th>30종 기준</th></tr></thead><tbody>
    <tr><th>쪽수</th><td>${mp ? mp + '쪽' : '—'}</td><td>중앙값 ${medPages}쪽 (최소 ${Math.min(...pg)} · 최대 ${Math.max(...pg)})</td></tr>
    <tr><th>정가</th><td>${mpr ? nf(mpr) + '원' : '—'}</td><td>중앙값 ${nf(medPrice)}원 (최저 ${nf(Math.min(...pr))} · 최고 ${nf(Math.max(...pr))})</td></tr>
    <tr><th>본문 구성</th><td>${+m.chapters ? +m.chapters + '장' : '—'}</td><td>교재별 ‘본문 구성’은 목록·상세 화면 참고</td></tr>
    <tr><th>AI 단원 있음</th><td>${(AI[m.ai] || AI.none)[0]}</td><td>전체 ${aiShare}% · 2025년 이후 출간 ${aiNew}%</td></tr>
    <tr><th>영역 점수(0~${AMAX})</th><td>${myScore}</td><td>중앙값 ${median(BOOKS.map(score))}</td></tr>
  </tbody></table></div>
  <h2 class="h2s">구성이 가장 비슷한 교재 5종</h2>
  <ol class="sim">${similar.map(({b}) => `<li><a href="#b-${esc(b.id)}">${esc(fullTitle(b))}</a> <small>${esc(who(b))} · ${esc(b.structure)} · ${ai(b)[0]}</small> <button class="btn sm" data-pick="${esc(b.id)}" aria-pressed="${picks.includes(b.id)}">${picks.includes(b.id) ? '비교에서 빼기' : '비교에 담기'}</button></li>`).join('')}</ol>
  <p class="note">유사도: 7개 영역 판정 차이 합 + AI 단계 차이(가중 0.5). 같으면 최신 교재 우선.</p>`;
}

/* ---------- 라우팅 ---------- */
function route() {
  const h = location.hash.slice(1) || 'list';
  ['#navList', '#navCmp', '#navMine'].forEach(s => $(s) && $(s).removeAttribute('aria-current'));
  if (h.startsWith('b-') && byId(h.slice(2))) viewBook(byId(h.slice(2)));
  else if (h === 'compare' || h === 'compare/go') { $('#navCmp').setAttribute('aria-current', 'page'); viewCompare(h === 'compare/go'); }
  else if (h === 'mine') { $('#navMine').setAttribute('aria-current', 'page'); viewMine(); }
  else { $('#navList').setAttribute('aria-current', 'page'); viewList(); }
}
const rerender = () => { const y = scrollY; route(); scrollTo(0, y); };

document.addEventListener('click', e => {
  const t = e.target.closest('button'); if (!t) return;
  if (t.dataset.sel) {
    const id = t.dataset.sel;
    if (picks.includes(id)) picks = picks.filter(x => x !== id);
    else if (picks.length >= MAX) cmpMsg = `최대 ${MAX}권까지 선택할 수 있어요. 선택된 교재를 다시 눌러 해제한 뒤 고르세요.`;
    else picks.push(id);
    savePicks(); rerender();
  } else if (t.dataset.clear) { picks = []; savePicks(); rerender(); }
  else if (t.dataset.pick) { togglePick(t.dataset.pick); rerender(); }
  else if (t.dataset.reset) { Object.assign(st, {q: '', yr: '전체', kind: '전체', focus: '전체', ai: '전체', need: [], sort: 'new'}); rerender(); }
  else if (t.dataset.need) {
    const k = t.dataset.need;
    st.need = st.need.includes(k) ? st.need.filter(x => x !== k) : [...st.need, k];
    t.setAttribute('aria-pressed', st.need.includes(k)); drawCards();
  } else if (t.dataset.f) {
    st[t.dataset.f] = t.dataset.v;
    document.querySelectorAll(`.chip[data-f="${t.dataset.f}"]`).forEach(c => c.setAttribute('aria-pressed', c === t));
    drawCards();
  }
});
addEventListener('hashchange', () => { route(); scrollTo(0, 0); });

addEventListener('claude:export', e => e.detail.setRows('#app', BOOKS.map(b => Object.assign({
  제목: fullTitle(b), 부제: b.subtitle || '', 대학: b.school || '', 사용처: b.usedAt, 유형: b.kind, 성격: b.focus, 저자: b.authors, 출판사: b.publisher, 출간일: b.date, 본문구성: b.structure, 쪽수: b.pages || '', 정가: b.price, ISBN: b.isbn,
  AI: ai(b)[0] + ' — ' + b.ai.note
}, Object.fromEntries(AREAS.map(([k, l]) => [l, LV[b.areas[k]][0]])), {
  'YES24 판매지수': M(b).yes24?.index ?? '', '알라딘 세일즈포인트': M(b).aladin?.point ?? '', '교보 리뷰': M(b).kyobo?.reviews ?? '', '교보 평점': M(b).kyobo?.rating ?? '', 'YES24 리뷰': M(b).yes24?.reviews ?? '', 'YES24 한줄평': M(b).yes24?.oneline ?? '', '알라딘 100자평': M(b).aladin?.short ?? '', 리뷰요지: b.reviewSummary || '', 기준일: M(b).asof || '',
  목차: b.toc.map(t => t.trim()).join(' / '), 출처: b.sources.map(s => s.url).join(' ')
}))));

Promise.all(['data/books.json', 'data/excluded.json'].map(u => fetch(u + '?v=20261219o', {cache: 'no-cache'}).then(r => { if (!r.ok) throw new Error(u); return r.json(); })))
  .then(([b, x]) => { BOOKS = b; EXCL = x; picks = picks.filter(byId); savePicks(); route(); })
  .catch(() => { $('#app').innerHTML = '<p class="empty">교재 데이터 불러오기 실패. 파일을 바로 열었다면 로컬 서버나 GitHub Pages로 열기 (README 참고).</p>'; });
}
