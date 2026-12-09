/* app.js
 * 화면 흐름: 이름 입력 → 카드 뽑기 → 결과 보기
 */
(() => {
  "use strict";

  const PICK_COUNT = 3;

  // 점수가 높은 등급부터 순서대로 적어요.
  const GRADES = [
    { min: 90, title: "운명적인 궁합", advice: "카드가 두 사람을 강하게 이어 주고 있어요. 지금의 마음을 솔직하게 표현해 보세요." },
    { min: 75, title: "찰떡 궁합", advice: "서로 잘 맞는 부분이 많아요. 작은 배려를 이어 가면 더 단단해져요." },
    { min: 60, title: "노력하면 최고", advice: "다른 점이 매력이 되는 조합이에요. 대화로 속도를 맞춰 가세요." },
    { min: 45, title: "천천히 알아가는 사이", advice: "서두르면 어긋나기 쉬워요. 시간을 두고 서로를 이해해 보세요." },
    { min: 0, title: "이해가 필요한 시기", advice: "어려움이 있어도 카드는 가능성을 말해요. 솔직한 대화가 첫걸음이에요." },
  ];

  // 현재 진행 상태
  const state = { nameA: "", nameB: "", round: 0, drawn: [], flipped: 0, shareText: "" };

  const $ = (selector) => document.querySelector(selector);

  /* ---------- 유틸 ---------- */

  function escapeHtml(text) {
    const map = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };
    return text.replace(/[&<>"]/g, (ch) => map[ch]);
  }

  // 같은 문자열이면 항상 같은 숫자 순서가 나오는 난수 생성기
  function createRng(seedText) {
    let h = 2166136261;
    for (let i = 0; i < seedText.length; i++) {
      h ^= seedText.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return () => {
      h += 0x6d2b79f5;
      let t = h;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function showScreen(id) {
    document.querySelectorAll(".screen").forEach((el) => {
      el.classList.toggle("on", el.id === id);
    });
    window.scrollTo(0, 0);
  }

  let toastTimer;
  function notify(message) {
    const toast = $("#toast");
    toast.textContent = message;
    toast.classList.add("on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("on"), 2600);
  }

  /* ---------- 1. 이름 입력 ---------- */

  function startReading() {
    state.nameA = $("#name-a").value.trim();
    state.nameB = $("#name-b").value.trim();

    if (!state.nameA || !state.nameB) {
      $("#error").textContent = "두 사람의 이름을 모두 입력해 주세요.";
      return;
    }
    $("#error").textContent = "";
    state.round = 0;
    dealCards();
    showScreen("screen-draw");
  }

  /* ---------- 2. 카드 뽑기 ---------- */

  function dealCards() {
    const { nameA, nameB, round } = state;

    // 이름 순서와 상관없이 같은 두 사람이면 같은 카드가 나와요.
    const seed = [nameA, nameB].map((n) => n.toLowerCase()).sort().join("|") + "#" + round;
    const rng = createRng(seed);

    // 카드 번호를 섞은 뒤 앞에서 3장을 뽑아요.
    const order = Tarot.CARDS.map((_, index) => index);
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    state.drawn = order.slice(0, PICK_COUNT);
    state.flipped = 0;

    const labels = [`${nameA}의 마음`, `${nameB}의 마음`, "두 사람의 미래"];
    $("#card-row").innerHTML = labels
      .map(
        (label, i) => `
      <div class="slot">
        <div class="pos">${escapeHtml(label)}</div>
        <button class="card" data-index="${i}" aria-label="카드 ${i + 1} 뒤집기">
          <div class="in"><div class="f">✦</div><div class="b"></div></div>
        </button>
        <div class="msg" id="msg-${i}"></div>
      </div>`
      )
      .join("");

    $("#result").hidden = true;
    $("#guide").textContent = "카드를 한 장씩 눌러 뒤집어 보세요.";
  }

  function flipCard(button) {
    if (button.classList.contains("on")) return;

    const index = Number(button.dataset.index);
    const [name, number, glyph, keyword, message] = Tarot.CARDS[state.drawn[index]];

    button.querySelector(".b").innerHTML =
      `<div class="no">${number}</div><div class="gl">${glyph}</div>` +
      `<div class="nm">${name}</div><div class="kw">${keyword}</div>`;
    button.classList.add("on");

    const msg = $(`#msg-${index}`);
    msg.textContent = message;
    msg.classList.add("on");

    state.flipped++;
    if (state.flipped < PICK_COUNT) {
      $("#guide").textContent = `${PICK_COUNT - state.flipped}장 남았어요.`;
    } else {
      setTimeout(showResult, 900); // 마지막 카드가 뒤집힌 뒤 결과를 보여 줘요.
    }
  }

  /* ---------- 3. 결과 ---------- */

  function showResult() {
    const { nameA, nameB, round, drawn } = state;

    const average = drawn.reduce((sum, i) => sum + Tarot.CARDS[i][5], 0) / PICK_COUNT;
    // 같은 두 사람이면 같은 점수가 나오도록, 시드가 정해 주는 -3 ~ +3 보정을 더해요.
    const bonus = createRng(nameA + nameB + round + "score")() * 6 - 3;
    const score = Math.max(1, Math.min(100, Math.round(average + bonus)));
    const grade = GRADES.find((g) => score >= g.min);
    const cardNames = drawn.map((i) => Tarot.CARDS[i][0]).join(" · ");

    state.shareText =
      `🔮 ${nameA} ♥ ${nameB} 타로 궁합\n` +
      `${score}점 · ${grade.title}\n` +
      `카드: ${cardNames}\n` +
      `"${grade.advice}"`;

    const result = $("#result");
    result.hidden = false;
    result.innerHTML = `
      <div class="sc">${score}<small>점</small></div>
      <div class="meter"><i id="meter-fill"></i></div>
      <h2>${grade.title}</h2>
      <p>${escapeHtml(nameA)}님과 ${escapeHtml(nameB)}님의 카드는 ${cardNames}예요.</p>
      <p>${grade.advice}</p>
      <div class="acts">
        <button class="btn kakao" data-action="share">카카오톡으로 공유</button>
        <button class="btn alt" data-action="copy">결과 복사</button>
        <button class="btn alt" data-action="redraw">다시 뽑기</button>
        <button class="btn alt" data-action="reset">새 이름으로</button>
      </div>`;

    $("#guide").textContent = "결과가 나왔어요.";
    setTimeout(() => { $("#meter-fill").style.width = `${score}%`; }, 50);
    result.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  /* ---------- 버튼 연결 ---------- */

  const actions = {
    start: startReading,
    share: () => Tarot.share.send(state.shareText, notify),
    copy: () => Tarot.share.copy(state.shareText, notify),
    redraw: () => {
      state.round++;
      dealCards();
      window.scrollTo(0, 0);
    },
    reset: () => {
      $("#name-a").value = "";
      $("#name-b").value = "";
      showScreen("screen-name");
    },
  };

  document.addEventListener("click", (event) => {
    const card = event.target.closest(".card");
    if (card) return flipCard(card);

    const button = event.target.closest("[data-action]");
    if (button) actions[button.dataset.action]();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && $("#screen-name").classList.contains("on")) startReading();
  });
})();
