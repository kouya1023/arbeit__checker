"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { formatReviewDate } from "@/lib/formatReviewDate";
import { geocodeAddresses } from "@/lib/geocode";
import { THEME, outfit } from "../../theme";
import StarRating from "../../components/StarRating";
import type { MapStore } from "../../map/StoreMap";

// Leaflet は window を参照するため SSR しない
const StoreMap = dynamic(() => import("../../map/StoreMap"), { ssr: false });

type ReviewSummary = { id: number; rating: number; numberOfPeople: string; createdAt: string | null; likeCount: number };

export default function StoreReviewListPage() {
  const params = useParams<{ storeId: string }>();
  const storeId = params.storeId;

  const [storeName, setStoreName] = useState<string | null>(null);
  const [municipalityName, setMunicipalityName] = useState<string | null>(null);
  const [industryName, setIndustryName] = useState<string | null>(null);
  const [mapStore, setMapStore] = useState<MapStore | null>(null);
  const [reviews, setReviews] = useState<ReviewSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchData() {
      setLoading(true);

      const [storeResult, reviewResult] = await Promise.all([
        supabase.from("store").select("name, munisipality_id, type_of_industry_id, adress").eq("id", storeId).maybeSingle(),
        supabase
          .from("review")
          .select("id, stage_evaluation, number_of_people, created_at, review_like(count)")
          .eq("store_id", storeId),
      ]);

      if (reviewResult.error) {
        setError(reviewResult.error.message);
        setLoading(false);
        return;
      }

      setStoreName((storeResult.data?.name as string) ?? null);

      const municipalityId = storeResult.data?.munisipality_id;
      if (municipalityId !== null && municipalityId !== undefined) {
        const { data: municipality } = await supabase
          .from("municipality")
          .select("name")
          .eq("id", municipalityId)
          .maybeSingle();
        setMunicipalityName((municipality?.name as string) ?? null);
      }

      const industryId = storeResult.data?.type_of_industry_id;
      if (industryId !== null && industryId !== undefined) {
        const { data: industry } = await supabase
          .from("type_of_industry")
          .select("name")
          .eq("id", industryId)
          .maybeSingle();
        setIndustryName((industry?.name as string) ?? null);
      }
      setReviews(
        (reviewResult.data ?? []).map((row) => ({
          id: row.id as number,
          rating: Number(row.stage_evaluation) || 0,
          numberOfPeople: (row.number_of_people as string) ?? "",
          createdAt: (row.created_at as string) ?? null,
          likeCount: (row.review_like as { count: number }[] | null)?.[0]?.count ?? 0,
        }))
      );
      setLoading(false);

      // 店舗に登録された住所を緯度経度に変換して地図に出す
      const address = ((storeResult.data?.adress as string | null) ?? "").trim();
      if (address && storeResult.data) {
        const point = (await geocodeAddresses([address])).get(address);
        if (point) {
          setMapStore({
            id: Number(storeId),
            name: storeResult.data.name as string,
            municipalityId: null,
            address,
            ...point,
          });
        }
      }
    }

    fetchData();
  }, [storeId]);

  return (
    <div
      className={`flex min-h-screen flex-1 flex-col bg-[color:var(--background)] text-[color:var(--foreground)] ${outfit.className}`}
      style={THEME}
    >
      <header className="bg-[color:var(--secondary)]">
        <div className="max-w-6xl mx-auto px-5 py-4">
          <Link href="/" className="text-white/70 hover:text-white text-sm font-bold">
            ← 店舗一覧に戻る
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <h1 className="text-white font-black text-2xl">{storeName ?? "口コミ一覧"}</h1>
            {industryName && (
              <span className="text-sm font-bold text-white bg-white/15 rounded-full px-3 py-1">{industryName}</span>
            )}
          </div>
          {storeName && (
            <a
              href={`https://jp.indeed.com/jobs?q=${encodeURIComponent(storeName)}&l=${encodeURIComponent(`沖縄県${municipalityName ?? ""}`)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block mt-3 text-sm font-bold text-white bg-white/15 hover:bg-white/25 rounded-full px-4 py-1.5 transition-colors"
            >
              Indeedで求人を見る ↗
            </a>
          )}
        </div>
      </header>

      <section className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-5 py-10">
        <p className="text-sm text-[color:var(--muted-foreground)] mb-5">
          {loading ? "読み込み中..." : `${reviews.length}件の口コミ`}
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
        ) : reviews.length === 0 ? (
          <div className="text-center py-16 text-[color:var(--muted-foreground)]">
            <p className="font-semibold">この店舗の口コミはまだありません</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
            {reviews.map((r) => (
              <Link
                key={r.id}
                href={`/store/${storeId}/${r.id}`}
                className="block bg-[color:var(--card)] rounded-2xl p-5 border border-[color:var(--border)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg cursor-pointer"
              >
                <div className="flex items-center gap-2 mb-2">
                  <StarRating value={r.rating} />
                  <span className="text-sm font-bold text-[color:var(--muted-foreground)]">{r.rating.toFixed(1)}</span>
                </div>
                <p className="text-sm text-[color:var(--muted-foreground)]">
                  アルバイト人数: {r.numberOfPeople || "不明"}
                </p>
                <p className="text-xs text-[color:var(--muted-foreground)] mt-2">
                  投稿日時: {formatReviewDate(r.createdAt)}
                </p>
                <p className="mt-2 flex items-center gap-1 text-sm font-bold text-[color:var(--muted-foreground)]">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden>
                    <path d="M12 20.5C5 16 3 12.6 3 9.5 3 7 5 5 7.5 5c1.8 0 3.3 1 4.5 2.700C13.200 6 14.700 5 16.500 5 19 5 21 7 21 9.500c0 3.100-2 6.500-9 11z" />
                  </svg>
                  {r.likeCount}
                </p>
              </Link>
            ))}
          </div>
        )}

        {mapStore && (
          <div className="mt-auto pt-10">
            <h2 className="mb-3 text-lg font-black">店舗の場所</h2>
            <p className="mb-3 text-sm text-[color:var(--muted-foreground)]">{mapStore.address}</p>
            <div className="h-80 overflow-hidden rounded-2xl border border-[color:var(--border)]">
              <StoreMap stores={[mapStore]} focus={null} />
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
