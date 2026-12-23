/** 受付番号の、連番より前の部分（例：Q-261216-）。dateKeyは日本時間の受付日 */
export function inquiryIdPrefix(dateKey: string): string {
  return `Q-${dateKey.slice(2).replaceAll("-", "")}-`;
}

export function formatInquiryId(dateKey: string, seq: number): string {
  return `${inquiryIdPrefix(dateKey)}${String(seq).padStart(3, "0")}`;
}
