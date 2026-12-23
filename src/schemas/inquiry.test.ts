import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { fieldErrorsOf } from "@/lib/zod-errors";
import {
  inquiryFilterSchema,
  inquiryIdSchema,
  inquiryRecordSchema,
} from "@/schemas/inquiry";

// 選んでいない項目は、フォームから空文字で届く
const EMPTY_FORM = {
  status: "in_progress",
  contact_record: "",
  stock_result: "",
  staff_memo: "",
};

function errorsOf(form: Record<string, string>) {
  const { error } = inquiryRecordSchema.safeParse({ ...EMPTY_FORM, ...form });
  return error ? fieldErrorsOf(error) : {};
}

describe("inquiryRecordSchema：対応の記録", () => {
  it("選んでいない項目と空のメモは、nullにそろえる", () => {
    assert.deepEqual(inquiryRecordSchema.parse(EMPTY_FORM), {
      status: "in_progress",
      hold_reason: null,
      hold_note: null,
      contact_record: null,
      stock_result: null,
      staff_memo: null,
    });
  });

  it("保留は、理由がないとhold_reasonのエラーになる", () => {
    assert.deepEqual(Object.keys(errorsOf({ status: "on_hold" })), [
      "hold_reason",
    ]);
    assert.deepEqual(
      errorsOf({ status: "on_hold", hold_reason: "waiting_store" }),
      {},
    );
  });

  it("保留の理由が「その他」のときは、空白だけのメモもhold_noteのエラーになる", () => {
    const form = { status: "on_hold", hold_reason: "other" };
    assert.deepEqual(Object.keys(errorsOf({ ...form, hold_note: "  " })), [
      "hold_note",
    ]);
    assert.deepEqual(errorsOf({ ...form, hold_note: "調査中" }), {});
  });

  it("一覧にない値は受け付けない", () => {
    assert.deepEqual(Object.keys(errorsOf({ status: "deleted" })), ["status"]);
  });
});

describe("URLの値", () => {
  it("受付番号の形だけを受け付ける", () => {
    assert.ok(inquiryIdSchema.safeParse("Q-261216-001").success);
    assert.ok(!inquiryIdSchema.safeParse("Q-261216").success);
    assert.ok(!inquiryIdSchema.safeParse("' OR 1=1").success);
  });

  it("絞り込みは、なければ「対応が必要」、知らない値ならエラーにする", () => {
    assert.equal(inquiryFilterSchema.parse(undefined), "active");
    assert.equal(inquiryFilterSchema.parse("on_hold"), "on_hold");
    assert.ok(!inquiryFilterSchema.safeParse("unknown").success);
    assert.ok(!inquiryFilterSchema.safeParse(["open", "done"]).success);
  });
});
