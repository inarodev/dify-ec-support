const BUTTON_ID = "dify-chatbot-bubble-button";
const WINDOW_ID = "dify-chatbot-bubble-window";

/** 右下のDifyのチャットを開く。Difyのスクリプトがまだ読み込まれていなければfalse */
export function openChat(): boolean {
  const button = document.getElementById(BUTTON_ID);
  if (!button) return false;
  const chatWindow = document.getElementById(WINDOW_ID);
  // 開いているときに押すと閉じてしまう
  if (!chatWindow || chatWindow.style.display === "none") button.click();
  return true;
}

export function removeChat(): void {
  document.getElementById(BUTTON_ID)?.remove();
  document.getElementById(WINDOW_ID)?.remove();
}
