"use client";

import { useEffect } from "react";

// Difyのチャットボット（公開したWebアプリのトークン。公開している値なので、シークレットではない）
const TOKEN = "M1bI5BRls0hJCoue";

declare global {
  interface Window {
    difyChatbotConfig?: { token: string; baseUrl?: string; dynamicScript?: boolean };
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
    window.difyChatbotConfig = { token: TOKEN, baseUrl: "https://udify.app", dynamicScript: true };
    const script = document.createElement("script");
    script.src = "https://udify.app/embed.min.js";
    script.id = TOKEN;
    script.defer = true;
    document.body.appendChild(script);

    // ほかのページへ移るときは、バブルとチャットの窓も消す
    return () => {
      script.remove();
      document.getElementById("dify-chatbot-bubble-button")?.remove();
      document.getElementById("dify-chatbot-bubble-window")?.remove();
    };
  }, []);

  return null;
}
