/* share.js
 * 결과 공유(카카오톡 등)와 복사 기능
 */
window.Tarot = window.Tarot || {};

Tarot.share = (() => {
  const COPIED = "결과를 복사했어요. 카카오톡에 붙여넣기 해 주세요.";
  const FAILED = "복사하지 못했어요. 글자를 길게 눌러 직접 복사해 주세요.";

  // 클립보드 API를 쓸 수 없는 환경을 위한 예비 방법
  function copyWithTextarea(text) {
    const area = document.createElement("textarea");
    area.value = text;
    document.body.appendChild(area);
    area.select();
    try {
      return document.execCommand("copy");
    } catch (err) {
      return false;
    } finally {
      area.remove();
    }
  }

  async function copy(text, notify) {
    try {
      await navigator.clipboard.writeText(text);
      notify(COPIED);
    } catch (err) {
      notify(copyWithTextarea(text) ? COPIED : FAILED);
    }
  }

  // 기기의 공유 시트를 열어요. 여기서 카카오톡을 고르면 돼요.
  // 공유 시트를 쓸 수 없으면 복사로 대신해요.
  async function send(text, notify) {
    if (!navigator.share) return copy(text, notify);
    try {
      await navigator.share({ title: "타로 궁합 결과", text });
    } catch (err) {
      if (err.name !== "AbortError") copy(text, notify);
    }
  }

  return { copy, send };
})();
