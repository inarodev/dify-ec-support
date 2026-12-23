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
    <div className="flex flex-col gap-1">
      <Button
        size="pill"
        className={className}
        onClick={() => setHasFailed(!openChat())}
      >
        {children}
      </Button>
      {hasFailed && (
        <p role="status" className="text-xs text-destructive">
          チャットを読み込み中です。少し待ってから、もう一度押してください。
        </p>
      )}
    </div>
  );
}
