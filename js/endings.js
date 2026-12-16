// 엔딩 도감: localStorage에 저장된 엔딩 기록을 카드로 보여준다
function renderDex() {
  const col = loadCollection();
  const seen = ENDINGS.filter((e) => col[e.id]).length;
  document.getElementById("progressBar").style.width = (seen / ENDINGS.length) * 100 + "%";
  document.getElementById("progressText").textContent = `${seen} / ${ENDINGS.length}`;

  document.getElementById("dex").innerHTML = ENDINGS.map((e) => {
    const rec = col[e.id];
    if (!rec) {
      return `<div class="card dex-card locked">
        <div class="emoji-big">❓</div>
        <h3>???</h3>
        <div class="meta">아직 만나지 못한 엔딩</div>
      </div>`;
    }
    return `<div class="card dex-card">
      <div class="emoji-big">${e.emoji}</div>
      <h3>${e.name}</h3>
      <div class="tagline">${e.tagline}</div>
      <div class="meta">${rec.count}번 달성<br>최초: ${rec.first.name} · 학점 ${rec.first.gpa.toFixed(2)} · ${rec.first.years}년 재학</div>
    </div>`;
  }).join("");
}

document.getElementById("resetBtn").addEventListener("click", () => {
  localStorage.removeItem(COLLECTION_KEY);
  renderDex();
  showToast("엔딩 도감을 초기화했어요.");
});

renderDex();
