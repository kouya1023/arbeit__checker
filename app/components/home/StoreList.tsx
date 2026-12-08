import Link from "next/link";
import StarRating from "../StarRating";
import type { Store } from "../../types";

type Props = {
  filtered: Store[];
  loading: boolean;
  error: string | null;
};

export default function StoreList({ filtered, loading, error }: Props) {

  return (
<section className="max-w-6xl mx-auto px-5 pb-10 pt-6">
        <p className="text-sm text-[color:var(--muted-foreground)] mb-5">
          {loading ? "読み込み中..." : `${filtered.length}件の店舗`}
        </p>

        {loading ? (
          <div className="text-center py-16 text-[color:var(--muted-foreground)]">
            <p className="font-semibold">読み込み中...</p>
          </div>
        ) : error ? (
          <div className="text-center py-16 text-[color:var(--muted-foreground)]">
            <p className="text-4xl mb-3">⚠️</p>
            <p className="font-semibold">データの取得に失敗しました</p>
            <p className="text-sm mt-1">{error}</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16 text-[color:var(--muted-foreground)]">
            <p className="text-4xl mb-3">🔍</p>
            <p className="font-semibold">該当する店舗が見つかりませんでした</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
            {filtered.map((s) => (
              <Link
                key={s.id}
                href={`/store/${s.id}`}
                className="block bg-[color:var(--card)] rounded-2xl p-5 border border-[color:var(--border)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg cursor-pointer"
              >
                <div className="mb-2 flex items-start justify-between gap-2">
                  <p className="font-bold text-lg">{s.name}</p>
                  {s.recruitingStatus === "募集中" ? (
                    <span className="shrink-0 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-700">
                      募集中
                    </span>
                  ) : s.recruitingStatus === "募集していない" ? (
                    <span className="shrink-0 rounded-full bg-red-50 px-2 py-0.5 text-xs font-bold text-red-700">
                      募集していない
                    </span>
                  ) : (
                    <span className="shrink-0 rounded-full bg-[color:var(--background)] px-2 py-0.5 text-xs font-bold text-[color:var(--muted-foreground)]">
                      {s.recruitingStatus === "不明" ? "不明" : "情報なし"}
                    </span>
                  )}
                </div>
                {s.averageRating === null ? (
                  <p className="text-sm font-bold text-[color:var(--muted-foreground)]">
                    評価なし
                  </p>
                ) : (
                  <div className="flex items-center gap-2">
                    <StarRating value={s.averageRating} />
                    <span className="text-sm font-bold text-[color:var(--muted-foreground)]">
                      {s.averageRating.toFixed(1)}（{s.reviewCount}件）
                    </span>
                  </div>
                )}
              </Link>
            ))}
          </div>
        )}
      </section>
  );
}
