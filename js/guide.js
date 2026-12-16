// 신입생 가이드: 탭 메뉴 전환과 트랙 카드
document.querySelectorAll(".tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach((t) => t.classList.remove("active"));
    tab.classList.add("active");
    document.querySelectorAll(".tab-panel").forEach((p) => (p.hidden = true));
    document.getElementById("panel-" + tab.dataset.tab).hidden = false;
  });
});

document.getElementById("trackList").innerHTML = TRACKS.map((t) => `
  <div class="card" style="text-align:center; padding:18px;">
    <div style="font-size:30px">${t.emoji}</div>
    <b>${t.name}</b>
  </div>`).join("");
