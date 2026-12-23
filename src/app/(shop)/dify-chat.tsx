"use client";

import { useEffect } from "react";

// Difyのチャットボット（公開したWebアプリのトークン。公開している値なので、シークレットではない）
const TOKEN = "M1bI5BRls0hJCoue";

declare global {
  interface Window {
    difyChatbotConfig?: {
      token: string;
      baseUrl?: string;
      dynamicScript?: boolean;
    };
  }
}

/**
 * 右下にDifyのチャットのバブルを出す。
 * 設定（window.difyChatbotConfig）を入れてから、Difyの埋め込み用のスクリプトを読み込む（順番が逆だと動かないため）。
 * Difyのスクリプトは、ふつうはページの読み込み完了（body.onload）で動く。ここではあとから読み込むので、
 * dynamicScript: trueで、読み込んだらすぐ動くようにする
 */
export function DifyChat() {
  useEffect(() => {
    let script: HTMLScriptElement | undefined;
    // 開発時のReactは、useEffectを「実行→後片付け→実行」と2回動かす。
    // 読み込み中のスクリプトは外しても実行されてしまい、チャットの窓が2つできるので、
    // 追加を少し遅らせ、1回目は後片付けで取り消す
    const timer = window.setTimeout(() => {
      window.difyChatbotConfig = {
        token: TOKEN,
        baseUrl: "https://udify.app",
        dynamicScript: true,
      };
      script = document.createElement("script");
      script.src = "https://udify.app/embed.min.js";
      script.id = TOKEN;
      script.defer = true;
      document.body.appendChild(script);
    });

    // ほかのページへ移るときは、バブルとチャットの窓も消す
    return () => {
      window.clearTimeout(timer);
      script?.remove();
      document.getElementById("dify-chatbot-bubble-button")?.remove();
      document.getElementById("dify-chatbot-bubble-window")?.remove();
    };
  }, []);

  return null;
}
