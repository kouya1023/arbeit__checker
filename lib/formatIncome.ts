/** 投稿フォームで選べる月収の上限（円）。この値は「15万円以上」を表す */
export const INCOME_MAX = 150_000;

/** 月収（円）を「約8.5万円」の形にする。上限以上は「15万円以上」と表示する */
export function formatIncome(income: number) {
  return income >= INCOME_MAX ? `${INCOME_MAX / 10_000}万円以上` : `約${income / 10_000}万円`;
}
