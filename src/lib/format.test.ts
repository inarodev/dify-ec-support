import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { formatDateTime, mailtoHref, telHref } from "@/lib/format";

describe("formatDateTime：管理画面の日時（日本時間）", () => {
  it("UTCの日時を、日本時間の「月/日（曜日）時:分」にする", () => {
    assert.equal(formatDateTime("2026-12-15T05:05:00Z"), "12/15（火）14:05");
    assert.equal(
      formatDateTime("2026-12-15T05:05:00.000Z"),
      "12/15（火）14:05",
    ); // DBに入っている形
  });

  it("UTCでは前日でも、日本時間で日付と曜日が変わる", () => {
    assert.equal(formatDateTime("2026-12-15T14:59:00Z"), "12/15（火）23:59");
    assert.equal(formatDateTime("2026-12-15T15:00:00Z"), "12/16（水）0:00");
  });

  it("年をまたぐ：大みそかのUTC 15時半は、元日の0時半", () => {
    assert.equal(formatDateTime("2026-12-31T15:30:00Z"), "1/1（金）0:30");
  });

  it("月・日・時は0埋めせず、分だけ2桁にそろえる", () => {
    assert.equal(formatDateTime("2026-03-02T00:07:00Z"), "3/2（月）9:07");
  });

  it("土曜・日曜の曜日", () => {
    assert.equal(formatDateTime("2026-12-19T03:00:00Z"), "12/19（土）12:00");
    assert.equal(formatDateTime("2026-12-13T03:00:00Z"), "12/13（日）12:00");
  });

  it("秒は切り捨て、時差付きの日時も日本時間で表す", () => {
    assert.equal(formatDateTime("2026-12-15T05:05:59Z"), "12/15（火）14:05");
    assert.equal(
      formatDateTime("2026-12-15T14:05:00+09:00"),
      "12/15（火）14:05",
    );
  });
});

describe("mailtoHref：メーラーで開くリンク", () => {
  const href = mailtoHref("taro.yamada+shop@example.com", "Q-261216-001");
  // URLクラスで分解して、宛先と件名を取り出して確かめる（エンコードの細かい書き方に左右されないように）
  const url = new URL(href);

  it("mailto:の宛先に、メールアドレスをそのまま入れる", () => {
    assert.equal(url.protocol, "mailto:");
    assert.equal(url.pathname, "taro.yamada+shop@example.com");
  });

  it("件名に、ショップ名と受付番号を入れる", () => {
    assert.equal(
      url.searchParams.get("subject"),
      "【SAMPLE SELECT SHOP】お問い合わせ（Q-261216-001）について",
    );
  });

  it("件名はパーセントエンコードし、本文（body）は入れない", () => {
    assert.ok(
      href.startsWith(
        "mailto:taro.yamada+shop@example.com?subject=%E3%80%90SAMPLE%20SELECT%20SHOP%E3%80%91",
      ),
    );
    assert.deepEqual([...url.searchParams.keys()], ["subject"]);
  });
});

describe("telHref：電話をかけるリンク", () => {
  it("ハイフンや空白を除き、数字だけにする", () => {
    assert.equal(telHref("090-0000-1234"), "tel:09000001234");
    assert.equal(telHref("０９０ ００００ １２３４"), "tel:09000001234");
  });

  it("国番号の+は残す", () => {
    assert.equal(telHref("+81-90-0000-1234"), "tel:+819000001234");
  });
});
