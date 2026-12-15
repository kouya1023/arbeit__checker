// 新しく登録した店舗の住所を、サーバーに調べて保存してもらう。
// 住所はおまけの情報なので、失敗しても投稿の流れは止めない（結果は待たず、エラーも握りつぶす）。
export function requestAddressLookup(storeId: number): void {
  void fetch("/api/store-address", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ storeId }),
    // 投稿完了でモーダルが閉じても、リクエストを最後まで送る
    keepalive: true,
  }).catch(() => {});
}
