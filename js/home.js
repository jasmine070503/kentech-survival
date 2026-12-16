// 홈: 엔딩 미리보기(본 엔딩만 공개)와 성향 소개 카드
const collection = loadCollection();

document.getElementById("teasers").innerHTML = ENDINGS.map((e) => {
  const seen = !!collection[e.id];
  return `<div class="card ending-teaser ${seen ? "" : "locked"}">
    <div class="emoji-big">${seen ? e.emoji : "❓"}</div>
    <div class="q">${seen ? e.name : "???"}</div>
  </div>`;
}).join("");

const seenCount = Object.keys(collection).length;
if (seenCount > 0) {
  document.getElementById("teaserInfo").textContent = `지금까지 ${seenCount}개의 엔딩을 만났어요. 남은 엔딩을 찾아보세요.`;
}

document.getElementById("typePreview").innerHTML = TYPES.map((t) => `
  <div class="card type-card" onclick="location.href='play.html?type=${t.id}'">
    <div class="emoji-big">${t.emoji}</div>
    <h3>${t.name}</h3>
    <div class="quote">"${t.quote}"</div>
    <p>${t.desc}</p>
  </div>`).join("");

if (localStorage.getItem(SAVE_KEY)) {
  document.getElementById("startBtn").textContent = "이어서 하기";
}
