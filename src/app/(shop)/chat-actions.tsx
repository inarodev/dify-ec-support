"use client";

import { type ReactNode, useState } from "react";

/**
 * 右下のDifyのチャットを開く。Difyのスクリプトが作るボタンを押したことにする。
 * 窓がもう開いているときは押さない（押すと閉じてしまうため）。スクリプトの読み込み前ならfalseを返す
 */
function openChat(): boolean {
  const button = document.getElementById("dify-chatbot-bubble-button");
  if (!button) return false;
  const win = document.getElementById("dify-chatbot-bubble-window");
  if (!win || win.style.display === "none") button.click();
  return true;
}

export function OpenChatButton({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  const [failed, setFailed] = useState(false);
  return (
    <>
      <button
        type="button"
        className={className}
        onClick={() => setFailed(!openChat())}
      >
        {children}
      </button>
      {failed && (
        <span role="status" className="text-xs text-selvedge">
          チャットを読み込み中です。少し待ってから、もう一度押してください。
        </span>
      )}
    </>
  );
}

/**
 * 質問の文をコピーして、チャットを開く。
 * Difyの埋め込みには、入力欄に文を入れておく仕組みがないので、貼り付けて送ってもらう
 */
function useAskInChat() {
  const [message, setMessage] = useState("");

  async function ask(question: string) {
    let copied = true;
    try {
      await navigator.clipboard.writeText(question);
    } catch {
      copied = false;
    }
    const opened = openChat();
    if (!copied)
      setMessage(
        `コピーできませんでした。チャットに「${question}」と入力してください。`,
      );
    else if (!opened)
      setMessage(
        "質問をコピーしました。チャットの読み込みが終わったら、右下のボタンから開いて貼り付けてください。",
      );
    else
      setMessage(
        "質問をコピーしました。チャットの入力欄に貼り付けて送ってください。",
      );
  }

  return { ask, message };
}

export function ExampleQuestions({ questions }: { questions: string[] }) {
  const { ask, message } = useAskInChat();
  return (
    <>
      <ul className="mt-3 space-y-2">
        {questions.map((q) => (
          <li key={q}>
            <button
              type="button"
              onClick={() => ask(q)}
              className="w-full rounded-md border border-line bg-paper px-3 py-2 text-left text-sm hover:border-indigo hover:bg-chambray/40"
            >
              {q}
            </button>
          </li>
        ))}
      </ul>
      <p role="status" className="mt-2 min-h-[1lh] text-xs text-indigo">
        {message}
      </p>
    </>
  );
}
