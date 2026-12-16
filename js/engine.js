// 켄텍에서 살아남기 - 게임 엔진
// 화면(DOM)과 분리된 순수 게임 규칙. play.js가 이 함수들을 호출한다.

const POINTS_PER_SEMESTER = 10;
const REQUIRED_CLASS_POINTS = 26; // 졸업에 필요한 누적 수업 포인트
const MAX_HALVES = 16;            // 8년 = 16개 반년

const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const round1 = (v) => Math.round(v * 10) / 10;

function newGame(name, typeId, gender = "female", military = null) {
  const type = TYPES.find((t) => t.id === typeId);
  return {
    name: name || "새내기",
    typeId,
    gender,
    military: gender === "male" ? military : null, // { plan: "army" | "research", after: 2|4|6 }
    track: null,
    semester: 0,       // 마친 정규학기 수
    half: 0,           // 지나간 반년 수 (휴학, 군대 포함)
    stats: { ...BASE_STATS, ...type.stats },
    gpa: 0,
    gpaList: [],
    counters: { class: 0, research: 0, club: 0, startup: 0, love: 0, job: 0, rest: 0,
                ssap: 0, seasonal: 0, intern: 0, contest: 0, english: 0, leave: 0 },
    flags: { couple: false, army: false },
    postponed: 0,
    seenEvents: [],
    pendingGpa: 0,
    log: [],
    phase: "allocate",
    ending: null,
  };
}

function typeOf(state) {
  return TYPES.find((t) => t.id === state.typeId);
}

function semesterLabel(state) {
  const n = state.semester + 1;
  if (n > 8) return `${n}학기 (초과학기)`;
  return `${Math.ceil(n / 2)}학년 ${n % 2 === 1 ? 1 : 2}학기`;
}

function yearsAtSchool(state) {
  return round1(state.half / 2);
}

// 스탯/카운터에 효과를 적용한다. key가 c_로 시작하면 카운터.
function applyEffect(state, effect, lucky) {
  for (const [key, raw] of Object.entries(effect)) {
    let value = raw;
    if (key === "gpa") { state.pendingGpa += value; continue; }
    if (key === "couple") { state.flags.couple = value; continue; }
    if (key.startsWith("c_")) {
      const c = key.slice(2);
      state.counters[c] = (state.counters[c] || 0) + value;
      continue;
    }
    if (lucky && value < 0 && (key === "hp" || key === "mental")) value = Math.round(value / 2);
    if (key === "startup") { state.counters.startup += value; continue; }
    state.stats[key] = clamp(state.stats[key] + value, 0, 100);
  }
}

// 학기 시간 배분을 적용한다. alloc = { class: 4, research: 3, ... } 합계 10
function applyAllocation(state, alloc) {
  const bonus = typeOf(state).bonus;
  const r = bonus.research || 1;
  const cl = bonus.club || 1;
  const a = (k) => alloc[k] || 0;

  for (const k of Object.keys(alloc)) state.counters[k] += a(k);

  applyEffect(state, {
    hp: -10 - a("class") * 1 - a("research") * 2 - a("job") * 2 - a("startup") * 1 + a("rest") * 7,
    mental: -8 - a("class") * 1.5 - a("startup") * 1 + a("club") * 2 * cl + a("love") * 3 + a("rest") * 4,
    social: a("club") * 4 * cl + a("startup") * 1.5 + a("love") * 1,
    research: a("research") * 4 * r,
    career: a("research") * 1.5 + a("startup") * 1.5 + a("class") * 0.5,
    money: -6 + a("job") * 6 - a("startup") * 1,
  });

  state.lastAlloc = { ...alloc };
}

function eligibleEvents(state) {
  const fresh = EVENTS.filter((e) => !state.seenEvents.includes(e.id) && e.cond(state));
  if (fresh.length) return fresh;
  // 모든 이벤트를 다 봤다면, 최근 4개를 제외하고 다시 등장
  const recent = state.seenEvents.slice(-4);
  return EVENTS.filter((e) => !recent.includes(e.id) && e.cond(state));
}

function pickEvent(state, rng = Math.random) {
  const list = eligibleEvents(state);
  // 조건부(특수) 이벤트가 있으면 더 자주 뜨게 가중치를 준다
  const weighted = list.flatMap((e) => (e.cond.length ? [e, e, e] : [e]));
  return weighted[Math.floor(rng() * weighted.length)];
}

function applyChoice(state, event, choiceIndex) {
  const choice = event.choices[choiceIndex];
  state.seenEvents.push(event.id);
  applyEffect(state, choice.effect, !!typeOf(state).bonus.luck);
  state.lastEvent = { title: event.title, choice: choice.text, msg: choice.msg };
  return choice;
}

// 학기를 마무리하고 이번 학기 학점을 계산한다
function finishSemester(state, rng = Math.random) {
  const a = state.lastAlloc || {};
  const bonus = typeOf(state).bonus;
  let sem = 1.6 + (a.class || 0) * 0.38 + (bonus.gpa || 0) + state.pendingGpa;
  if (state.stats.hp < 25) sem -= 0.4;
  if (state.stats.mental < 25) sem -= 0.3;
  sem += (rng() - 0.5) * 0.5;
  sem = round1(clamp(sem, 0, 4.3));

  state.gpaList.push(sem);
  state.gpa = Math.round((state.gpaList.reduce((s, v) => s + v, 0) / state.gpaList.length) * 100) / 100;
  state.pendingGpa = 0;
  state.semester += 1;
  state.half += 1;

  const top = Object.entries(a).filter(([, v]) => v > 0).sort((x, y) => y[1] - x[1]);
  const main = top.length ? ACTIVITIES.find((act) => act.id === top[0][0]) : null;
  state.log.push({
    label: semesterLabel({ semester: state.semester - 1 }),
    text: `${main ? main.emoji + " " + main.name + " 위주" : "평범한 학기"} · 학점 ${sem.toFixed(1)}`
      + (state.lastEvent ? ` · ${state.lastEvent.title}` : ""),
  });
  state.lastEvent = null;
  return sem;
}

function needsLeave(state) {
  return state.stats.hp <= 0 || state.stats.mental <= 0;
}

function takeLeave(state) {
  state.half += 1;
  state.counters.leave += 1;
  state.stats.hp = clamp(state.stats.hp + 50, 0, 100);
  state.stats.mental = clamp(state.stats.mental + 50, 0, 100);
  state.log.push({ label: "휴학", text: "😮‍💨 한 학기 쉬어가기 · 체력·멘탈 회복" });
}

function endure(state) {
  state.stats.hp = Math.max(state.stats.hp, 10);
  state.stats.mental = Math.max(state.stats.mental, 10);
  state.pendingGpa -= 0.3;
}

// 현역 입대를 고른 남학생이 정한 시기가 되었는지
function armyDue(state) {
  return !!state.military && state.military.plan === "army" && !state.flags.army
    && state.semester === state.military.after;
}

function enlist(state) {
  applyVacation(state, "army");
}

function applyVacation(state, vacId) {
  const v = VACATIONS.find((x) => x.id === vacId);
  const fx = {
    ssap:     { c_ssap: 1, career: 10, social: 8, mental: 10, money: -15 },
    snu:      { c_seasonal: 1, c_class: 3, career: 5, hp: -5, gpa: 0.15 },
    intern:   { research: 10, career: 4, hp: -5, c_research: 2, c_intern: 1 },
    contest:  { c_contest: 1, c_startup: 3, social: 4, mental: -3 },
    parttime: { money: 20, hp: -5 },
    home:     { hp: 25, mental: 20 },
    army:     { hp: 30, mental: 10, social: 10, money: 20 },
  }[vacId];
  applyEffect(state, fx);
  if (vacId === "army") {
    state.flags.army = true;
    state.half += 4;
    state.log.push({ label: "군 휴학 (2년)", text: "🪖 입대 → 전역 후 복학 · 4학기 동안 학교를 떠나 있었다" });
  } else {
    const season = state.semester % 2 === 1 ? "여름방학" : "겨울방학";
    state.log.push({ label: `${Math.min(Math.ceil(state.semester / 2), 4)}학년 ${season}`, text: `${v.emoji} ${v.name}` });
  }
}

function setTrack(state, trackId) {
  const t = TRACKS.find((x) => x.id === trackId);
  state.track = trackId;
  applyEffect(state, t.effect);
  state.log.push({ label: "트랙 선택", text: `${t.emoji} ${t.name} 트랙` });
}

function needsTrack(state) {
  return !state.track && state.semester === 2;
}

function canGraduate(state) {
  return state.semester >= 8 && state.counters.class >= REQUIRED_CLASS_POINTS;
}

// 더 이상 다닐 수 없으면(8년) 강제로 화석 엔딩
function isTimeOver(state) {
  return state.half >= MAX_HALVES;
}

function endingScores(state) {
  const c = state.counters;
  const s = state.stats;
  return {
    grad: s.research + c.research * 4 + (state.typeId === "labrat" ? 10 : 0)
      + (state.military && state.military.plan === "research" ? 30 : 0),
    startup: c.startup * 5 + s.social * 0.4 + c.contest * 10,
    abroad: c.ssap ? state.gpa * 25 + c.english * 10 + s.career * 0.5 + c.seasonal * 8 + 15 : -1,
    corp: state.gpa * 15 + s.career * 1 + c.intern * 10,
  };
}

function decideEnding(state) {
  if (state.postponed >= 2 || state.half >= MAX_HALVES || state.semester >= 11) return "fossil";
  const scores = endingScores(state);
  return Object.entries(scores).sort((a, b) => b[1] - a[1])[0][0];
}

function badges(state) {
  const b = [];
  if (state.flags.couple) b.push("💙 켄텍 CC");
  if (state.flags.army) b.push("🪖 군필");
  if (state.military && state.military.plan === "research") {
    b.push(state.ending === "grad" ? "🔬 전문연구요원 복무" : "🪖 졸업 후 입대 예정");
  }
  if (state.counters.ssap) b.push("✈️ SSAP 수료");
  if (state.counters.seasonal) b.push(`🏛️ 서울대 계절학기 ${state.counters.seasonal}회`);
  if (state.counters.leave) b.push(`😮‍💨 휴학 ${state.counters.leave}회`);
  if (state.track) {
    const t = TRACKS.find((x) => x.id === state.track);
    b.push(`${t.emoji} ${t.name} 트랙`);
  }
  return b;
}

// 엔딩 도감 저장 (localStorage)
const COLLECTION_KEY = "kentech_endings_v1";
const SAVE_KEY = "kentech_save_v1";

function loadCollection() {
  try { return JSON.parse(localStorage.getItem(COLLECTION_KEY)) || {}; } catch { return {}; }
}

function recordEnding(state, endingId) {
  const col = loadCollection();
  const prev = col[endingId] || { count: 0 };
  col[endingId] = {
    count: prev.count + 1,
    first: prev.first || { name: state.name, gpa: state.gpa, years: yearsAtSchool(state) },
    last: { name: state.name, gpa: state.gpa, years: yearsAtSchool(state) },
  };
  localStorage.setItem(COLLECTION_KEY, JSON.stringify(col));
}

if (typeof module !== "undefined") {
  module.exports = { newGame, applyAllocation, pickEvent, applyChoice, finishSemester, needsLeave,
    takeLeave, endure, applyVacation, armyDue, enlist, setTrack, needsTrack, canGraduate, isTimeOver, decideEnding,
    endingScores, semesterLabel };
}
