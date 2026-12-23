"use client";

import { useEffect } from "react";
import { removeChat } from "@/lib/dify-chat";

// 公開したWebアプリのトークン。ページに出る値なので、シークレットではない
const TOKEN = "M1bI5BRls0hJCoue";
const BASE_URL = "https://udify.app";

declare global {
  interface Window {
    difyChatbotConfig?: {
      token: string;
      baseUrl: string;
      dynamicScript: boolean;
    };
  }
}

export function DifyChat() {
  useEffect(() => {
    let script: HTMLScriptElement | undefined;
    // 開発時のReactはuseEffectを2回動かす。読み込み中のスクリプトは外しても実行され、
    // チャットの窓が2つできるので、追加を少し遅らせて、1回目は取り消せるようにする
    const timer = window.setTimeout(() => {
      window.difyChatbotConfig = {
        token: TOKEN,
        baseUrl: BASE_URL,
        // ないと、スクリプトがページの読み込み完了を待ち続けて動かない
        dynamicScript: true,
      };
      script = document.createElement("script");
      script.src = `${BASE_URL}/embed.min.js`;
      script.id = TOKEN;
      document.body.appendChild(script);
    });

    return () => {
      window.clearTimeout(timer);
      script?.remove();
      removeChat();
    };
  }, []);

  return null;
}
