import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { buildSlackMessage, escapeSlack, notifyNewInquiry } from "@/lib/slack";
import type { InquiryNotice } from "@/types/slack";

const NOTICE: InquiryNotice = {
  id: "Q-261215-001",
  category: "wrong_or_defective",
  priority: "high",
  summary: "Mを注文したのにLが届いた。\n交換したい",
  dueLabel: "翌営業日の12月16日（水）中",
  adminUrl: "https://example.com/admin/inquiries/Q-261215-001",
};

// blocksの中の文をすべてつなげる（どこに何が出たかより、出ているかを確かめるため）
const allText = (message: ReturnType<typeof buildSlackMessage>) =>
  JSON.stringify(message.blocks);

describe("escapeSlack", () => {
  it("&・<・>を置き換え、ほかの文字はそのまま", () => {
    assert.equal(
      escapeSlack("<@U123> & <https://x.example|リンク>"),
      "&lt;@U123&gt; &amp; &lt;https://x.example|リンク&gt;",
    );
    assert.equal(escapeSlack("サイズ交換（M→L）"), "サイズ交換（M→L）");
  });
});

describe("buildSlackMessage", () => {
  it("受付番号・分類・優先度・返答期限・管理画面へのリンクを載せる", () => {
    const message = buildSlackMessage(NOTICE);
    assert.equal(
      message.text,
      "新しい問い合わせ：Q-261215-001（誤配送・不良・優先度：高）",
    );
    const text = allText(message);
    assert.match(text, /Q-261215-001/);
    assert.match(text, /誤配送・不良/);
    assert.match(text, /\*優先度\*\\n高/);
    assert.match(text, /翌営業日の12月16日（水）中/);
    assert.match(
      text,
      /<https:\/\/example.com\/admin\/inquiries\/Q-261215-001\|管理画面で開く>/,
    );
  });

  it("優先度がnormalなら「通常」", () => {
    const message = buildSlackMessage({
      ...NOTICE,
      category: "order_change",
      priority: "normal",
    });
    assert.match(allText(message), /\*優先度\*\\n通常/);
  });

  it("要約は1行ずつ引用にし、お客さんの文の<>&はリンクやメンションにならないよう置き換える", () => {
    const message = buildSlackMessage({
      ...NOTICE,
      summary: "<!channel> 至急\nA&B",
    });
    const text = allText(message);
    assert.match(text, />&lt;!channel&gt; 至急\\n>A&amp;B/);
    assert.doesNotMatch(text, /<!channel>/);
  });
});

describe("notifyNewInquiry", () => {
  const realFetch = globalThis.fetch;
  afterEach(() => {
    globalThis.fetch = realFetch;
  });

  // fetchを差し替えて、送ったURLと中身を記録する
  function stubFetch(response: Response | Error) {
    const calls: { url: string; init: RequestInit }[] = [];
    globalThis.fetch = (async (url: string, init: RequestInit) => {
      calls.push({ url, init });
      if (response instanceof Error) throw response;
      return response;
      // fetchのほかの呼び方には対応しないので、asで合わせる
    }) as typeof fetch;
    return calls;
  }

  const env = {
    SLACK_NOTIFY: "on",
    SLACK_WEBHOOK_URL: "https://hooks.example.com/services/test",
  };

  it("onでURLがあれば、WebhookにJSONをPOSTする", async () => {
    const calls = stubFetch(new Response("ok"));
    await notifyNewInquiry(env, NOTICE);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].url, env.SLACK_WEBHOOK_URL);
    assert.equal(calls[0].init.method, "POST");
    assert.deepEqual(
      JSON.parse(String(calls[0].init.body)),
      buildSlackMessage(NOTICE),
    );
  });

  it("offのとき、URLがないときは送らない", async () => {
    const calls = stubFetch(new Response("ok"));
    await notifyNewInquiry({ ...env, SLACK_NOTIFY: "off" }, NOTICE);
    await notifyNewInquiry({ ...env, SLACK_WEBHOOK_URL: "" }, NOTICE);
    assert.equal(calls.length, 0);
  });

  it("送れなくても例外にしない（問い合わせの登録は済んでいるため）", async (t) => {
    // エラーのログはテストの出力に出さない
    t.mock.method(console, "error", () => {});
    stubFetch(new Response("no", { status: 500 }));
    await assert.doesNotReject(notifyNewInquiry(env, NOTICE));
    stubFetch(new Error("network"));
    await assert.doesNotReject(notifyNewInquiry(env, NOTICE));
  });
});
