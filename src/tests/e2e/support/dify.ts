import { expect, type Page } from "@playwright/test";

// Difyのバブルは外部のスクリプト（udify.app）が作るので、読み込みに時間がかかることがある
const DIFY_TIMEOUT = 30_000;

/** Difyのスクリプトが読み込まれ、右下のバブルが出るまで待つ */
export async function waitForDifyBubble(page: Page) {
  // Difyが作る要素にはroleや文字がないので、IDで探す
  await expect(page.locator("#dify-chatbot-bubble-button")).toBeVisible({
    timeout: DIFY_TIMEOUT,
  });
}
