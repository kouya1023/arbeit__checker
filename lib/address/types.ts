// ブラウザとサーバーの両方から読み込まれるため、Node 専用の import は置かない。

export type AddressLookupStatus =
  | "updated" // 住所を見つけて store.adress に保存した
  | "skipped" // すでに住所が登録されている（何もしない）
  | "not_found" // 店舗が見つからない、または住所を特定できなかった
  | "not_updated" // 住所は見つかったが、保存できなかった（権限・競合など）
  | "failed"; // 住所検索そのものが失敗した（AI の障害・設定ミスなど）

export type AddressLookupResponse = { status: AddressLookupStatus };
