import { ExampleQuestions } from "@/components/chat/example-questions";
import { OpenChatButton } from "@/components/chat/open-chat-button";
import { Card } from "@/components/ui/card";

const EXAMPLES = [
  "送料はいくらですか？",
  "身長160cmで普段Mです。PETALUNEのセンタープレスストレートパンツはMとLどっちがいいですか？",
  "PF-001の黒のMサイズ、在庫はありますか？",
  "今注文したら、いつ届きますか？",
  "Mを頼んだのにLが届きました",
];

export function ChatGuide() {
  return (
    <Card
      as="aside"
      aria-labelledby="chat-heading"
      className="flex flex-col gap-4"
    >
      <div className="flex flex-col gap-2">
        <h2 id="chat-heading" className="font-bold">
          サイズと在庫は、チャットで相談できます
        </h2>
        <p className="text-sm text-muted-foreground">
          身長と普段のサイズを送ると、ブランドごとのサイズ感をもとにおすすめのサイズをお答えします。在庫や届く日の目安も聞けます。
        </p>
      </div>
      <OpenChatButton className="w-full">チャットを開く</OpenChatButton>
      <div className="flex flex-col gap-3">
        <div>
          <h3 className="text-sm font-medium">質問の例</h3>
          <p className="text-xs text-muted-foreground">
            押すと質問をコピーして、チャットを開きます。
          </p>
        </div>
        <ExampleQuestions questions={EXAMPLES} />
      </div>
      <div className="flex flex-col gap-2 border-t border-border pt-3 text-xs/relaxed text-muted-foreground">
        <p>
          デモのため、個人情報は入力しないでください。名前や連絡先は、ダミー（例：山田花子、注文番号A-0001、hanako@example.com）で試せます。
        </p>
        <p>
          このデモは無料枠のLLM（Gemini）で動かしています。アクセスが集中した日は利用上限に達し、応答しないことがあります。
        </p>
      </div>
    </Card>
  );
}
