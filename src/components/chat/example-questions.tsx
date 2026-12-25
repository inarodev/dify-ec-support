"use client";

import { useState } from "react";
import { openChat } from "@/lib/dify-chat";

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export function ExampleQuestions({ questions }: { questions: string[] }) {
  const [message, setMessage] = useState("");

  // Difyの埋め込みには入力欄に文を入れておく仕組みがないので、コピーして貼り付けてもらう
  async function handleAsk(question: string) {
    // 消さないと、続けて押したとき、同じ案内の2回目が読み上げられない
    setMessage("");
    const isCopied = await copyText(question);
    const isOpened = openChat();
    if (!isCopied) {
      setMessage(
        `コピーできませんでした。チャットに「${question}」と入力してください。`,
      );
      return;
    }
    setMessage(
      isOpened
        ? "質問をコピーしました。チャットの入力欄に貼り付けて送ってください。"
        : "質問をコピーしました。チャットの読み込みが終わったら、右下のボタンから開いて貼り付けてください。",
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <ul className="flex flex-col gap-2">
        {questions.map((question) => (
          <li key={question}>
            <button
              type="button"
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-left text-sm hover:border-primary hover:bg-accent/40"
              onClick={() => handleAsk(question)}
            >
              {question}
            </button>
          </li>
        ))}
      </ul>
      <p role="status" className="min-h-4 text-xs text-primary">
        {message}
      </p>
    </div>
  );
}
