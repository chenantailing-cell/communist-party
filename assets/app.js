/* 党课题库前端：manifest → 逐套读取 → 合并去重 → 应用订正 → 按历史时间排序 → 渲染 */
const DATA = 'data/';
const TYPE = { single: '单选题', multiple: '多选题', blank: '填空题', judge: '判断题', concept: '概念' };
const MISTAKE_TYPES = ['single', 'multiple', 'blank', 'judge'];
const TABS = ['single', 'multiple', 'blank', 'judge', 'mistakes', 'concept', 'history', 'timeline', 'review'];
// 错题合集与「待复习」共用同一套本地标记；沿用旧键，已在用的标记不会丢。
const REVIEW_KEY = 'dangke.review.v1';
const REVIEW_CLEARED_KEY = 'dangke.review.cleared.v2';
// 每道错题的答错次数，按题目 id 存本地；默认 1 次。
const WRONG_KEY = 'dangke.wrong.v1';

const state = { bank: [], mistakes: [], mistakes2: [], mistakes3: [], mistakes4: [], mistakes5: [], mistakes6: [], mistakes7: [], mistakes8: [], mistakes9: [], mistakes10: [], mistakes11: [], mistakes12: [], mistakes13: [], mistakes14: [], mistakes15: [], mistakes16: [], mistakes17: [], mistakes18: [], mistakes19: [], mistakes20: [], concepts: [], conceptDoc: null, conceptLesson: null, history: [], historyDoc: null, sets: [], corrections: [], view: 'single', mistakeType: null, q: '', ready: false };
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

async function loadJSON(url) {
  const r = await fetch(url, { cache: 'no-store' });
  if (!r.ok) throw new Error(url + ' → HTTP ' + r.status);
  return r.json();
}

const timeKey = (q) => {
  const s = q && q.time && q.time.sort;
  if (!Number.isFinite(s)) return null;
  return s > 999999 ? Math.floor(s / 100) : s; // 兼容 YYYYMMDD 与 YYYYMM
};
const seq = (q) => String(q.setId || '') + String(q.no == null ? '' : q.no).padStart(4, '0');

function normalizeStem(s) {
  return String(s == null ? '' : s).replace(/\s+/g, '')
    .replace(/\u201c/g, '"').replace(/\u201d/g, '"')
    .replace(/\uff08/g, '(').replace(/\uff09/g, ')');
}

function sortByTime(list) {
  return list.sort((a, b) => {
    const ka = timeKey(a), kb = timeKey(b);
    if (ka === null && kb === null) return seq(a).localeCompare(seq(b));
    if (ka === null) return 1;
    if (kb === null) return -1;
    return ka !== kb ? ka - kb : seq(a).localeCompare(seq(b));
  });
}

function mergeSets(sets) {
  const byStem = new Map();
  const richness = (q) => (q.time ? 10 : 0) + Math.min(String(q.explain || '').length, 500) / 100 + ((q.options || []).length ? 2 : 0);
  for (const s of sets) {
    for (const q of s.questions || []) {
      const item = Object.assign({}, q, { setId: s.setId, setTitle: s.title || s.setId });
      const key = item.type + '|' + normalizeStem(item.stem);
      const prev = byStem.get(key);
      if (!prev) { byStem.set(key, item); continue; }
      if (richness(item) > richness(prev)) {
        item.originIds = [...(prev.originIds || [prev.id]), prev.id];
        byStem.set(key, item);
      } else {
        prev.originIds = [...(prev.originIds || [prev.id]), item.id];
      }
    }
  }
  return [...byStem.values()];
}

function applyCorrections(bank, corrections) {
  const byId = new Map(bank.map((q) => [q.id, q]));
  let n = 0;
  for (const c of corrections) {
    const q = byId.get(c.id);
    if (!q) { console.warn('订正目标不存在：', c.id); continue; }
    q[c.field] = c.value; n++;
  }
  return n;
}

const review = () => { try { return JSON.parse(localStorage.getItem(REVIEW_KEY) || '{}'); } catch (e) { return {}; } };
const saveReview = (o) => localStorage.setItem(REVIEW_KEY, JSON.stringify(o));

function clearLegacyReviewOnce() {
  try {
    if (localStorage.getItem(REVIEW_CLEARED_KEY)) return;
    localStorage.removeItem(REVIEW_KEY);
    localStorage.setItem(REVIEW_CLEARED_KEY, '1');
  } catch (e) { /* 隐私模式等场景忽略 */ }
}
const wrongCounts = () => { try { return JSON.parse(localStorage.getItem(WRONG_KEY) || '{}'); } catch (e) { return {}; } };
const saveWrongCounts = (o) => localStorage.setItem(WRONG_KEY, JSON.stringify(o));
const wrongCount = (id) => { const n = wrongCounts()[id]; return Number.isFinite(n) ? n : 1; };

const CHAPTERS = [
  { id: 'pre-1921', max: 192106, label: '1921\u5e74\u0037\u6708\u524d' },
  { id: '1921-1949', max: 194909, label: '1921\u5e74\u0037\u6708\u20141949\u5e74\u0039\u6708' },
  { id: '1949-1978', max: 197811, label: '1949\u5e74\u0031\u0030\u6708\u20141978\u5e74\u0031\u0031\u6708' },
  { id: '1978-2012', max: 201210, label: '1978\u5e74\u0031\u0032\u6708\u20142012\u5e74\u0031\u0030\u6708' },
  { id: '2012-now', max: 99999999, label: '2012\u5e74\u0031\u0031\u6708\u81f3\u4eca' }
];
function chapterLabel(q) {
  const k = timeKey(q);
  if (k === null) return '\u65f6\u95f4\u5f85\u786e\u8ba4';
  for (const c of CHAPTERS) if (k <= c.max) return c.label;
  return CHAPTERS[CHAPTERS.length - 1].label;
}
function chapterId(q) {
  const k = timeKey(q);
  if (k === null) return 'pending';
  for (const c of CHAPTERS) if (k <= c.max) return c.id;
  return CHAPTERS[CHAPTERS.length - 1].id;
}

function buildToc(arr, pending) {
  if (!arr.length && !pending.length) return '';
  const counts = new Map();
  for (const q of arr) { const id = chapterId(q); counts.set(id, (counts.get(id) || 0) + 1); }
  let links = '';
  for (const c of CHAPTERS) {
    const n = counts.get(c.id) || 0;
    links += n ? `<a class="chapter-link" href="#chapter-${c.id}">${c.label}<span>${n}</span></a>` : `<span class="chapter-link disabled">${c.label}<span>0</span></span>`;
  }
  if (pending.length) links += `<a class="chapter-link" href="#chapter-pending">时间待确认<span>${pending.length}</span></a>`;
  return `<nav class="chapter-nav"><div class="chapter-nav-title">按时间章节浏览</div><div class="chapter-links">${links}</div></nav>`;
}

function groupByChapter(arr) {
  let out = '';
  for (const c of CHAPTERS) {
    const items = arr.filter((q) => chapterId(q) === c.id);
    if (!items.length) continue;
    out += `<h2 class="era" id="chapter-${c.id}">${c.label}<span class="chapter-count">${items.length} 题</span></h2>`;
    out += items.map(card).join('');
  }
  return out;
}

function questionListHTML(dated, undated, curatedGroups = []) {
  let html = buildToc(dated, undated) + groupByChapter(dated);
  const marks = ['①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧', '⑨', '⑩', '⑪', '⑫', '⑬', '⑭', '⑮', '⑯', '⑰', '⑱', '⑲', '⑳'];
  for (const g of curatedGroups) {
    if (!g.items.length) continue;
    const label = curatedGroups.length > 1
      ? `错题录入 ${marks[g.batch - 1] || g.batch}（${g.items.length} 题）`
      : `错题录入（${g.items.length} 题）`;
    html += `<h2 class="era" id="chapter-curated-${g.batch}">${label}</h2>` + g.items.map(card).join('');
  }
  if (undated.length) {
    html += `<h2 class="era" id="chapter-pending">时间待确认（${undated.length} 题）</h2>` + undated.map(card).join('');
  }
  return html;
}

function card(q) {
  const t = q.curated
    ? `<span class="badge muted">错题录入</span>`
    : q.time && q.time.label
      ? `<span class="badge" title="${esc(q.time.note || '')}">${esc(q.time.label)}</span>`
      : `<span class="badge muted">时间待定</span>`;
  const opts = (q.options || []).length
    ? `<ul class="opts">${q.options.map((o) => `<li>${esc(o)}</li>`).join('')}</ul>` : '';
  const marked = !!review()[q.id];
  const markLabel = marked ? '移出复习' : '标记复习';
  const meta = q.curated
    ? `<span>第 ${esc(q.no)} 题</span>`
    : `<span>${esc(q.setId)} · 第 ${esc(q.no)} 题</span>`;
  const markBtn = q.curated
    ? `<span class="badge muted" title="按答题截图录入，只记正确答案">仅记正确答案</span>`
    : `<button class="mark${marked ? ' on' : ''}" title="${marked ? '点击移出待复习' : '标记到待复习（不计入错题合集）'}">${markLabel}</button>`;
  const n = wrongCount(q.id);
  const counter = (state.view === 'mistakes' || state.view === 'review')
    ? `<span class="wrong" title="答错次数；点 − / +1 调整">
      <span>错误</span><b>${n}</b><span>次</span>
      <button class="count-btn" data-delta="-1" title="减少一次">−</button>
      <button class="count-btn plus" data-delta="1" title="再错一次，+1">+1</button>
    </span>`
    : '';
  const actions = `<div class="card-actions">${markBtn}${counter}</div>`;
  return `<article class="card" data-id="${esc(q.id)}">
  <div class="meta">${t}<span class="badge">${TYPE[q.type] || q.type}</span>${meta}</div>
  <p class="stem">${esc(q.stem)}</p>${opts}
  <details><summary>答案与解析</summary>
    <p class="answer">答案：${esc(q.answer)}</p>
    ${q.explain ? `<p class="explain">${esc(q.explain)}</p>` : ''}
    ${q.time && q.time.note ? `<p class="note">时间注记：${esc(q.time.note)}</p>` : ''}
  </details>
  ${actions}
</article>`;
}

function conceptCard(c) {
  const time = c.time && c.time.label
    ? `<span class="badge" title="${esc(c.time.note || '')}">${esc(c.time.label)}</span>`
    : '';
  const lesson = c.lesson
    ? `<span class="badge" title="${esc(c.lessonTitle || '')}">第 ${esc(c.lesson)} 课</span>`
    : `<span class="badge muted">课次待定</span>`;
  const tags = (c.tags || []).filter((t) => t !== '概念' && !/^第\s*\d+\s*课$/.test(t))
    .map((t) => `<span class="badge muted">${esc(t)}</span>`).join('');
  const marked = !!review()[c.id];
  return `<article class="card concept" data-id="${esc(c.id)}">
  <div class="meta">${time}${lesson}<span class="badge">概念</span><span>第 ${esc(c.no)} 条</span>${tags}</div>
  <p class="stem">${esc(c.stem)}</p>
  <p class="concept-def">${esc(c.answer)}</p>
  ${c.explain ? `<p class="explain">${esc(c.explain)}</p>` : ''}
  <button class="mark${marked ? ' on' : ''}">${marked ? '已标记复习' : '标记复习'}</button>
</article>`;
}

function historyCard(h) {
  const tags = (h.tags || []).map((t) => `<span class="badge muted">${esc(t)}</span>`).join('');
  const marked = !!review()[h.id];
  return `<article class="card history" data-id="${esc(h.id)}">
  <div class="meta"><span class="badge">${esc(h.time)}</span><span class="badge">党史</span><span>第 ${esc(h.no)} 条</span>${tags}</div>
  <dl class="facts">
    <div><dt>时间</dt><dd>${esc(h.time)}</dd></div>
    <div><dt>地点</dt><dd>${esc(h.place)}</dd></div>
    <div><dt>人物</dt><dd>${esc(h.people)}</dd></div>
    <div class="fact-main"><dt>事件</dt><dd>${esc(h.event)}</dd></div>
  </dl>
  <p class="impact"><span class="impact-label">影响</span>${esc(h.impact)}</p>
  <button class="mark${marked ? ' on' : ''}">${marked ? '已标记复习' : '标记复习'}</button>
</article>`;
}

function renderHistory() {
  let list = state.history.slice();
  if (state.q) {
    const k = state.q.toLowerCase();
    list = list.filter((h) => [h.time, h.place, h.people, h.event, h.impact, (h.tags || []).join(' ')]
      .join(' ').toLowerCase().includes(k));
  }
  list.sort((a, b) => (a.sort || 0) - (b.sort || 0) || a.no - b.no);
  let html = '';
  if (list.length) {
    html = `<p class="history-intro">${esc((state.historyDoc && state.historyDoc.intro) || '按时间顺序记载。')}</p>`;
  }
  let lastStage = '';
  for (const h of list) {
    if (h.stage !== lastStage) { html += `<h2 class="era">${esc(h.stage)}</h2>`; lastStage = h.stage; }
    html += historyCard(h);
  }
  if (!list.length) html = `<p class="empty">${state.history.length ? '没有匹配的党史事件。' : '党史专栏尚未录入。'}</p>`;
  $('#list').innerHTML = html;
  bindMarks();
  stats();
}

function lessonInfo(no) {
  const lessons = (state.conceptDoc && state.conceptDoc.lessons) || [];
  return lessons.find((l) => l.no === no) || null;
}

function renderConceptIndex() {
  let html = '<div class="lesson-index">';
  for (let n = 1; n <= 11; n++) {
    const l = lessonInfo(n);
    const count = state.concepts.filter((c) => c.lesson === n).length;
    const title = l ? l.title : '待录入';
    html += `<button class="lesson-item${l && count ? '' : ' empty'}" data-lesson="${n}">
      <span class="lesson-no">第 ${n} 课</span>
      <span class="lesson-title">${esc(title)}</span>
      <span class="lesson-count">${count} 条</span>
      <span class="lesson-arrow">›</span>
    </button>`;
  }
  html += '</div>';
  $('#list').innerHTML = html;
  $('#list').querySelectorAll('.lesson-item').forEach((btn) => {
    btn.onclick = () => {
      state.conceptLesson = Number(btn.dataset.lesson);
      state.q = '';
      $('#q').value = '';
      render();
      window.scrollTo({ top: 0 });
    };
  });
  stats();
}

function renderConceptLesson() {
  const no = state.conceptLesson;
  const l = lessonInfo(no);
  let list = state.concepts.filter((c) => c.lesson === no);
  if (state.q) {
    const k = state.q.toLowerCase();
    list = list.filter((c) => [c.stem, c.answer, c.explain, (c.tags || []).join(' ')]
      .join(' ').toLowerCase().includes(k));
  }
  list.sort((a, b) => a.no - b.no);
  const head = `<div class="lesson-bar">
    <button class="back" id="back-index">← 返回目录</button>
    <h2>第 ${no} 课 · ${esc(l ? l.title : '待录入')}</h2>
    <span class="lesson-total">${list.length} 条</span>
  </div>`;
  let body = list.map(conceptCard).join('');
  if (!body) body = `<p class="empty">${l ? '没有匹配的概念。' : '本课概念尚未录入。'}</p>`;
  $('#list').innerHTML = head + body;
  $('#back-index').onclick = () => {
    state.conceptLesson = null;
    state.q = '';
    $('#q').value = '';
    render();
    window.scrollTo({ top: 0 });
  };
  bindMarks();
  stats();
}

function renderConcepts() {
  if (state.conceptLesson == null) { renderConceptIndex(); return; }
  renderConceptLesson();
}

function allMistakes() {
  const out = [];
  const pushCurated = (q) => out.push({ ...q, curated: true });
  for (const q of state.mistakes || []) pushCurated(q);
  for (const q of state.mistakes2 || []) pushCurated(q);
  for (const q of state.mistakes3 || []) pushCurated(q);
  for (const q of state.mistakes4 || []) pushCurated(q);
  for (const q of state.mistakes5 || []) pushCurated(q);
  for (const q of state.mistakes6 || []) pushCurated(q);
  for (const q of state.mistakes7 || []) pushCurated(q);
  for (const q of state.mistakes8 || []) pushCurated(q);
  for (const q of state.mistakes9 || []) pushCurated(q);
  for (const q of state.mistakes10 || []) pushCurated(q);
  for (const q of state.mistakes11 || []) pushCurated(q);
  for (const q of state.mistakes12 || []) pushCurated(q);
  for (const q of state.mistakes13 || []) pushCurated(q);
  for (const q of state.mistakes14 || []) pushCurated(q);
  for (const q of state.mistakes15 || []) pushCurated(q);
  for (const q of state.mistakes16 || []) pushCurated(q);
  for (const q of state.mistakes17 || []) pushCurated(q);
  for (const q of state.mistakes18 || []) pushCurated(q);
  for (const q of state.mistakes19 || []) pushCurated(q);
  for (const q of state.mistakes20 || []) pushCurated(q);
  return out;
}

function markedQuestions() {
  const marked = review();
  return state.bank.filter((q) => marked[q.id]);
}

function groupCurated(list) {
  const groups = [];
  for (const q of list) {
    const b = q.batch || 1;
    let g = groups.find((x) => x.batch === b);
    if (!g) { g = { batch: b, items: [] }; groups.push(g); }
    g.items.push(q);
  }
  return groups;
}

function mistakeCounts() {
  const all = allMistakes();
  const counts = {};
  for (const t of MISTAKE_TYPES) counts[t] = all.filter((q) => q.type === t).length;
  return counts;
}

function renderMistakeIndex() {
  const counts = mistakeCounts();
  const total = MISTAKE_TYPES.reduce((n, t) => n + counts[t], 0);
  const intro = total
    ? `共 ${total} 题错题（上传录入），按四种题型归集；点题型查看。`
    : '还没有错题。上传的答题截图整理后会收进这里，再按题型回看。';
  let html = `<p class="history-intro">${esc(intro)}</p><div class="lesson-index">`;
  MISTAKE_TYPES.forEach((t, i) => {
    const n = counts[t];
    html += `<button class="lesson-item${n ? '' : ' empty'}" data-mtype="${t}">
      <span class="lesson-no">${String(i + 1).padStart(2, '0')}</span>
      <span class="lesson-title">${esc(TYPE[t])}</span>
      <span class="lesson-count">${n} 题</span>
      <span class="lesson-arrow">›</span>
    </button>`;
  });
  html += '</div>';
  $('#list').innerHTML = html;
  $('#list').querySelectorAll('.lesson-item').forEach((btn) => {
    btn.onclick = () => {
      state.mistakeType = btn.dataset.mtype;
      state.q = '';
      $('#q').value = '';
      render();
      window.scrollTo({ top: 0 });
    };
  });
  stats();
}

function renderMistakeType() {
  const t = state.mistakeType;
  let list = allMistakes().filter((q) => q.type === t);
  if (state.q) {
    const k = state.q.toLowerCase();
    list = list.filter((q) => [q.stem, q.answer, q.explain, (q.options || []).join(' '), (q.tags || []).join(' ')]
      .join(' ').toLowerCase().includes(k));
  }
  const curated = list.filter((q) => q.curated);
  const curatedGroups = groupCurated(curated);
  const markedList = list.filter((q) => !q.curated);
  sortByTime(markedList);
  const dated = markedList.filter((q) => timeKey(q) !== null);
  const undated = markedList.filter((q) => timeKey(q) === null);
  const head = `<div class="lesson-bar">
    <button class="back" id="back-mistakes">← 返回题型</button>
    <h2>${esc(TYPE[t] || t)}错题</h2>
    <span class="lesson-total">${list.length} 题</span>
  </div>`;
  let body;
  if (!list.length) {
    body = `<p class="empty">${state.q ? '没有匹配的错题。' : '这一题型还没有上传的错题。'}</p>`;
  } else {
    body = questionListHTML(dated, undated, curatedGroups);
  }
  $('#list').innerHTML = head + body;
  $('#back-mistakes').onclick = () => {
    state.mistakeType = null;
    state.q = '';
    $('#q').value = '';
    render();
    window.scrollTo({ top: 0 });
  };
  bindMarks();
  stats();
}

function renderMistakes() {
  if (state.mistakeType == null) { renderMistakeIndex(); return; }
  renderMistakeType();
}

function bindMarks() {
  $('#list').querySelectorAll('.mark').forEach((btn) => {
    btn.onclick = () => {
      const id = btn.closest('.card').dataset.id;
      const r = review();
      if (r[id]) delete r[id]; else r[id] = new Date().toISOString().slice(0, 10);
      saveReview(r);
      render();
    };
  });
  $('#list').querySelectorAll('.count-btn').forEach((btn) => {
    btn.onclick = (e) => {
      e.preventDefault();
      e.stopPropagation();
      const id = btn.closest('.card').dataset.id;
      const delta = Number(btn.dataset.delta) || 0;
      const dict = wrongCounts();
      const cur = Number.isFinite(dict[id]) ? dict[id] : 1;
      dict[id] = Math.max(1, cur + delta);
      saveWrongCounts(dict);
      const num = btn.closest('.wrong') && btn.closest('.wrong').querySelector('b');
      if (num) num.textContent = dict[id];
    };
  });
}

function render() {
  const view = state.view;
  document.querySelectorAll('#tabs button').forEach((b) => b.classList.toggle('active', b.dataset.view === view));
  if (!state.ready) { $('#list').innerHTML = '<p class="empty">正在加载题库…</p>'; return; }
  const onConceptIndex = view === 'concept' && state.conceptLesson == null;
  const onMistakeIndex = view === 'mistakes' && state.mistakeType == null;
  const onHistory = view === 'history';
  $('#q').disabled = onConceptIndex || onMistakeIndex;
  $('#q').placeholder = onConceptIndex
    ? '选择课程后可搜索'
    : onMistakeIndex
      ? '选择题型后可搜索'
      : (onHistory ? '搜索时间 / 地点 / 人物 / 事件 / 影响' : '搜索题干 / 答案 / 解析 / 概念 / 关键词');
  if (view === 'concept') { renderConcepts(); return; }
  if (view === 'mistakes') { renderMistakes(); return; }
  if (view === 'history') { renderHistory(); return; }
  let list = view === 'review' ? markedQuestions() : state.bank.slice();
  if (TYPE[view]) list = list.filter((q) => q.type === view);
  if (state.q) {
    const k = state.q.toLowerCase();
    list = list.filter((q) => [q.stem, q.answer, q.explain, (q.options || []).join(' '), (q.tags || []).join(' ')]
      .join(' ').toLowerCase().includes(k));
  }
  sortByTime(list);
  const dated = list.filter((q) => timeKey(q) !== null);
  const undated = list.filter((q) => timeKey(q) === null);

  let html = '';
  if (!list.length) {
    const noneYet = view === 'review' && !state.q;
    html = `<p class="empty">${noneYet ? '还没有标记复习的题目。点题卡上的「标记复习」即可加入这里。' : '没有匹配的题目。'}</p>`;
  } else {
    if (view === 'review') {
      html = '<p class="history-intro">标记复习的题目，按时间排列；错题合集只显示上传的录入题。</p>';
    }
    html += questionListHTML(dated, undated);
  }
  $('#list').innerHTML = html;
  bindMarks();
  stats();
}

function stats() {
  const undated = state.bank.filter((q) => timeKey(q) === null).length;
  const marked = allMistakes().length;
  const cn = state.concepts.length;
  const hn = state.history.length;
  $('#stats').textContent = `共 ${state.bank.length} 题 · ${cn} 条概念 · ${hn} 条党史 · ${state.sets.length} 套 · 时间待定 ${undated} 题 · 已记错题 ${marked} 题`;
  $('#sets').textContent = state.sets.length
    ? '已并入：' + state.sets.map((s) => `${s.setId}（${(s.questions || []).length} 题）`).join('、')
      + (cn ? `；概念：${(state.conceptDoc && state.conceptDoc.lessons ? state.conceptDoc.lessons.length : 0)}/11 课（${cn} 条）` : '')
      + (hn ? `；党史：${hn} 条` : '')
    : '';
}

async function boot() {
  let manifest = { sets: [] };
  try { manifest = await loadJSON(DATA + 'manifest.json'); } catch (e) { console.error(e); }
  let corrections = [];
  try { corrections = (await loadJSON(DATA + 'corrections.json')).corrections || []; } catch (e) { console.warn('无 corrections.json'); }
  const sets = [];
  for (const f of manifest.sets || []) {
    try { sets.push(await loadJSON(DATA + 'sets/' + f)); } catch (e) { console.error('跳过套题 ' + f, e); }
  }
  let conceptDoc = null;
  try { conceptDoc = await loadJSON(DATA + 'concepts.json'); } catch (e) { console.warn('无 concepts.json'); }
  const concepts = (conceptDoc && conceptDoc.items) || [];
  let historyDoc = null;
  try { historyDoc = await loadJSON(DATA + 'history.json'); } catch (e) { console.warn('无 history.json'); }
  const history = (historyDoc && historyDoc.events) || [];
  let mistakesDoc = null;
  try { mistakesDoc = await loadJSON(DATA + 'mistakes.json'); } catch (e) { console.warn('无 mistakes.json'); }
  const mistakes = ((mistakesDoc && mistakesDoc.questions) || []).map((q) => ({ ...q, batch: 1 }));
  let mistakes2Doc = null;
  try { mistakes2Doc = await loadJSON(DATA + 'mistakes2.json'); } catch (e) { console.warn('无 mistakes2.json'); }
  const mistakes2 = ((mistakes2Doc && mistakes2Doc.questions) || []).map((q) => ({ ...q, batch: 2 }));
  let mistakes3Doc = null;
  try { mistakes3Doc = await loadJSON(DATA + 'mistakes3.json'); } catch (e) { console.warn('无 mistakes3.json'); }
  const mistakes3 = ((mistakes3Doc && mistakes3Doc.questions) || []).map((q) => ({ ...q, batch: 3 }));
  let mistakes4Doc = null;
  try { mistakes4Doc = await loadJSON(DATA + 'mistakes4.json'); } catch (e) { console.warn('无 mistakes4.json'); }
  const mistakes4 = ((mistakes4Doc && mistakes4Doc.questions) || []).map((q) => ({ ...q, batch: 4 }));
  let mistakes5Doc = null;
  try { mistakes5Doc = await loadJSON(DATA + 'mistakes5.json'); } catch (e) { console.warn('无 mistakes5.json'); }
  const mistakes5 = ((mistakes5Doc && mistakes5Doc.questions) || []).map((q) => ({ ...q, batch: 5 }));
  let mistakes6Doc = null;
  try { mistakes6Doc = await loadJSON(DATA + 'mistakes6.json'); } catch (e) { console.warn('无 mistakes6.json'); }
  const mistakes6 = ((mistakes6Doc && mistakes6Doc.questions) || []).map((q) => ({ ...q, batch: 6 }));
  let mistakes7Doc = null;
  try { mistakes7Doc = await loadJSON(DATA + 'mistakes7.json'); } catch (e) { console.warn('无 mistakes7.json'); }
  const mistakes7 = ((mistakes7Doc && mistakes7Doc.questions) || []).map((q) => ({ ...q, batch: 7 }));
  let mistakes8Doc = null;
  try { mistakes8Doc = await loadJSON(DATA + 'mistakes8.json'); } catch (e) { console.warn('无 mistakes8.json'); }
  const mistakes8 = ((mistakes8Doc && mistakes8Doc.questions) || []).map((q) => ({ ...q, batch: 8 }));
  let mistakes9Doc = null;
  try { mistakes9Doc = await loadJSON(DATA + 'mistakes9.json'); } catch (e) { console.warn('无 mistakes9.json'); }
  const mistakes9 = ((mistakes9Doc && mistakes9Doc.questions) || []).map((q) => ({ ...q, batch: 9 }));
  let mistakes10Doc = null;
  try { mistakes10Doc = await loadJSON(DATA + 'mistakes10.json'); } catch (e) { console.warn('无 mistakes10.json'); }
  const mistakes10 = ((mistakes10Doc && mistakes10Doc.questions) || []).map((q) => ({ ...q, batch: 10 }));
  let mistakes11Doc = null;
  try { mistakes11Doc = await loadJSON(DATA + 'mistakes11.json'); } catch (e) { console.warn('无 mistakes11.json'); }
  const mistakes11 = ((mistakes11Doc && mistakes11Doc.questions) || []).map((q) => ({ ...q, batch: 11 }));
  let mistakes12Doc = null;
  try { mistakes12Doc = await loadJSON(DATA + 'mistakes12.json'); } catch (e) { console.warn('无 mistakes12.json'); }
  const mistakes12 = ((mistakes12Doc && mistakes12Doc.questions) || []).map((q) => ({ ...q, batch: 12 }));
  let mistakes13Doc = null;
  try { mistakes13Doc = await loadJSON(DATA + 'mistakes13.json'); } catch (e) { console.warn('无 mistakes13.json'); }
  const mistakes13 = ((mistakes13Doc && mistakes13Doc.questions) || []).map((q) => ({ ...q, batch: 13 }));
  let mistakes14Doc = null;
  try { mistakes14Doc = await loadJSON(DATA + 'mistakes14.json'); } catch (e) { console.warn('无 mistakes14.json'); }
  const mistakes14 = ((mistakes14Doc && mistakes14Doc.questions) || []).map((q) => ({ ...q, batch: 14 }));
  let mistakes15Doc = null;
  try { mistakes15Doc = await loadJSON(DATA + 'mistakes15.json'); } catch (e) { console.warn('无 mistakes15.json'); }
  const mistakes15 = ((mistakes15Doc && mistakes15Doc.questions) || []).map((q) => ({ ...q, batch: 15 }));
  let mistakes16Doc = null;
  try { mistakes16Doc = await loadJSON(DATA + 'mistakes16.json'); } catch (e) { console.warn('无 mistakes16.json'); }
  const mistakes16 = ((mistakes16Doc && mistakes16Doc.questions) || []).map((q) => ({ ...q, batch: 16 }));
  let mistakes17Doc = null;
  try { mistakes17Doc = await loadJSON(DATA + 'mistakes17.json'); } catch (e) { console.warn('无 mistakes17.json'); }
  const mistakes17 = ((mistakes17Doc && mistakes17Doc.questions) || []).map((q) => ({ ...q, batch: 17 }));
  let mistakes18Doc = null;
  try { mistakes18Doc = await loadJSON(DATA + 'mistakes18.json'); } catch (e) { console.warn('无 mistakes18.json'); }
  const mistakes18 = ((mistakes18Doc && mistakes18Doc.questions) || []).map((q) => ({ ...q, batch: 18 }));
  let mistakes19Doc = null;
  try { mistakes19Doc = await loadJSON(DATA + 'mistakes19.json'); } catch (e) { console.warn('无 mistakes19.json'); }
  const mistakes19 = ((mistakes19Doc && mistakes19Doc.questions) || []).map((q) => ({ ...q, batch: 19 }));
  let mistakes20Doc = null;
  try { mistakes20Doc = await loadJSON(DATA + 'mistakes20.json'); } catch (e) { console.warn('无 mistakes20.json'); }
  const mistakes20 = ((mistakes20Doc && mistakes20Doc.questions) || []).map((q) => ({ ...q, batch: 20 }));
  sets.sort((a, b) => String(a.setId).localeCompare(String(b.setId)));
  const bank = mergeSets(sets);
  const n = applyCorrections(bank, corrections);
  sortByTime(bank);
  state.bank = bank; state.sets = sets; state.corrections = corrections;
  state.concepts = concepts; state.conceptDoc = conceptDoc;
  state.history = history; state.historyDoc = historyDoc;
  state.mistakes = mistakes; state.mistakes2 = mistakes2; state.mistakes3 = mistakes3; state.mistakes4 = mistakes4; state.mistakes5 = mistakes5; state.mistakes6 = mistakes6; state.mistakes7 = mistakes7; state.mistakes8 = mistakes8; state.mistakes9 = mistakes9; state.mistakes10 = mistakes10; state.mistakes11 = mistakes11; state.mistakes12 = mistakes12; state.mistakes13 = mistakes13; state.mistakes14 = mistakes14; state.mistakes15 = mistakes15; state.mistakes16 = mistakes16; state.mistakes17 = mistakes17; state.mistakes18 = mistakes18; state.mistakes19 = mistakes19; state.mistakes20 = mistakes20;
  state.ready = true;
  console.log(`已加载 ${sets.length} 套 / ${bank.length} 题 / ${concepts.length} 条概念 / ${history.length} 条党史 / ${mistakes.length + mistakes2.length + mistakes3.length + mistakes4.length + mistakes5.length + mistakes6.length + mistakes7.length + mistakes8.length + mistakes9.length + mistakes10.length + mistakes11.length + mistakes12.length + mistakes13.length + mistakes14.length + mistakes15.length + mistakes16.length + mistakes17.length + mistakes18.length + mistakes19.length + mistakes20.length} 条错题录入，应用订正 ${n} 条`);
  render();
}

function initNav() {
  const hash = (location.hash || '').slice(1);
  state.view = TABS.includes(hash) ? hash : 'single';
  $('#tabs').onclick = (e) => {
    const b = e.target.closest('button[data-view]');
    if (!b) return;
    state.view = b.dataset.view;
    if (state.view === 'concept') { state.conceptLesson = null; state.q = ''; $('#q').value = ''; }
    if (state.view === 'mistakes') { state.mistakeType = null; state.q = ''; $('#q').value = ''; }
    location.hash = state.view;
    render();
  };
  $('#q').oninput = (e) => { state.q = e.target.value.trim(); render(); };
  window.addEventListener('hashchange', () => {
    const h = (location.hash || '').slice(1);
    if (TABS.includes(h)) {
      state.view = h;
      if (h === 'concept') { state.conceptLesson = null; state.q = ''; $('#q').value = ''; }
      if (h === 'mistakes') { state.mistakeType = null; state.q = ''; $('#q').value = ''; }
      render();
    }
  });
}

clearLegacyReviewOnce();
initNav();
render();
boot();
