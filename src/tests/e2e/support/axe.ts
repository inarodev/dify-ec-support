import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";

const WCAG_22_AA = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

/** WCAG 2.2のレベルAAの違反を、失敗したときに読みやすい形で返す */
export async function findA11yViolations(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(WCAG_22_AA)
    // Difyのスクリプトが作る要素は、このアプリでは直せない
    .exclude("#dify-chatbot-bubble-button")
    .exclude("#dify-chatbot-bubble-window")
    // Next.jsの開発用のボタン。本番には出ない
    .exclude("nextjs-portal")
    .analyze();

  return results.violations.map((v) => ({
    rule: v.id,
    impact: v.impact,
    help: v.help,
    elements: v.nodes.map((n) => ({
      target: n.target.join(" "),
      summary: n.failureSummary,
    })),
  }));
}
