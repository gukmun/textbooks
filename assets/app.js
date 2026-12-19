// 교양국어 교재 비교 — 데이터: data/books.json, data/excluded.json
{
const AREAS = [
  ['read', '읽기 자료'],
  ['speak', '말하기·발표·토론'],
  ['norms', '맞춤법·문장'],
  ['cite', '인용·연구윤리'],
  ['academic', '보고서·논문'],
  ['practical', '자기소개서 등 실용문']
];
const LV = {2: ['다룸', 'y'], 1: ['일부', 'p'], 0: ['목차·소개에 없음', 'n']};
const AI = {
  whole:   ['책 전체가 AI', 'hot', 4],
  chapter: ['AI 장 있음', 'hot', 3],
  section: ['AI 절 있음', 'hot', 3],
  title:   ['제목에 AI', 'warm', 2],
  topic:   ['AI를 읽기 주제로', 'warm', 1],
  mention: ['소개에서 언급', 'cool', 1],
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
let mine = null;
try { mine = JSON.parse(localStorage.getItem('gy-mine') || 'null'); } catch (e) {}
const saveMine = () => { try { localStorage.setItem('gy-mine', JSON.stringify(mine)); } catch (e) {} };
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
  if (st.ai === 'AI 장·절 이상' && ai(b)[2] < 3) return false;
  if (st.ai === 'AI 언급 이상' && ai(b)[2] < 1) return false;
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
  const dots = AREAS.map(([k, l]) => { const v = b.areas[k]; return `<i class="dot ${LV[v][1]}" title="${l}: ${LV[v][0]}"></i>`; }).join('');
  const covered = AREAS.filter(([k]) => b.areas[k] === 2).map(([, l]) => l).join(' · ') || '‘다룸’ 영역 없음';
  return `<article class="card">
    <div class="c-meta"><span>${esc(b.date.slice(0, 7).replace('-', '.'))}</span><span>${esc(who(b))}</span></div>
    <h3><a href="#b-${esc(b.id)}">${esc(b.title)}</a>${b.edition ? ` <small class="ed">${esc(b.edition)}</small>` : ''}</h3>
    <dl class="c-facts"><dt>구성</dt><dd>${esc(b.structure)}</dd><dt>분량</dt><dd>${b.pages ? b.pages + '쪽' : '—'} · ${esc(b.price)}</dd><dt>사용처</dt><dd>${esc(b.usedAt)}</dd></dl>
    <div class="tags"><span class="ai ${a[1]}">${a[0]}</span><span class="tag">${esc(b.kind)}</span><span class="tag">${esc(b.focus)}</span></div>
    <div class="dots" aria-label="영역 요약">${dots}<small>${covered}</small></div>
    <p>${esc(b.summary)}</p>
    <div class="mline"><span>YES24 판매지수 <b>${nf(M(b).yes24.index)}</b></span><span>알라딘 <b>${nf(M(b).aladin.point)}</b></span><span>리뷰 <b>${revTotal(b)}</b>건</span></div>
    <div class="foot">
      <a class="btn solid" href="#b-${esc(b.id)}">분석 보기</a>
      <button class="btn" data-pick="${esc(b.id)}" aria-pressed="${on}">${on ? '비교에서 빼기' : '비교에 담기'}</button>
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
      <div class="hot"><strong>${aiN}</strong>AI 장·절 이상</div>
      <div><strong>${newN}</strong>2025년 이후 출간</div>
    </div>
  </section>
  <section class="filters" aria-label="검색과 분류">
    <label class="fl" for="q">검색</label>
    <div class="fv"><input id="q" type="search" placeholder="제목, 대학, 저자, 목차" value="${esc(st.q)}"></div>
    <span class="fl">유형</span><div class="fv">${chips('kind', ['전체', ...KINDS], st.kind, o => countBy('kind', o))}</div>
    <span class="fl">과목 성격</span><div class="fv">${chips('focus', ['전체', ...FOCUS], st.focus, o => countBy('focus', o))}</div>
    <span class="fl">출간</span><div class="fv">${chips('yr', ['전체', '2025~2026년', '2023~2024년', '2020~2022년'], st.yr)}</div>
    <span class="fl">AI</span><div class="fv">${chips('ai', ['전체', 'AI 장·절 이상', 'AI 언급 이상', 'AI 없음'], st.ai)}</div>
    <span class="fl">꼭 다룰 영역</span><div class="fv">${AREAS.map(([k, l]) => `<button class="chip" data-need="${k}" aria-pressed="${st.need.includes(k)}">${l}</button>`).join('')}</div>
    <span class="fl">정렬</span>
    <div class="fv fv-end">
      <select class="chip" id="sort" aria-label="정렬">
        ${[['new', '최신순'], ['old', '오래된 순'], ['title', '제목 가나다순'], ['school', '대학 가나다순'], ['cover', '다루는 영역 많은 순'], ['pages', '쪽수 많은 순'], ['price', '정가 낮은 순'], ['yes', 'YES24 판매지수 높은 순'], ['ala', '알라딘 세일즈포인트 높은 순'], ['rev', '리뷰 많은 순']].map(([v, l]) => `<option value="${v}"${st.sort === v ? ' selected' : ''}>${l}</option>`).join('')}
      </select>
      <span id="count" class="count"></span>
      <button class="btn reset" data-reset="1">조건 초기화</button>
    </div>
  </section>
  <div class="legend"><i class="dot y"></i>다룸 <i class="dot p"></i>일부 <i class="dot n"></i>목차·소개에 없음 · 점 순서: ${AREAS.map(([, l]) => l).join(' → ')}</div>
  <div class="list" id="list"></div>
  ${EXCL.length ? `<details class="excl"><summary>제외한 교재 ${EXCL.length}건과 이유</summary><ul>${EXCL.map(x => `<li><b>${esc(x.title)}</b> — ${esc(x.reason)}${x.url ? ` <a href="${esc(x.url)}" target="_blank" rel="noopener">출처</a>` : ''}</li>`).join('')}</ul></details>` : ''}`;
  drawCards();
  $('#q').addEventListener('input', e => { st.q = e.target.value; drawCards(); });
  $('#sort').addEventListener('change', e => { st.sort = e.target.value; drawCards(); });
}
const score = b => AREAS.reduce((s, [k]) => s + (b.areas[k] || 0), 0);
const desc = (f) => (a, b) => (f(b) ?? -1) - (f(a) ?? -1);
function sorter() {
  const tie = (a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title, 'ko');
  const s = {
    new: tie,
    old: (a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title, 'ko'),
    title: (a, b) => a.title.localeCompare(b.title, 'ko') || tie(a, b),
    school: (a, b) => (a.school ? 0 : 1) - (b.school ? 0 : 1) || who(a).localeCompare(who(b), 'ko') || tie(a, b),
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
  $('#list').innerHTML = rows.length ? rows.map(card).join('') : '<p class="empty">조건에 맞는 교재 없음. 조건을 줄여 보세요.</p>';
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
function viewCompare() {
  const sel = picks.map(byId).filter(Boolean);
  const rest = BOOKS.filter(b => !picks.includes(b.id)).sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title, 'ko'));
  $('#app').innerHTML = `
  <section class="cmphead">
    <h1>나란히 비교</h1>
    <p>${sel.length ? `${sel.length}권 비교 중.${sel.length < MAX ? ` ${MAX - sel.length}권 더 담기 가능.` : ''}` : `아래에서 최대 ${MAX}권 선택.`}</p>
  </section>
  ${sel.length ? `<div class="picks">${sel.map(b => `<span class="pick">${esc(fullTitle(b))}<button data-pick="${esc(b.id)}" aria-label="${esc(b.title)} 빼기">✕</button></span>`).join('')}</div>
  <div class="scroll"><table><thead><tr><th></th>${sel.map(b => `<th>${esc(fullTitle(b))}<br><small>${esc(who(b))}</small></th>`).join('')}</tr></thead>
  <tbody>${ROWS.map(([k, f]) => `<tr><th>${k}</th>${sel.map(b => `<td>${f(b)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : ''}
  ${sel.length < MAX ? `<h2 style="font-size:20px;margin:24px 0 12px">교재 담기 <small class="count">최신순</small></h2>
  <div class="add">${rest.map(b => `<button data-pick="${esc(b.id)}">${esc(fullTitle(b))}<small>${esc(b.date.slice(0, 7).replace('-', '.'))} · ${esc(who(b))} · ${esc(b.structure)} · ${ai(b)[0]}</small></button>`).join('')}</div>` : ''}`;
}

/* ---------- 내 교재와 비교 ---------- */
const blankMine = () => ({title: '', pages: '', price: '', chapters: '', ai: 'none', areas: Object.fromEntries(AREAS.map(([k]) => [k, 0]))});
const selHtml = (name, val, opts) => `<select name="${name}">${opts.map(([v, l]) => `<option value="${v}"${String(val) === String(v) ? ' selected' : ''}>${l}</option>`).join('')}</select>`;
function viewMine() {
  const m = mine || blankMine();
  const medPages = median(BOOKS.map(b => b.pages)), medPrice = median(BOOKS.map(priceNum));
  $('#app').innerHTML = `
  <section class="cmphead">
    <h1>강원대 교재와 비교</h1>
    <ul class="lead">
      <li>집필 중인 강원대 교재의 영역·분량·AI 대응 입력 → 30종 대비 위치 확인</li>
      <li>입력값은 이 브라우저에만 저장(서버 전송 없음)</li>
    </ul>
  </section>
  <form id="mineForm" class="mine" onsubmit="return false">
    <div class="mf"><label>교재 이름</label><input name="title" value="${esc(m.title)}" placeholder="예: 강원대학교 대학 글쓰기"></div>
    <div class="mf"><label>쪽수</label><input name="pages" inputmode="numeric" value="${esc(m.pages)}" placeholder="30종 중앙값 ${medPages}"></div>
    <div class="mf"><label>정가(원)</label><input name="price" inputmode="numeric" value="${esc(m.price)}" placeholder="30종 중앙값 ${medPrice}"></div>
    <div class="mf"><label>본문 구성(장 수)</label><input name="chapters" inputmode="numeric" value="${esc(m.chapters)}" placeholder="예: 12"></div>
    <div class="mf"><label>AI 대응</label>${selHtml('ai', m.ai, [['whole', '책 전체가 AI'], ['chapter', 'AI 장 있음'], ['section', 'AI 절 있음'], ['mention', '언급 정도'], ['none', '없음']])}</div>
    ${AREAS.map(([k, l]) => `<div class="mf"><label>${l}</label>${selHtml('a-' + k, m.areas[k], [[2, '다룸'], [1, '일부'], [0, '없음']])}</div>`).join('')}
  </form>
  <div id="mineOut"></div>`;
  const form = $('#mineForm');
  const read = () => {
    const f = new FormData(form);
    mine = {title: f.get('title'), pages: f.get('pages'), price: f.get('price'), chapters: f.get('chapters'), ai: f.get('ai'), areas: Object.fromEntries(AREAS.map(([k]) => [k, +f.get('a-' + k)]))};
    saveMine(); drawMine();
  };
  form.addEventListener('input', read); form.addEventListener('change', read);
  drawMine();
}
function drawMine() {
  const m = mine || blankMine();
  const n = BOOKS.length;
  const cnt = k => BOOKS.filter(b => b.areas[k] === 2).length;
  const newer = BOOKS.filter(b => yr(b) >= 2025);
  const aiShare = Math.round(100 * BOOKS.filter(b => ai(b)[2] >= 3).length / n), aiNew = Math.round(100 * newer.filter(b => ai(b)[2] >= 3).length / newer.length);
  const medPages = median(BOOKS.map(b => b.pages)), medPrice = median(BOOKS.map(priceNum));
  const mp = +m.pages || null, mpr = +String(m.price).replace(/[^0-9]/g, '') || null;
  const rows = AREAS.map(([k, l]) => {
    const c = cnt(k), p = Math.round(100 * c / n), v = +m.areas[k];
    const flag = v < 2 && p >= 50 ? '<span class="lv n">다수 교재가 다룸</span>' : v === 2 && p < 35 ? '<span class="lv y">차별점</span>' : '';
    return `<tr><th>${l}</th><td>${LV[v] ? LV[v][0].replace('목차·소개에 없음', '없음') : '—'}</td><td><span class="pbar"><i style="width:${p}%"></i></span>${p}% (${c}권)</td><td>${flag}</td></tr>`;
  }).join('');
  const myScore = AREAS.reduce((s, [k]) => s + (+m.areas[k] || 0), 0);
  const similar = BOOKS.map(b => ({b, d: AREAS.reduce((s, [k]) => s + Math.abs((b.areas[k] || 0) - (+m.areas[k] || 0)), 0) + Math.abs(ai(b)[2] - (AI[m.ai] || AI.none)[2]) / 2}))
    .sort((x, y) => x.d - y.d || y.b.date.localeCompare(x.b.date)).slice(0, 5);
  const pg = BOOKS.map(b => b.pages).filter(Boolean), pr = BOOKS.map(priceNum).filter(Boolean);
  $('#mineOut').innerHTML = `
  <h2 class="h2s">영역별 비교${m.title ? ` · ${esc(m.title)}` : ''}</h2>
  <div class="scroll"><table class="minet"><thead><tr><th>영역</th><th>강원대 교재</th><th>30종 중 ‘다룸’ 비율</th><th>판단</th></tr></thead><tbody>${rows}</tbody></table></div>
  <h2 class="h2s">분량·가격·AI</h2>
  <div class="scroll"><table class="minet"><thead><tr><th>항목</th><th>강원대 교재</th><th>30종 기준</th></tr></thead><tbody>
    <tr><th>쪽수</th><td>${mp ? mp + '쪽' : '—'}</td><td>중앙값 ${medPages}쪽 (최소 ${Math.min(...pg)} · 최대 ${Math.max(...pg)})</td></tr>
    <tr><th>정가</th><td>${mpr ? nf(mpr) + '원' : '—'}</td><td>중앙값 ${nf(medPrice)}원 (최저 ${nf(Math.min(...pr))} · 최고 ${nf(Math.max(...pr))})</td></tr>
    <tr><th>본문 구성</th><td>${+m.chapters ? +m.chapters + '장' : '—'}</td><td>교재별 ‘본문 구성’은 목록·상세 화면 참고</td></tr>
    <tr><th>AI 장·절 이상</th><td>${(AI[m.ai] || AI.none)[0]}</td><td>전체 ${aiShare}% · 2025년 이후 출간 ${aiNew}%</td></tr>
    <tr><th>영역 점수(0~12)</th><td>${myScore}</td><td>중앙값 ${median(BOOKS.map(score))}</td></tr>
  </tbody></table></div>
  <h2 class="h2s">구성이 가장 비슷한 교재 5종</h2>
  <ol class="sim">${similar.map(({b}) => `<li><a href="#b-${esc(b.id)}">${esc(fullTitle(b))}</a> <small>${esc(who(b))} · ${esc(b.structure)} · ${ai(b)[0]}</small> <button class="btn sm" data-pick="${esc(b.id)}" aria-pressed="${picks.includes(b.id)}">${picks.includes(b.id) ? '비교에서 빼기' : '비교에 담기'}</button></li>`).join('')}</ol>
  <p class="note">유사도: 6개 영역 판정 차이 합 + AI 단계 차이(가중 0.5). 같으면 최신 교재 우선.</p>`;
}

/* ---------- 라우팅 ---------- */
function route() {
  const h = location.hash.slice(1) || 'list';
  ['#navList', '#navCmp', '#navMine'].forEach(s => $(s) && $(s).removeAttribute('aria-current'));
  if (h.startsWith('b-') && byId(h.slice(2))) viewBook(byId(h.slice(2)));
  else if (h === 'compare') { $('#navCmp').setAttribute('aria-current', 'page'); viewCompare(); }
  else if (h === 'mine') { $('#navMine').setAttribute('aria-current', 'page'); viewMine(); }
  else { $('#navList').setAttribute('aria-current', 'page'); viewList(); }
}
const rerender = () => { const y = scrollY; route(); scrollTo(0, y); };

document.addEventListener('click', e => {
  const t = e.target.closest('button'); if (!t) return;
  if (t.dataset.pick) { togglePick(t.dataset.pick); rerender(); }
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

Promise.all(['data/books.json', 'data/excluded.json'].map(u => fetch(u + '?v=20261219c', {cache: 'no-cache'}).then(r => { if (!r.ok) throw new Error(u); return r.json(); })))
  .then(([b, x]) => { BOOKS = b; EXCL = x; picks = picks.filter(byId); savePicks(); route(); })
  .catch(() => { $('#app').innerHTML = '<p class="empty">교재 데이터 불러오기 실패. 파일을 바로 열었다면 로컬 서버나 GitHub Pages로 열기 (README 참고).</p>'; });
}
