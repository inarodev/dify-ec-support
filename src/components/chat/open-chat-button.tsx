"use client";

import { type ReactNode, useState } from "react";
import { openChat } from "@/lib/dify-chat";
import { cn } from "@/lib/utils";

export function OpenChatButton({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  const [hasFailed, setHasFailed] = useState(false);

  return (
    <div className="flex flex-col">
      <button
        type="button"
        className={cn(
          "rounded-2xl bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-strong",
          className,
        )}
        onClick={() => setHasFailed(!openChat())}
      >
        {children}
      </button>
      {/* 文と同時に要素を足すと読み上げられないことがあるので、空のまま先に置く */}
      <div role="status">
        {hasFailed && (
          <p className="pt-1 text-xs text-destructive">
            チャットを読み込み中です。少し待ってから、もう一度押してください。
          </p>
        )}
      </div>
    </div>
  );
}
