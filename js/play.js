// 플레이 화면: 게임 진행 단계(phase)에 따라 화면을 그린다
// phase: create → track(2학년 시작 시) → allocate → event → result → (leave) → (graduation) → vacation → allocate ... → ending

const app = document.getElementById("app");
let state = null;
let alloc = {};
let snapshot = null;   // 학기 시작 전 스탯 (변화량 표시용)
let currentEvent = null;

function save() {
  if (state && state.phase !== "ending") localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  else localStorage.removeItem(SAVE_KEY);
}

function setPhase(phase) {
  state.phase = phase;
  save();
  render();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

// ---------- 공통 HUD (왼쪽 스탯 패널) ----------
function hud() {
  const type = typeOf(state);
  const rows = Object.entries(STAT_INFO).map(([k, info]) => {
    const v = Math.round(state.stats[k]);
    let d = "";
    if (snapshot && state.phase === "result") {
      const diff = Math.round(state.stats[k] - snapshot[k]);
      if (diff) d = `<span class="delta ${diff > 0 ? "up" : "down"}">${diff > 0 ? "+" : ""}${diff}</span>`;
    }
    return `<div class="stat-row">
      <div class="top"><span>${info.label}${d}</span><span>${v}</span></div>
      <div class="bar"><div style="width:${v}%; background:${info.color}"></div></div>
    </div>`;
  }).join("");
  const track = state.track ? TRACKS.find((t) => t.id === state.track) : null;
  return `<aside class="card">
    <div class="hud-head">
      <div class="hud-semester">${semesterLabel(state)}</div>
    </div>
    <div class="hud-sub">${type.emoji} ${state.name} · ${type.name}${track ? " · " + track.name : ""}</div>
    <div class="hud-sub">재학 ${Math.floor(state.half / 2) + 1}년차${state.flags.couple ? " · 💙 연애 중" : ""}${state.flags.army ? " · 🪖 군필" : ""}</div>
    <div class="gpa-box"><span>누적 학점</span><b>${state.gpaList.length ? state.gpa.toFixed(2) : "-"}</b></div>
    ${rows}
    <div class="credit">졸업 수업 포인트 ${state.counters.class} / ${REQUIRED_CLASS_POINTS}</div>
  </aside>`;
}

function withHud(inner) {
  app.innerHTML = `<div class="play-layout screen">${hud()}<section>${inner}</section></div>`;
}

// ---------- 1. 캐릭터 생성 ----------
function renderCreate() {
  const preset = new URLSearchParams(location.search).get("type");
  let selected = TYPES.some((t) => t.id === preset) ? preset : null;

  app.innerHTML = `<div class="screen">
    <h1>새내기 등록</h1>
    <p class="muted">켄텍 6기 신입생이 된 걸 축하해요! 이름과 성향을 골라주세요.</p>
    <div class="card" style="margin-bottom:20px">
      <label for="nameInput"><b>이름</b></label>
      <input class="input" id="nameInput" maxlength="10" placeholder="예: 청미" style="margin-top:8px">
    </div>
    <div class="grid grid-4" id="typeGrid">
      ${TYPES.map((t) => `<div class="card type-card ${t.id === selected ? "selected" : ""}" data-type="${t.id}">
        <div class="emoji-big">${t.emoji}</div><h3>${t.name}</h3>
        <div class="quote">"${t.quote}"</div><p>${t.desc}</p></div>`).join("")}
    </div>
    <div style="margin-top:24px; text-align:center">
      <button class="btn" id="enterBtn" ${selected ? "" : "disabled"}>입학하기 🎒</button>
    </div>
  </div>`;

  const enterBtn = document.getElementById("enterBtn");
  document.querySelectorAll(".type-card").forEach((card) => {
    card.addEventListener("click", () => {
      document.querySelectorAll(".type-card").forEach((c) => c.classList.remove("selected"));
      card.classList.add("selected");
      selected = card.dataset.type;
      enterBtn.disabled = false;
    });
  });
  enterBtn.addEventListener("click", () => {
    const name = document.getElementById("nameInput").value.trim();
    state = newGame(name, selected);
    setPhase("allocate");
  });
}

// ---------- 2. 트랙 선택 (2학년 시작) ----------
function renderTrack() {
  withHud(`<div class="card">
    <div class="event-card" style="padding:12px 0 20px">
      <div class="tag">2학년이 되었다</div>
      <h2>어떤 트랙을 공부할까?</h2>
      <p>1년 동안 여러 과목을 들어봤다. 이제 깊게 파고들 분야를 정할 시간이다.</p>
    </div>
    <div class="option-grid">
      ${TRACKS.map((t) => `<button class="option" data-track="${t.id}">
        <div class="emoji">${t.emoji}</div><b>${t.name}</b><span>${t.desc}</span></button>`).join("")}
    </div>
  </div>`);
  document.querySelectorAll("[data-track]").forEach((b) =>
    b.addEventListener("click", () => {
      setTrack(state, b.dataset.track);
      showToast(`${TRACKS.find((t) => t.id === b.dataset.track).name} 트랙을 선택했어요!`);
      setPhase("allocate");
    }));
}

// ---------- 3. 시간 배분 ----------
function renderAllocate() {
  if (needsTrack(state)) return setPhase("track");
  alloc = Object.fromEntries(ACTIVITIES.map((a) => [a.id, 0]));
  snapshot = { ...state.stats };

  withHud(`<div class="card">
    <h2 style="margin-top:0">이번 학기, 시간을 어디에 쓸까?</h2>
    <div class="points-left">남은 시간 <div class="dots" id="dots"></div> <span id="leftNum"></span></div>
    <div id="acts">
      ${ACTIVITIES.map((a) => `<div class="act-row">
        <div><div class="act-name">${a.emoji} ${a.name}</div><div class="act-hint">${a.hint}</div></div>
        <div class="stepper">
          <button data-act="${a.id}" data-d="-1" aria-label="${a.name} 줄이기">−</button>
          <span class="val" id="val-${a.id}">0</span>
          <button data-act="${a.id}" data-d="1" aria-label="${a.name} 늘리기">+</button>
        </div></div>`).join("")}
    </div>
    <div style="display:flex; gap:10px; margin-top:20px; flex-wrap:wrap">
      <button class="btn ghost" id="autoBtn">추천 배분</button>
      <button class="btn" id="goBtn" disabled>학기 진행 ▶</button>
    </div>
  </div>`);

  document.querySelectorAll("[data-act]").forEach((b) =>
    b.addEventListener("click", () => {
      const k = b.dataset.act;
      alloc[k] = Math.max(0, alloc[k] + Number(b.dataset.d));
      updateAlloc();
    }));
  document.getElementById("autoBtn").addEventListener("click", () => {
    alloc = Object.fromEntries(ACTIVITIES.map((a) => [a.id, 0]));
    Object.assign(alloc, { class: 4, rest: 2 });
    const pref = { aplus: "class", insider: "club", labrat: "research", free: "love" }[state.typeId];
    alloc[pref] += 2;
    alloc.club += 1; alloc.job += 1;
    updateAlloc();
  });
  document.getElementById("goBtn").addEventListener("click", () => {
    applyAllocation(state, alloc);
    currentEvent = pickEvent(state);
    state.currentEventId = currentEvent.id;
    setPhase("event");
  });
  updateAlloc();
}

function updateAlloc() {
  const used = Object.values(alloc).reduce((s, v) => s + v, 0);
  const left = POINTS_PER_SEMESTER - used;
  document.getElementById("dots").innerHTML = Array.from({ length: POINTS_PER_SEMESTER },
    (_, i) => `<span class="dot ${i < used ? "used" : ""}"></span>`).join("");
  document.getElementById("leftNum").textContent = `${left} / ${POINTS_PER_SEMESTER}`;
  ACTIVITIES.forEach((a) => {
    document.getElementById("val-" + a.id).textContent = alloc[a.id];
    document.querySelector(`[data-act="${a.id}"][data-d="-1"]`).disabled = alloc[a.id] === 0;
    document.querySelector(`[data-act="${a.id}"][data-d="1"]`).disabled = left === 0;
  });
  document.getElementById("goBtn").disabled = left !== 0;
}

// ---------- 4. 랜덤 이벤트 ----------
function renderEvent() {
  if (!currentEvent) currentEvent = EVENTS.find((e) => e.id === state.currentEventId) || pickEvent(state);
  withHud(`<div class="card event-card flip">
    <div class="tag">학기 중 이벤트</div>
    <h2>${currentEvent.title}</h2>
    <p>${currentEvent.text}</p>
    <div class="choices">
      ${currentEvent.choices.map((c, i) => `<button class="choice-btn" data-i="${i}">${c.text}</button>`).join("")}
    </div>
  </div>`);
  document.querySelectorAll(".choice-btn").forEach((b) =>
    b.addEventListener("click", () => {
      const choice = applyChoice(state, currentEvent, Number(b.dataset.i));
      state.lastChoiceMsg = choice.msg;
      state.lastSemGpa = finishSemester(state);
      currentEvent = null;
      setPhase("result");
    }));
}

// ---------- 5. 학기 결과 ----------
function renderResult() {
  const last = state.log[state.log.length - 1];
  withHud(`<div class="card screen">
    <div class="tag" style="color:var(--blue); font-weight:700">학기 종료</div>
    <h2 style="margin:4px 0 8px">${last.label} 끝!</h2>
    <p>${state.lastChoiceMsg || ""}</p>
    <ul class="result-list">
      <li>이번 학기 학점 <b>${state.lastSemGpa.toFixed(1)}</b> / 4.3</li>
      <li>누적 학점 <b>${state.gpa.toFixed(2)}</b></li>
      <li>졸업 수업 포인트 <b>${state.counters.class} / ${REQUIRED_CLASS_POINTS}</b></li>
    </ul>
    <p class="muted">왼쪽 스탯 옆 숫자가 이번 학기 변화량이에요.</p>
    <button class="btn" id="nextBtn">다음으로 ▶</button>
  </div>`);
  document.getElementById("nextBtn").addEventListener("click", afterSemester);
}

function afterSemester() {
  snapshot = null;
  if (needsLeave(state)) return setPhase("leave");
  continueFlow();
}

function continueFlow() {
  if (isTimeOver(state) || state.semester >= 12) return finish();
  if (state.semester >= 8) return setPhase("graduation");
  setPhase("vacation");
}

// ---------- 6. 휴학 (체력·멘탈 바닥) ----------
function renderLeave() {
  const why = state.stats.hp <= 0 ? "체력" : "멘탈";
  withHud(`<div class="card event-card">
    <div class="tag">위기</div>
    <h2>${why}이 바닥났다</h2>
    <p>더 이상 버티기 힘들다. 어떻게 할까?</p>
    <div class="choices">
      <button class="choice-btn" id="leaveBtn">😮‍💨 한 학기 휴학한다 (체력·멘탈 +50, 반년이 흐름)</button>
      <button class="choice-btn" id="endureBtn">😤 그래도 버틴다 (다음 학기 학점 -0.3)</button>
    </div>
  </div>`);
  document.getElementById("leaveBtn").addEventListener("click", () => { takeLeave(state); showToast("한 학기 쉬어가요."); continueFlow(); });
  document.getElementById("endureBtn").addEventListener("click", () => { endure(state); continueFlow(); });
}

// ---------- 7. 졸업 판정 ----------
function renderGraduation() {
  const ok = canGraduate(state);
  const need = REQUIRED_CLASS_POINTS - state.counters.class;
  withHud(`<div class="card event-card">
    <div class="tag">${state.semester}학기 수료</div>
    ${ok
      ? `<h2>졸업할 수 있다!</h2><p>졸업 요건을 모두 채웠다. 이제 켄텍을 떠날까, 아니면 조금만 더 머물까?</p>
         <div class="choices">
           <button class="choice-btn" id="gradBtn">🎓 졸업한다</button>
           <button class="choice-btn" id="stayBtn">🏫 한 학기만 더 다닌다 ${state.postponed ? "(또...?)" : ""}</button>
         </div>`
      : `<h2>졸업 학점이 부족하다</h2><p>수업 포인트가 ${need}만큼 모자란다. 초과학기를 다녀야 한다.</p>
         <div class="choices"><button class="choice-btn" id="moreBtn">📚 초과학기 등록</button></div>`}
  </div>`);
  if (ok) {
    document.getElementById("gradBtn").addEventListener("click", finish);
    document.getElementById("stayBtn").addEventListener("click", () => { state.postponed += 1; setPhase("vacation"); });
  } else {
    document.getElementById("moreBtn").addEventListener("click", () => setPhase("vacation"));
  }
}

// ---------- 8. 방학 ----------
function renderVacation() {
  const season = state.semester % 2 === 1 ? "여름방학" : "겨울방학";
  const options = VACATIONS.filter((v) => v.available(state));
  withHud(`<div class="card">
    <div class="tag" style="color:var(--blue); font-weight:700">${season}</div>
    <h2 style="margin:4px 0 16px">이번 방학엔 뭘 할까?</h2>
    <div class="option-grid">
      ${options.map((v) => `<button class="option" data-vac="${v.id}">
        <div class="emoji">${v.emoji}</div><b>${v.name}</b><span>${v.desc}</span></button>`).join("")}
    </div>
  </div>`);
  document.querySelectorAll("[data-vac]").forEach((b) =>
    b.addEventListener("click", () => {
      applyVacation(state, b.dataset.vac);
      const v = VACATIONS.find((x) => x.id === b.dataset.vac);
      showToast(`${v.emoji} ${v.name} 완료!`);
      if (isTimeOver(state)) return finish();
      setPhase("allocate");
    }));
}

// ---------- 9. 엔딩 ----------
function finish() {
  state.ending = decideEnding(state);
  recordEnding(state, state.ending);
  setPhase("ending");
}

function renderEnding() {
  const e = ENDINGS.find((x) => x.id === state.ending);
  const type = typeOf(state);
  app.innerHTML = `<div class="screen">
    <section class="ending-hero">
      <div class="emoji-big">${e.emoji}</div>
      <div class="tagline">${e.tagline}</div>
      <h1>${state.name}, ${e.name} 엔딩</h1>
      <p>${e.story}</p>
      <div class="badges">
        <span class="badge">${type.emoji} ${type.name}</span>
        <span class="badge">🎓 학점 ${state.gpa.toFixed(2)}</span>
        <span class="badge">⏳ ${yearsAtSchool(state)}년 재학</span>
        ${badges(state).map((b) => `<span class="badge">${b}</span>`).join("")}
      </div>
    </section>
    <div class="grid grid-2" style="margin-top:20px">
      <div class="card">
        <h3 style="margin-top:0">나의 켄텍 타임라인</h3>
        <ul class="timeline">
          ${state.log.map((l) => `<li><div class="label">${l.label}</div><div>${l.text}</div></li>`).join("")}
        </ul>
      </div>
      <div class="card">
        <h3 style="margin-top:0">최종 스탯</h3>
        ${Object.entries(STAT_INFO).map(([k, info]) => `<div class="stat-row">
          <div class="top"><span>${info.label}</span><span>${Math.round(state.stats[k])}</span></div>
          <div class="bar"><div style="width:${state.stats[k]}%; background:${info.color}"></div></div></div>`).join("")}
        <div style="display:flex; flex-direction:column; gap:10px; margin-top:24px">
          <button class="btn" id="againBtn">🔄 다시 하기</button>
          <a class="btn ghost" href="endings.html">📖 엔딩 도감 보기</a>
          <button class="btn ghost" id="shareBtn">📋 결과 복사하기</button>
        </div>
      </div>
    </div>
  </div>`;
  document.getElementById("againBtn").addEventListener("click", () => {
    state = null;
    localStorage.removeItem(SAVE_KEY);
    history.replaceState(null, "", "play.html");
    renderCreate();
  });
  document.getElementById("shareBtn").addEventListener("click", () => {
    const text = `[켄텍에서 살아남기] ${state.name}의 엔딩: ${e.emoji} ${e.name}\n학점 ${state.gpa.toFixed(2)} · ${yearsAtSchool(state)}년 재학 · ${badges(state).join(" ")}\n${location.origin}/index.html`;
    navigator.clipboard.writeText(text).then(() => showToast("결과를 복사했어요!"), () => showToast("복사에 실패했어요."));
  });
}

// ---------- 라우터 ----------
function render() {
  if (!state) return renderCreate();
  const screens = {
    track: renderTrack, allocate: renderAllocate, event: renderEvent, result: renderResult,
    leave: renderLeave, graduation: renderGraduation, vacation: renderVacation, ending: renderEnding,
  };
  (screens[state.phase] || renderAllocate)();
}

// 저장된 게임이 있으면 이어서 시작
try {
  const saved = JSON.parse(localStorage.getItem(SAVE_KEY));
  if (saved && saved.phase) {
    state = saved;
  }
} catch { state = null; }
render();
