"use client";

import { type ReactNode, useState } from "react";
import { Button } from "@/components/ui/button";
import { openChat } from "@/lib/dify-chat";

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
      <Button
        size="pill"
        className={className}
        onClick={() => setHasFailed(!openChat())}
      >
        {children}
      </Button>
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
