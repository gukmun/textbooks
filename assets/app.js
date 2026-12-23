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
    <div class="c-meta"><span>${esc(b.date.slice(0, 7).replace('-', '.'))}</span><span>${esc(who(b))}</span><span class="evs">${b.id === 'kw' ? '참고 ' : ''}${evalOf(b).total}/18</span></div>
    <h3><a href="${b.href || '#b-' + esc(b.id)}">${esc(b.title)}</a>${b.edition ? ` <small class="ed">${esc(b.edition)}</small>` : ''}</h3>
    <dl class="c-facts"><dt>구성</dt><dd>${esc(b.structure)}</dd><dt>분량</dt><dd>${pgTxt(b)} · ${esc(b.price)}</dd><dt>사용처</dt><dd>${esc(b.usedAt)}</dd></dl>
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
    <p class="kicker">대학생 대상 교양국어 교재 · 2020년 이후 출간</p>
    <h1>교양국어 교재 <em>${n}종</em>,<br>한눈에 비교</h1>
    <p class="sub">서점 원문 목차와 출판사 소개로 분석. 강원대 교재(집필 중)와 같은 기준으로 견줌.</p>
    <div class="stats">
      <div><strong>${n}</strong>교재</div>
      <div><strong>${uniN}</strong>대학</div>
      <div class="hot"><strong>${aiN}</strong>AI 단원 있음</div>
      <div><strong>${newN}</strong>2025년 이후</div>
    </div>
    <div class="quick">
      <a href="#glance"><b>한눈에 보기</b><span>영역 지도표, 판매 순위, 대학 지도</span></a>
      <a href="#find"><b>단원 찾기</b><span>‘표절’, ‘토론’이 어느 책 몇 장에</span></a>
      <a href="#reco"><b>맞춤 추천</b><span>우리 수업 조건에 맞는 교재</span></a>
      <a href="#mine" class="kw"><b>강원대 교재와 비교</b><span>31종 순위, 강점, 겹치는 장</span></a>
    </div>
  </section>
  <section class="lbar" aria-label="검색과 정렬">
    <input id="q" type="search" placeholder="교재 이름, 대학, 저자, 목차로 찾기" value="${esc(st.q)}" aria-label="검색">
      <select class="chip" id="sort" aria-label="정렬">
        ${[['new', '최신순'], ['eval', '내용 범위 점수 높은 순'], ['old', '오래된 순'], ['title', '제목 가나다순'], ['school', '대학 가나다순'], ['cover', '다루는 영역 많은 순'], ['pages', '쪽수 많은 순'], ['price', '정가 낮은 순'], ['yes', 'YES24 판매지수 높은 순'], ['ala', '알라딘 세일즈포인트 높은 순'], ['rev', '리뷰 많은 순']].map(([v, l]) => `<option value="${v}"${st.sort === v ? ' selected' : ''}>${l}</option>`).join('')}
      </select>
    <span id="count" class="count"></span>
  </section>
  <details class="more"${st.kind !== '전체' || st.focus !== '전체' || st.yr !== '전체' || st.ai !== '전체' || st.need.length ? ' open' : ''}><summary>조건으로 좁히기 <small>유형, 출간 연도, AI, 다루는 영역</small></summary>
  <section class="filters" aria-label="분류">
    <span class="fl">유형</span><div class="fv">${chips('kind', ['전체', ...KINDS], st.kind, o => countBy('kind', o))}</div>
    <span class="fl">과목 성격</span><div class="fv">${chips('focus', ['전체', ...FOCUS], st.focus, o => countBy('focus', o))}</div>
    <span class="fl">출간</span><div class="fv">${chips('yr', ['전체', '2025~2026년', '2023~2024년', '2020~2022년'], st.yr)}</div>
    <span class="fl">AI</span><div class="fv">${chips('ai', ['전체', 'AI 단원 있음', 'AI 조금이라도', 'AI 없음'], st.ai)}</div>
    <span class="fl">꼭 다룰 영역</span><div class="fv">${AREAS.map(([k, l]) => `<button class="chip" data-need="${k}" aria-pressed="${st.need.includes(k)}">${l}</button>`).join('')}</div>
    <span class="fl"></span><div class="fv"><button class="btn reset" data-reset="1">조건 초기화</button></div>
  </section></details>
  

  <div class="list" id="list"></div>
  ${EXCL.length ? `<details class="excl"><summary>제외한 교재 ${EXCL.length}건과 이유</summary><ul>${EXCL.map(x => `<li><b>${esc(x.title)}</b> — ${esc(x.reason)}${x.url ? ` <a href="${esc(x.url)}" target="_blank" rel="noopener">출처</a>` : ''}</li>`).join('')}</ul></details>` : ''}`;
  drawCards();
  $('#q').addEventListener('input', e => { st.q = e.target.value; drawCards(); });
  $('#sort').addEventListener('change', e => { st.sort = e.target.value; drawCards(); });
}
const score = b => AREAS.reduce((s, [k]) => s + (b.areas[k] || 0), 0);
/* 내용 범위 점수: 9개 항목을 똑같이 0·1·2점. 가중치 없음. 18점 만점 */
const aiPt = b => { const v = ai(b)[2]; return v >= 3 ? 2 : v >= 1 ? 1 : 0; };
const ITEMS = () => [...AREAS.map(([k, l]) => [l, b => b.areas[k] || 0]), ['학습 활동, 과제', b => b.tasks || 0], ['AI 글쓰기', aiPt]];
const evalOf = b => ({total: ITEMS().reduce((t, [, f]) => t + f(b), 0)});
const rankOf = b => 1 + BOOKS.filter(x => evalOf(x).total > evalOf(b).total).length;
const AREA_DESC = {read: '비판적 읽기, 요약, 읽기 자료', process: '주제 정하기, 개요, 단락, 고쳐 쓰기', academic: '보고서, 논문, 서평', practical: '자기소개서, 기획서', speak: '발표, 토론', norms: '맞춤법, 띄어쓰기, 문장', cite: '인용, 참고문헌, 표절'};
const rubricHtml = () => `<table class="minet rub2"><thead><tr><th>항목</th><th>판정에 쓰는 단원</th></tr></thead><tbody>${AREAS.map(([k, l]) => `<tr><th>${l}</th><td>${AREA_DESC[k]}</td></tr>`).join('')}
<tr><th>학습 활동, 과제</th><td>연습문제, 실습 과제, 활동, 프로젝트, 활동지</td></tr>
<tr><th>AI 글쓰기</th><td>AI 활용법, AI 윤리, AI와 함께 쓰기</td></tr></tbody></table>
<h3 class="h3s">점수 매기는 법</h3>
<ul class="kwlist">
<li>9개 항목 모두 같은 방식: <b>장으로 다룸 2점, 절이나 일부로 다룸 1점, 없음 0점</b>. 18점 만점</li>
<li>AI 글쓰기도 같은 방식: AI 장이나 절이 있으면 2점, 제목이나 책 소개에만 있으면 1점, 없으면 0점</li>
<li>판정 자료: 서점에 실린 원문 목차와 출판사 소개만. 판정 근거는 교재마다 상세 화면에 적음</li>
<li>점수가 같으면 같은 순위</li>
</ul>
<h3 class="h3s">왜 이렇게 매겼나</h3>
<ul class="kwlist">
<li><b>항목마다 가중치를 두지 않음.</b> 어느 영역이 더 중요한지는 대학과 수업마다 달라서, 비중을 정하는 순간 만든 사람의 판단이 들어감. 9개를 똑같이 2점으로 두어 ‘얼마나 넓게 다루는가’만 셈</li>
<li><b>항목은 대학 교양 의사소통 교육의 세 기능(읽기, 쓰기, 말하기)에 기반 지식(어문 규범, 연구 윤리)을 더해 나눔.</b> 쓰기는 대부분의 교재가 ‘글쓰기 과정 → 학술적 글 → 실용적 글’로 짜여 있어 세 갈래로 나눔. 여기에 연습할 거리(과제)와 AI 대응을 더함</li>
<li><b>누구나 다시 확인할 수 있는 자료만 씀.</b> 목차와 출판사 소개는 서점에서 누구나 볼 수 있어, 같은 기준이면 같은 점수가 나옴</li>
<li><b>판매량, 가격, 출간 연도, 출판사는 넣지 않음.</b> 교재 내용만 비교</li>
<li><b>이 점수가 재지 않는 것:</b> 설명의 깊이, 문장과 예문의 질, 실제 수업에서의 효과. 점수는 ‘다루는 범위가 얼마나 넓은가’이지 ‘좋은 교재인가’가 아님</li>
<li><b>강원대 원고는 순위에 넣지 않음.</b> 아직 출간 전이고 만든 쪽이 직접 판정했기 때문. 같은 기준을 적용한 결과만 참고로 함께 보여 줌</li>
</ul>`;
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
      <dt>쪽수</dt><dd>${pgTxt(b)}</dd>
      <dt>정가</dt><dd>${esc(b.price)}</dd>
      <dt>ISBN</dt><dd>${esc(b.isbn)}</dd>
    </dl>
  </section>
  <section class="sec"><h2>한눈에</h2><p>${esc(b.summary)}</p></section>
  <section class="sec"><h2>내용 범위 점수</h2><div><p class="evbig"><b>${evalOf(b).total}</b> / 18점 <small>30종 중 ${rankOf(b)}위</small></p>
    <table class="minet scopet"><tbody>${ITEMS().map(([l, f]) => `<tr><th>${l}</th><td>${['없음', '일부', '다룸'][f(b)]}</td><td>${f(b)}점</td></tr>`).join('')}</tbody></table>
    <details><summary class="note">점수 기준과 이유 보기</summary>${rubricHtml()}</details></div></section>
  ${b.tasksNote ? `<section class="sec"><h2>학습 활동, 과제</h2><div><p>${['없음', '일부', '장마다 있음'][b.tasks || 0]}</p><p class="note">${esc(b.tasksNote)}</p></div></section>` : ''}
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
    <a class="btn" href="#plan-${esc(b.id)}">15주 강의계획서 초안</a>
  </div>`;
}

/* ---------- 나란히 비교 ---------- */
const ROWS = [
  ['사용처', b => esc(b.usedAt)],
  ['유형 · 성격', b => `${esc(b.kind)} · ${esc(b.focus)}`],
  ['출판사 · 출간일', b => `${esc(b.publisher)}<br>${esc(b.date)}`],
  ['내용 범위 점수', b => `<b>${evalOf(b).total} / 18점</b><br><small>30종 중 ${rankOf(b)}위</small>`],
  ['학습 활동, 과제', b => `${['없음', '일부', '있음'][b.tasks || 0]}${b.tasksNote ? `<br><small>${esc(b.tasksNote)}</small>` : ''}`],
  ['본문 구성', b => esc(b.structure)],
  ['쪽수 · 정가', b => `${pgTxt(b)} · ${esc(b.price)}`],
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
  version: '2026년 12월 23일 수정본', pages: 357, bodyPages: 308, appxPages: 42, price: '', chapters: 21, ai: 'chapter',
  structure: '5부 21장 + 부록 5',
  aiText: 'AI 전용 3장(2·17·18장) + 모든 장에 ‘AI 연계 활동’ + 과제마다 AI 사용 수준(사용 불가·보조 허용·적극 활용) 표시',
  areas: {read: 2, process: 2, academic: 2, practical: 2, speak: 2, norms: 2, cite: 2},
  evidence: {process: '7장 문장 다듬기와 고쳐 쓰기 · 8장 글의 구상과 개요 · 12장 글의 기술 양식', read: '9장 자료와 매체 읽기 · 10장 비판적 읽기 · 11장 요약과 논평', speak: '19장 발표 · 20장 토론', norms: '4~7장 맞춤법·띄어쓰기·표준어·문장', cite: '3장 글쓰기의 윤리: 인용과 표절', academic: '13장 논증하는 글 · 14장 학술 보고서 · 15장 서평과 비평문', practical: '16장 성찰 에세이와 자기소개서 · 21장 정책 제안서'},
  toc: ['머리말', '들어가며: 대학에서 읽고 쓰고 말한다는 것', '제1부 AI 시대의 교양과 글쓰기', ' 1장 글쓰기는 왜 필요한가', ' 2장 생성형 AI의 이해와 윤리', ' 3장 글쓰기의 윤리: 인용과 표절', '제2부 대학 글쓰기의 기초', ' 4장 한글 맞춤법의 원리: 소리와 형태', ' 5장 헷갈리는 말과 띄어쓰기', ' 6장 표준어, 외래어 표기, 문장 부호', ' 7장 문장 다듬기와 고쳐 쓰기', '제3부 글의 구상과 자료 활용', ' 8장 글의 구상과 개요', ' 9장 자료와 매체 읽기', ' 10장 비판적 읽기', ' 11장 요약과 논평', '제4부 학술적 글쓰기의 실제', ' 12장 글의 기술 양식과 설명하는 글', ' 13장 논증하는 글', ' 14장 학술 보고서', ' 15장 서평과 비평문', ' 16장 성찰 에세이와 자기소개서', ' 17장 AI와 함께 과제 쓰기', ' 18장 AI로 고치고 평가받기', '제5부 프레젠테이션과 발표', ' 19장 발표', ' 20장 토론', ' 21장 글쓰기 프로젝트: AI와 함께 푸는 우리 지역 문제', '부록', ' 부록 1. 자주 틀리는 표기 모음', ' 부록 2. 평가 기준표', ' 부록 3. 활동지', ' 부록 4. 정답과 해설', ' 부록 5. 참고문헌']
};
const pgTxt = b => b.pages ? `${b.pages}쪽${b.bodyPages ? ` (본문 ${b.bodyPages}쪽)` : ''}` : '—';
const kwBook = () => ({tasks: 2, tasksNote: '모든 장에 ‘AI 연계 활동’, 부록 활동지·평가 기준표·정답과 해설.', id: 'kw', href: '#mine', title: KW.title, edition: '집필 중 원고', date: '2026-12-23', school: '강원대학교 삼척캠퍼스', publisher: '', structure: KW.structure, pages: +mine.pages || KW.pages, bodyPages: KW.bodyPages, price: mine.price ? nf(+String(mine.price).replace(/[^0-9]/g, '')) + '원' : '정가 미정', usedAt: '강원대학교 삼척캠퍼스 (집필 중)', kind: '대학 교재', focus: '글쓰기+말하기', ai: {level: mine.ai}, areas: {...mine.areas}, summary: '남기택·최도식·김영일 지음. ' + KW.aiText + '.', market: null, toc: KW.toc});
const kwMine = () => ({title: KW.title, pages: String(KW.pages), price: KW.price, chapters: String(KW.chapters), ai: KW.ai, areas: {...KW.areas}});
let mine = null;
try { mine = JSON.parse(localStorage.getItem('gy-mine-kw4') || 'null'); } catch (e) {}
if (!mine || !mine.areas) mine = kwMine();
const saveMine = () => { try { localStorage.setItem('gy-mine-kw4', JSON.stringify(mine)); } catch (e) {} };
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
  const kwB = kwBook();
  const nArea = BOOKS.filter(x => AREAS.every(([k]) => x.areas[k] === 2)).length;
  const nTask = BOOKS.filter(x => x.tasks === 2).length;
  const nAi = BOOKS.filter(x => ai(x)[2] >= 3).length;
  const nAll = BOOKS.filter(x => AREAS.every(([k]) => x.areas[k] === 2) && x.tasks === 2 && ai(x)[2] >= 3).length;
  return `
  <h2 class="h2s">30종과 같은 기준으로 본 범위</h2>
  <div class="scroll"><table class="minet scopet"><thead><tr><th>기준</th><th>강원대 교재</th><th>30종 중 같은 교재</th></tr></thead><tbody>
    <tr><th>국어 7개 영역(읽기, 쓰기 기초, 학술적 글쓰기, 실용적 글쓰기, 말하기, 어문 규범, 인용과 연구 윤리)을 모두 장으로 다룸</th><td>${AREAS.every(([k]) => kwB.areas[k] === 2) ? '예' : '아니요'}</td><td>${nArea}권</td></tr>
    <tr><th>학습 활동, 과제가 장마다 있음</th><td>${kwB.tasks === 2 ? '예' : '아니요'}</td><td>${nTask}권</td></tr>
    <tr><th>AI 단원이 있음</th><td>${ai(kwB)[2] >= 3 ? '예' : '아니요'}</td><td>${nAi}권</td></tr>
    <tr><th>세 가지를 모두 갖춤</th><td>예</td><td>${nAll}권</td></tr>
  </tbody></table></div>
  <p class="note">교재 목차와 출판사 소개로 판정. 각 교재가 어느 영역을 다루는지는 <a href="#glance">한눈에 보기의 영역 지도표</a>에서 31종을 나란히 볼 수 있음.</p>
  <h2 class="h2s">내용 범위 순위 (30종)</h2>
  <p class="note">9개 항목을 똑같이 0~2점으로 매긴 18점 만점. 강원대 원고는 출간 전이라 순위에서 빼고, 같은 기준을 적용한 결과를 빨간 줄로 함께 표시.</p>
  ${(() => {
    const kwT = evalOf(kwB).total;
    const sorted = [...BOOKS].sort((x, y) => evalOf(y).total - evalOf(x).total || y.date.localeCompare(x.date));
    let placed = false, out = '';
    const kwRow = `<tr class="kwrow"><td>참고</td><th>강원대 『AI 시대의 대학 국어』 <small>원고, 순위 미산정</small></th>${ITEMS().map(([, f]) => `<td>${f(kwB)}</td>`).join('')}<td><b>${kwT}</b></td></tr>`;
    sorted.forEach(b => {
      const t = evalOf(b).total;
      if (!placed && kwT >= t) { out += kwRow; placed = true; }
      out += `<tr><td>${rankOf(b)}</td><th><a href="#b-${esc(b.id)}">${esc(fullTitle(b))}</a> <small>${esc(who(b))}</small></th>${ITEMS().map(([, f]) => `<td class="v${f(b)}">${f(b)}</td>`).join('')}<td><b>${t}</b></td></tr>`;
    });
    if (!placed) out += kwRow;
    return `<div class="scroll"><table class="minet rank9"><thead><tr><th>순위</th><th>교재</th>${AREAS.map(([k]) => `<th>${SHORT[k]}</th>`).join('')}<th>과제</th><th>AI</th><th>합계</th></tr></thead><tbody>${out}</tbody></table></div>`;
  })()}
  <details><summary class="note">점수 기준과 이유 보기</summary>${rubricHtml()}</details>
  <h2 class="h2s">한눈에 보기</h2>
  <ul class="kwlist">
    <li><b>영역</b>: 7개 영역을 모두 장 단위로 다룸. 30종 중 7개 모두 ‘다룸’인 교재 ${all6}권. 6개 ‘다룸’인 교재 ${five.length}권(${five.map(link).join(', ')})</li>
    <li><b>AI</b>: 30종 중 본문에 AI 장·절이 있는 교재 ${aiBody}권, AI 없음 ${aiNone}권. 책 전체가 AI인 ${whole.length}권(${whole.map(link).join(', ')})은 읽기 자료·말하기 없음</li>
    <li><b>분량</b>: 전체 ${KW.pages}쪽(본문 ${KW.bodyPages}쪽, 부록 ${KW.appxPages}쪽) · ${KW.chapters}장. 30종 최대 ${maxP.pages}쪽(${link(maxP)}), 중앙값 ${median(BOOKS.map(b => b.pages))}쪽. 장 수도 30종보다 많음</li>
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
    <dl class="kwfacts">
      <dt>지은이</dt><dd>남기택, 최도식, 김영일 (강원대학교 자유전공학부)</dd>
      <dt>원고</dt><dd>2026년 12월 23일 수정본</dd>
      <dt>구성</dt><dd>5부 21장, 부록 5</dd>
      <dt>분량</dt><dd>전체 ${KW.pages}쪽 (본문 ${KW.bodyPages}쪽, 부록 ${KW.appxPages}쪽)</dd>
      <dt>AI</dt><dd>AI 전용 3장(2장, 17장, 18장), 모든 장에 AI 연계 활동</dd>
      <dt>과제</dt><dd>과제마다 AI 사용 수준 표시 (사용 불가, 보조 허용, 적극 활용)</dd>
    </dl>
    <p style="margin:14px 0 0"><a class="btn" href="#plan-kw">15주 강의계획서 초안</a> <a class="btn" href="#glance">31종 지도표에서 보기</a></p>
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
    const flag = v < 2 && p >= 50 ? `<span class="lv n">보완 필요: 30종 중 ${c}권이 다루는데 강원대는 ${v === 1 ? '일부만' : '안'} 다룸</span>` : v === 2 && p < 35 ? `<span class="lv y">강원대 강점: 30종 중 ${c}권만 다룸</span>` : '';
    const ev = (v === 2 && KW.areas[k] === 2 && KW.evidence[k]) ? `<br><small class="ev">${esc(KW.evidence[k])}</small>` : '';
    return `<tr><th>${l}</th><td>${LV[v] ? LV[v][0].replace('목차·소개에 없음', '없음') : '—'}${ev}</td><td><span class="pbar"><i style="width:${p}%"></i></span>${p}% (${c}권)</td><td>${flag}</td></tr>`;
  }).join('');
  const myScore = AREAS.reduce((s, [k]) => s + (+m.areas[k] || 0), 0);
  const similar = BOOKS.map(b => ({b, d: AREAS.reduce((s, [k]) => s + Math.abs((b.areas[k] || 0) - (+m.areas[k] || 0)), 0) + Math.abs(ai(b)[2] - (AI[m.ai] || AI.none)[2]) / 2}))
    .sort((x, y) => x.d - y.d || y.b.date.localeCompare(x.b.date)).slice(0, 5);
  const pg = BOOKS.map(b => b.pages).filter(Boolean), pr = BOOKS.map(priceNum).filter(Boolean);
  $('#mineOut').innerHTML = `
  <h2 class="h2s">영역별 비교</h2>
  <div class="scroll"><table class="minet"><thead><tr><th>영역</th><th>강원대 교재</th><th>다른 교재 30종 중 다루는 책</th><th>강원대 교재의 위치</th></tr></thead><tbody>${rows}</tbody></table></div>
  <h2 class="h2s">분량·가격·AI</h2>
  <div class="scroll"><table class="minet"><thead><tr><th>항목</th><th>강원대 교재</th><th>30종 기준</th></tr></thead><tbody>
    <tr><th>쪽수</th><td>${mp ? mp + '쪽' : '—'}</td><td>중앙값 ${medPages}쪽 (최소 ${Math.min(...pg)} · 최대 ${Math.max(...pg)})</td></tr>
    <tr><th>정가</th><td>${mpr ? nf(mpr) + '원' : '—'}</td><td>중앙값 ${nf(medPrice)}원 (최저 ${nf(Math.min(...pr))} · 최고 ${nf(Math.max(...pr))})</td></tr>
    <tr><th>본문 구성</th><td>${+m.chapters ? +m.chapters + '장' : '—'}</td><td>교재별 ‘본문 구성’은 목록·상세 화면 참고</td></tr>
    <tr><th>AI 단원 있음</th><td>${(AI[m.ai] || AI.none)[0]}</td><td>전체 ${aiShare}% · 2025년 이후 출간 ${aiNew}%</td></tr>
    <tr><th>장으로 다루는 국어 영역 (7개 중)</th><td>${AREAS.filter(([k]) => +m.areas[k] === 2).length}개</td><td>중앙값 ${median(BOOKS.map(b => AREAS.filter(([k]) => b.areas[k] === 2).length))}개</td></tr>
  </tbody></table></div>
  <h2 class="h2s">구성이 가장 비슷한 교재 5종</h2>
  <ol class="sim">${similar.map(({b}) => `<li><a href="#b-${esc(b.id)}">${esc(fullTitle(b))}</a> <small>${esc(who(b))} · ${esc(b.structure)} · ${ai(b)[0]}</small> <button class="btn sm" data-pick="${esc(b.id)}" aria-pressed="${picks.includes(b.id)}">${picks.includes(b.id) ? '비교에서 빼기' : '비교에 담기'}</button></li>`).join('')}</ol>
  <p class="note">유사도: 7개 영역 판정 차이 합 + AI 단계 차이(가중 0.5). 같으면 최신 교재 우선.</p>`;
}

/* ---------- 라우팅 ---------- */
/* ---------- 한눈에 보기: 지도표 · 판매 순위 · 대학 지도 ---------- */
const UNI = {
  '서울대학교': [37.4599, 126.9519], '충남대학교': [36.3664, 127.3445], '충북대학교': [36.6286, 127.4565],
  '부산외국어대학교': [35.2645, 129.0889], '호남대학교': [35.1714, 126.7986], '동서대학교': [35.1456, 129.0074],
  '울산대학교': [35.5437, 129.2563], '한경국립대학교': [37.0122, 127.2637], '경기대학교': [37.3007, 127.0353],
  '서울과학기술대학교': [37.6317, 127.0773], '한양대학교': [37.5577, 127.0453], '인천대학교': [37.3754, 126.6328],
  '성신여자대학교': [37.5911, 127.0221], '서강대학교': [37.5509, 126.941], '홍익대학교 세종캠퍼스': [36.6213, 127.2875],
  '국민대학교': [37.6107, 126.9971], '건국대학교 글로컬캠퍼스': [36.9727, 127.8724], '경북대학교': [35.8889, 128.6104],
  '경희대학교': [37.5966, 127.0518], '중앙대학교': [37.5049, 126.957], '가톨릭관동대학교': [37.738, 128.877],
  '강원대학교 삼척캠퍼스': [37.452, 129.163]
};
const REGION = {
  '서울': ['서울대학교', '서울과학기술대학교', '한양대학교', '성신여자대학교', '서강대학교', '국민대학교', '경희대학교', '중앙대학교'],
  '경기·인천': ['경기대학교', '한경국립대학교', '인천대학교'],
  '강원': ['강원대학교 삼척캠퍼스', '가톨릭관동대학교'],
  '충청': ['충남대학교', '충북대학교', '홍익대학교 세종캠퍼스', '건국대학교 글로컬캠퍼스'],
  '경상': ['경북대학교', '울산대학교', '부산외국어대학교', '동서대학교'],
  '전라': ['호남대학교']
};
const merc = l => Math.log(Math.tan(Math.PI / 4 + l * Math.PI / 360));
const proj = ([la, lo]) => [93 * (lo - 126.15) + 74, -5371.034 * merc(la) + 3930.06];

function mapHtml() {
  if (!window.KMAP) return '';
  const by = {};
  BOOKS.forEach(b => { if (b.school && UNI[b.school]) (by[b.school] = by[b.school] || []).push(b); });
  const pts = Object.entries(UNI).map(([u, ll]) => {
    const [x, y] = proj(ll), bs = by[u] || [], kw = u === '강원대학교 삼척캠퍼스';
    if (!bs.length && !kw) return '';
    const r = kw ? 9 : 5 + bs.length * 2;
    const tip = kw ? '강원대학교 삼척캠퍼스: AI 시대의 대학 국어 (집필 중)' : `${u}: ${bs.map(b => b.title).join(', ')}`;
    return `<a href="${kw ? '#mine' : '#b-' + esc(bs[0].id)}" class="mpt${kw ? ' kw' : ''}" data-u="${esc(u)}">${kw ? `<circle class="pulse" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="16"/>` : ''}<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}"><title>${esc(tip)}</title></circle>${kw ? `<text x="${(x - 14).toFixed(1)}" y="${(y + 4).toFixed(1)}" text-anchor="end">강원대 삼척캠퍼스</text>` : ''}</a>`;
  }).join('');
  const side = Object.entries(REGION).map(([rg, us]) => `<div class="rg"><h4>${rg}</h4><ul>${us.map(u => {
    if (u === '강원대학교 삼척캠퍼스') return `<li class="kw" data-u="${esc(u)}"><b>강원대학교 삼척캠퍼스</b><a href="#mine">AI 시대의 대학 국어 (집필 중)</a></li>`;
    const bs = by[u] || []; if (!bs.length) return '';
    return `<li data-u="${esc(u)}"><b>${esc(u)}</b>${bs.map(b => `<a href="#b-${esc(b.id)}">${esc(fullTitle(b))}</a>`).join('')}</li>`;
  }).join('')}</ul></div>`).join('');
  return `<div class="mapwrap"><svg class="kmap" viewBox="${KMAP.viewBox}" role="img" aria-label="교재를 펴낸 대학 지도">
    ${KMAP.paths.map(([id, d]) => `<path d="${d}"/>`).join('')}${pts}</svg>
    <div class="mapside">${side}</div></div>
  <p class="note">점 크기 = 그 대학 교재 수. 빨간 점 = 강원대학교 삼척캠퍼스(집필 중인 교재). 대학 출판·편찬 교재만 표시(시중 교재 제외). 지도: svg-maps(CC BY 4.0).</p>`;
}

function heatHtml() {
  const kwB = kwBook();
  const all = [kwB, ...BOOKS].map(b => ({b, e: evalOf(b)}));
  const cols = [...AREAS.map(([k, l]) => [k, SHORT[k]]), ['tasks', '과제'], ['ai', 'AI']];
  const sk = st.heat || 'date';
  const val = (o, k) => k === 'total' ? o.e.total : k === 'ai' ? ai(o.b)[2] : k === 'tasks' ? (o.b.tasks || 0) : (o.b.areas[k] || 0);
  all.sort((x, y) => (x.b.id === 'kw' ? -1 : y.b.id === 'kw' ? 1 : 0) || (sk === 'date' ? y.b.date.localeCompare(x.b.date) : val(y, sk) - val(x, sk) || y.b.date.localeCompare(x.b.date)));
  const lvCls = v => ['h0', 'h1', 'h2'][v];
  const aiCls = v => v >= 3 ? 'h2' : v >= 1 ? 'h1' : 'h0';
  const aiTxt = v => ['', '언급', '제목', '단원', '중심'][v];
  const cnt = k => BOOKS.filter(b => (k === 'ai' ? ai(b)[2] >= 3 : k === 'tasks' ? b.tasks === 2 : b.areas[k] === 2)).length;
  const head = `<tr><th class="hb">교재 <small>(열 이름을 누르면 정렬)</small></th>${cols.map(([k, l]) => `<th><button class="hs${sk === k ? ' on' : ''}" data-heat="${k}">${l}</button></th>`).join('')}<th><button class="hs${sk === 'total' ? ' on' : ''}" data-heat="total">점수</button></th></tr>
  <tr class="hcnt"><td>30종 중 ‘다룸’</td>${cols.map(([k]) => `<td>${cnt(k)}</td>`).join('')}<td></td></tr>`;
  const rows = all.map(({b, e}) => `<tr${b.id === 'kw' ? ' class="kwrow"' : ''}><th class="hb"><a href="${b.id === 'kw' ? '#mine' : '#b-' + esc(b.id)}">${esc(b.id === 'kw' ? '강원대 『AI 시대의 대학 국어』' : b.title)}</a><small>${esc(b.id === 'kw' ? '강원대 삼척캠퍼스 (집필 중)' : who(b))}</small></th>${cols.map(([k]) => {
    if (k === 'ai') { const v = ai(b)[2]; return `<td class="${aiCls(v)}" title="${ai(b)[0]}">${aiTxt(v)}</td>`; }
    const v = k === 'tasks' ? (b.tasks || 0) : (b.areas[k] || 0);
    return `<td class="${lvCls(v)}" title="${['없음', '일부', '다룸'][v]}"></td>`;
  }).join('')}<td class="hsc"><b>${e.total}</b></td></tr>`).join('');
  return `<div class="hlegend"><span class="hk h2"></span>다룸 <span class="hk h1"></span>일부 <span class="hk h0"></span>없음</div>
  <div class="scroll"><table class="heat"><thead>${head}</thead><tbody>${rows}</tbody></table></div>`;
}

function salesHtml() {
  const rows = BOOKS.map(b => ({b, y: M(b).yes24.index || 0, a: M(b).aladin.point || 0})).sort((x, y) => y.y - x.y || y.a - x.a);
  const maxY = Math.max(...rows.map(r => r.y)), maxA = Math.max(...rows.map(r => r.a));
  const asof = M(BOOKS[0]).asof;
  return `<p class="note">순위는 YES24 판매지수 기준. 오른쪽 알라딘 세일즈포인트는 다른 서점의 참고 수치(순위에는 안 씀). ${esc(asof.replace(/-/g, '.'))} 수집.</p>
  <div class="sales shead"><span></span><span>교재</span><span></span><b>YES24<br>판매지수</b><span class="sa">알라딘<br>세일즈포인트(참고)</span></div>
  <ol class="sales">${rows.map((r, i) => `<li><span class="rk${i < 3 ? ' top' : ''}">${i + 1}</span><a href="#b-${esc(r.b.id)}">${esc(fullTitle(r.b))}<small>${esc(who(r.b))}</small></a>
    <span class="sb"><i style="width:${maxY ? 100 * r.y / maxY : 0}%"></i></span><b>${r.y ? nf(r.y) : '—'}</b><span class="sa">${r.a ? nf(r.a) : '—'}</span></li>`).join('')}</ol>`;
}

function viewGlance() {
  $('#app').innerHTML = `
  <section class="cmphead"><h1>한눈에 보기</h1><p>31종을 한 화면에. 표의 칸이나 지도의 점을 누르면 그 교재로 이동.</p></section>
  <nav class="jump"><a href="#g-heat">영역 지도표</a><a href="#g-sales">판매 순위</a><a href="#g-map">대학 지도</a></nav>
  <section id="g-heat"><h2 class="h2s">영역 지도표</h2>${heatHtml()}</section>
  <section id="g-sales"><h2 class="h2s">판매 순위</h2>${salesHtml()}</section>
  <section id="g-map"><h2 class="h2s">교재를 펴낸 대학</h2>${mapHtml()}</section>`;
}

/* ---------- 단원 찾기 ---------- */
const FIND_CHIPS = ['표절', '인용', '토론', '발표', '자기소개서', '요약', '개요', '서평', '보고서', '맞춤법', '퇴고', 'AI', '프롬프트', '이메일', '기획서'];
function findHtml(q) {
  q = (q || '').trim();
  if (!q) return '<p class="note">위 검색창에 단어를 넣거나 예시 단어를 누르세요.</p>';
  const re = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  const hl = t => esc(t).replace(new RegExp(esc(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), m => `<mark>${m}</mark>`);
  const books = [kwBook(), ...BOOKS];
  const res = books.map(b => {
    const lines = b.toc.map(l => ({t: l.trim(), d: l.length - l.trimStart().length}));
    const hits = [];
    lines.forEach((l, i) => {
      if (!re.test(l.t)) return;
      let par = ''; for (let j = i - 1; j >= 0; j--) if (lines[j].d < l.d) { par = lines[j].t; break; }
      hits.push({t: l.t, par});
    });
    return {b, hits};
  }).filter(r => r.hits.length).sort((x, y) => (x.b.id === 'kw' ? -1 : y.b.id === 'kw' ? 1 : 0) || y.hits.length - x.hits.length);
  const total = res.reduce((s, r) => s + r.hits.length, 0);
  if (!res.length) return `<p class="fsum">‘${esc(q)}’: 31종 목차에 없음.</p>`;
  return `<p class="fsum">‘${esc(q)}’: <b>${res.length}</b>종 목차에서 <b>${total}</b>개 항목</p>
  <div class="fres">${res.map(({b, hits}) => `<article${b.id === 'kw' ? ' class="kw"' : ''}><h3><a href="${b.id === 'kw' ? '#mine' : '#b-' + esc(b.id)}">${esc(b.id === 'kw' ? '강원대 『AI 시대의 대학 국어』' : fullTitle(b))}</a> <small>${esc(b.id === 'kw' ? '강원대 삼척캠퍼스 (집필 중)' : who(b))} · ${hits.length}곳</small></h3>
    <ul>${hits.map(h => `<li>${h.par ? `<span class="par">${esc(h.par)} ›</span> ` : ''}${hl(h.t)}</li>`).join('')}</ul></article>`).join('')}</div>`;
}
function viewFind() {
  $('#app').innerHTML = `
  <section class="cmphead"><h1>단원 찾기</h1><p>31종 목차 전체에서 단원 이름을 찾음. 다른 대학은 이 주제를 몇 장에서 어떻게 다루나.</p></section>
  <div class="fbox"><input id="fq" type="search" placeholder="예: 표절, 토론, 자기소개서" value="${esc(st.fq || '')}" autocomplete="off">
  <div class="fchips">${FIND_CHIPS.map(w => `<button class="chip" data-fw="${w}" aria-pressed="${st.fq === w}">${w}</button>`).join('')}</div></div>
  <div id="fout">${findHtml(st.fq)}</div>`;
  const inp = $('#fq');
  inp.addEventListener('input', () => { st.fq = inp.value; $('#fout').innerHTML = findHtml(st.fq); document.querySelectorAll('[data-fw]').forEach(c => c.setAttribute('aria-pressed', c.dataset.fw === st.fq)); });
}

/* ---------- 맞춤 추천 ---------- */
const NEEDS = [...AREAS.map(([k, l]) => [k, l]), ['tasks', '학습 활동, 과제'], ['aiu', 'AI 단원']];
const hasNeed = (b, k) => k === 'aiu' ? ai(b)[2] >= 3 : k === 'tasks' ? b.tasks === 2 : b.areas[k] === 2;
function recoHtml() {
  const need = st.rneed || [], maxP = +st.rpage || 0, from = +st.ryear || 0;
  if (!need.length && !maxP && !from) return '<p class="note">조건을 하나 이상 고르면 맞는 순서대로 보여 줌.</p>';
  const pool = BOOKS.filter(b => (!maxP || (b.pages && b.pages <= maxP)) && (!from || yr(b) >= from));
  const res = pool.map(b => ({b, ok: need.filter(k => hasNeed(b, k)).length})).sort((x, y) => y.ok - x.ok || y.b.date.localeCompare(x.b.date)).slice(0, 10);
  if (!res.length) return '<p class="fsum">조건에 맞는 교재 없음. 쪽수나 연도 조건을 풀어 보세요.</p>';
  const full = res.filter(r => r.ok === need.length).length;
  return `<p class="fsum">${need.length ? `고른 조건 ${need.length}개를 모두 갖춘 교재 <b>${full}</b>종.` : ''} 맞는 순 상위 ${res.length}종.</p>
  <ol class="reco">${res.map(({b, ok}, i) => `<li><span class="rk${ok === need.length && need.length ? ' top' : ''}">${i + 1}</span><div><h3><a href="#b-${esc(b.id)}">${esc(fullTitle(b))}</a> <small>${esc(who(b))} · ${esc(b.date.slice(0, 4))} · ${b.pages ? b.pages + '쪽' : ''}</small></h3>
    ${need.length ? `<p class="rok"><b>${ok}/${need.length}</b> ${need.map(k => `<span class="${hasNeed(b, k) ? 'y' : 'n'}">${hasNeed(b, k) ? '✓' : '✗'} ${esc(NEEDS.find(n => n[0] === k)[1])}</span>`).join('')}</p>` : ''}</div>
    <button class="btn sm" data-pick="${esc(b.id)}" aria-pressed="${picks.includes(b.id)}">${picks.includes(b.id) ? '비교에서 빼기' : '비교에 담기'}</button></li>`).join('')}</ol>`;
}
function viewReco() {
  const need = st.rneed || [];
  $('#app').innerHTML = `
  <section class="cmphead"><h1>맞춤 추천</h1><p>우리 수업에 꼭 필요한 것을 고르면, 그 조건을 많이 갖춘 교재부터 보여 줌.</p></section>
  <div class="filters">
    <span class="fl">꼭 있어야 할 것</span><div class="fv">${NEEDS.map(([k, l]) => `<button class="chip" data-rn="${k}" aria-pressed="${need.includes(k)}">${l}</button>`).join('')}</div>
    <span class="fl">쪽수</span><div class="fv">${[['0', '상관없음'], ['250', '250쪽 이하'], ['300', '300쪽 이하'], ['350', '350쪽 이하']].map(([v, l]) => `<button class="chip" data-rp="${v}" aria-pressed="${String(st.rpage || '0') === v}">${l}</button>`).join('')}</div>
    <span class="fl">출간</span><div class="fv">${[['0', '전체'], ['2024', '2024년 이후'], ['2025', '2025년 이후']].map(([v, l]) => `<button class="chip" data-ry="${v}" aria-pressed="${String(st.ryear || '0') === v}">${l}</button>`).join('')}</div>
  </div>
  <div id="rout">${recoHtml()}</div>`;
}

/* ---------- 15주 강의계획서 ---------- */
const SKIP = /^(머리말|서문|머리글|책머리|들어가며|들어가는|일러두기|차례|목차|참고\s?문헌|찾아보기|부록|별첨|정답|제시문|집필진|「|나가며|강의를 시작|생성형 AI 시대의 대학 글쓰기$)/;
function planUnits(b) {
  const L = b.toc.map(l => ({t: l.trim(), d: l.length - l.trimStart().length}));
  const top = L.filter(l => l.d === 0 && !SKIP.test(l.t));
  let lvl = 0;
  if (top.length < 6 && L.some(l => l.d === 1)) lvl = 1;
  const units = [];
  let cur = null, part = '';
  L.forEach(l => {
    if (l.d < lvl) { part = l.t; cur = null; return; }
    if (l.d === lvl) { if (SKIP.test(l.t)) { cur = null; return; } cur = {t: l.t, part, subs: []}; units.push(cur); return; }
    if (cur && l.d === lvl + 1) cur.subs.push(l.t);
  });
  return units;
}
function planWeeks(b) {
  const u = planUnits(b), N = 12;
  if (!u.length) return [];
  let groups = [];
  if (u.length <= N) {
    const w = u.map(x => ({x, n: 1}));
    let left = N - u.length;
    while (left > 0) { const t = w.slice().sort((a, c) => (c.x.subs.length + 1) / (c.n + 1) - (a.x.subs.length + 1) / (a.n + 1))[0]; t.n++; left--; }
    w.forEach(({x, n}) => { const per = Math.ceil(x.subs.length / n) || 0; for (let i = 0; i < n; i++) groups.push({title: x.t + (n > 1 ? ` (${i + 1}/${n})` : ''), part: x.part, subs: x.subs.slice(i * per, (i + 1) * per)}); });
  } else {
    const per = u.length / N;
    for (let i = 0; i < N; i++) { const s = u.slice(Math.round(i * per), Math.round((i + 1) * per)); groups.push({title: s.map(x => x.t).join(' / '), part: s[0].part, subs: s.flatMap(x => x.subs).slice(0, 6)}); }
  }
  const weeks = [{w: 1, title: '오리엔테이션', subs: ['수업 목표와 평가 방법 안내', '진단 글쓰기']}];
  groups.slice(0, 6).forEach((g, i) => weeks.push({w: i + 2, ...g}));
  weeks.push({w: 8, title: '중간 평가', subs: [], ex: true});
  groups.slice(6, 12).forEach((g, i) => weeks.push({w: i + 9, ...g}));
  weeks.push({w: 15, title: '기말 평가', subs: [], ex: true});
  return weeks;
}
function viewPlan(b) {
  const isKw = b.id === 'kw', name = isKw ? '강원대 『AI 시대의 대학 국어』' : fullTitle(b);
  const weeks = planWeeks(b);
  const txt = weeks.map(w => `${w.w}주\t${w.title}\t${(w.subs || []).join(', ')}`).join('\n');
  $('#app').innerHTML = `
  <section class="cmphead"><h1>15주 강의계획서 초안</h1><p><b>${esc(name)}</b> 목차로 만든 초안. 1주 오리엔테이션, 8주 중간, 15주 기말 평가.</p>
  <p class="dact" style="margin:12px 0 0"><button class="btn solid" id="cpy">표 복사하기</button> <a class="btn" href="${isKw ? '#mine' : '#b-' + esc(b.id)}">← 교재로 돌아가기</a></p></section>
  <div class="scroll"><table class="minet plan"><thead><tr><th>주차</th><th>단원</th><th>세부 내용</th></tr></thead><tbody>${weeks.map(w => `<tr${w.ex ? ' class="ex"' : ''}><td>${w.w}주</td><th>${w.part && !w.ex ? `<small>${esc(w.part)}</small>` : ''}${esc(w.title)}</th><td>${(w.subs || []).map(esc).join(', ')}</td></tr>`).join('')}</tbody></table></div>
  <p class="note">교재 목차 분량에 맞춰 주차를 나눔. 복사한 표는 한글·워드·엑셀에 바로 붙여 넣을 수 있음.</p>`;
  $('#cpy').addEventListener('click', () => {
    const done = () => { $('#cpy').textContent = '복사됨 ✓'; };
    try { navigator.clipboard.writeText('주차\t단원\t세부 내용\n' + txt).then(done, () => {}); } catch (e) {}
  });
}

function route() {
  const h = location.hash.slice(1) || 'list';
  ['#navList', '#navGl', '#navFind', '#navReco', '#navCmp', '#navMine'].forEach(s => $(s) && $(s).removeAttribute('aria-current'));
  if (h.startsWith('b-') && byId(h.slice(2))) viewBook(byId(h.slice(2)));
  else if (h === 'compare' || h === 'compare/go') { $('#navCmp').setAttribute('aria-current', 'page'); viewCompare(h === 'compare/go'); }
  else if (h === 'glance') { $('#navGl').setAttribute('aria-current', 'page'); viewGlance(); }
  else if (h === 'find') { $('#navFind').setAttribute('aria-current', 'page'); viewFind(); }
  else if (h === 'reco') { $('#navReco').setAttribute('aria-current', 'page'); viewReco(); }
  else if (h.startsWith('plan-')) { const id = h.slice(5); const b = id === 'kw' ? kwBook() : byId(id); if (b) viewPlan(b); else viewList(); }
  else if (h === 'mine') { $('#navMine').setAttribute('aria-current', 'page'); viewMine(); }
  else { $('#navList').setAttribute('aria-current', 'page'); viewList(); }
}
const rerender = () => { const y = scrollY; route(); scrollTo(0, y); };

document.addEventListener('click', e => {
  const t = e.target.closest('button'); if (!t) return;
  if (t.dataset.heat) { st.heat = t.dataset.heat; const y = scrollY; viewGlance(); scrollTo(0, y); return; }
  if (t.dataset.fw) { st.fq = st.fq === t.dataset.fw ? '' : t.dataset.fw; $('#fq').value = st.fq; $('#fout').innerHTML = findHtml(st.fq); document.querySelectorAll('[data-fw]').forEach(c => c.setAttribute('aria-pressed', c.dataset.fw === st.fq)); return; }
  if (t.dataset.rn || t.dataset.rp || t.dataset.ry) {
    if (t.dataset.rn) { const k = t.dataset.rn, n = st.rneed || []; st.rneed = n.includes(k) ? n.filter(x => x !== k) : [...n, k]; }
    if (t.dataset.rp) st.rpage = t.dataset.rp;
    if (t.dataset.ry) st.ryear = t.dataset.ry;
    const y = scrollY; viewReco(); scrollTo(0, y); return;
  }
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

Promise.all(['data/books.json', 'data/excluded.json'].map(u => fetch(u + '?v=20261223d', {cache: 'no-cache'}).then(r => { if (!r.ok) throw new Error(u); return r.json(); })))
  .then(([b, x]) => { BOOKS = b; EXCL = x; picks = picks.filter(byId); savePicks(); route(); })
  .catch(() => { $('#app').innerHTML = '<p class="empty">교재 데이터 불러오기 실패. 파일을 바로 열었다면 로컬 서버나 GitHub Pages로 열기 (README 참고).</p>'; });
}
