import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // チェックしないファイル
  globalIgnores([
    // Next.jsのビルド成果物と、自動で作られる型定義（eslint-config-nextでも除外しているが、ここにも並べて一覧で見えるようにする）
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // wranglerが自動で作る型定義
    "cloudflare-env.d.ts",
    // OpenNextとwranglerのビルド成果物・ローカルの状態
    ".open-next/**",
    ".wrangler/**",
    // Playwrightの実行結果とレポート（自動で作られるファイル）
    "test-results/**",
    "playwright-report/**",
  ]),
  {
    // Difyのコードノードは、main関数を定義すればDifyが呼ぶ。ファイルの中では使わないので警告しない
    files: ["dify/code/*.js"],
    rules: { "@typescript-eslint/no-unused-vars": ["warn", { varsIgnorePattern: "^main$" }] },
  },
]);

export default eslintConfig;
