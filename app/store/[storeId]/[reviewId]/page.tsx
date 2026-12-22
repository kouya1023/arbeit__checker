"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { formatIncome } from "@/lib/formatIncome";
import { formatReviewDate } from "@/lib/formatReviewDate";
import { THEME, outfit } from "../../../theme";
import StarRating from "../../../components/StarRating";

type ReviewDetail = {
  rating: number;
  createdAt: string | null;
  numberOfPeople: string;
  income: number | null;
  busyness: number | null;
  departmentName: string | null;
  jobDescription: string;
  jobGap: string;
  goodPoints: string;
  badPoints: string;
};

export default function ReviewDetailPage() {
  const params = useParams<{ storeId: string; reviewId: string }>();
  const { storeId, reviewId } = params;

  const [review, setReview] = useState<ReviewDetail | null>(null);
  const [storeName, setStoreName] = useState<string | null>(null);
  const [municipalityName, setMunicipalityName] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchReview() {
      setLoading(true);

      // 店舗名・市町村名（ヘッダー表示・Indeedリンク用）
      const { data: store } = await supabase
        .from("store")
        .select("name, munisipality_id")
        .eq("id", storeId)
        .maybeSingle();
      setStoreName((store?.name as string) ?? null);
      if (store?.munisipality_id !== null && store?.munisipality_id !== undefined) {
        const { data: municipality } = await supabase
          .from("municipality")
          .select("name")
          .eq("id", store.munisipality_id)
          .maybeSingle();
        setMunicipalityName((municipality?.name as string) ?? null);
      }

      const { data, error } = await supabase
        .from("review")
        .select("stage_evaluation, number_of_people, income, busyness, department_id, job_description, job_gap, good_points, bad_points, created_at")
        .eq("id", reviewId)
        .single();

      if (error) {
        setError(error.message);
        setLoading(false);
        return;
      }

      let departmentName: string | null = null;
      if (data.department_id !== null) {
        const { data: department, error: departmentError } = await supabase
          .from("department")
          .select("name")
          .eq("id", data.department_id)
          .maybeSingle();

        if (departmentError) {
          setError(departmentError.message);
          setLoading(false);
          return;
        }

        departmentName = (department?.name as string) ?? null;
      }

      setReview({
        rating: Number(data.stage_evaluation) || 0,
        createdAt: (data.created_at as string) ?? null,
        numberOfPeople: (data.number_of_people as string) ?? "",
        income: (data.income as number | null) ?? null,
        busyness: (data.busyness as number | null) ?? null,
        departmentName,
        jobDescription: (data.job_description as string) ?? "",
        jobGap: (data.job_gap as string) ?? "",
        goodPoints: (data.good_points as string) ?? "",
        badPoints: (data.bad_points as string) ?? "",
      });
      setLoading(false);
    }

    fetchReview();
  }, [reviewId, storeId]);

  return (
    <div
      className={`min-h-screen flex-1 bg-[color:var(--background)] text-[color:var(--foreground)] ${outfit.className}`}
      style={THEME}
    >
      <header className="bg-[color:var(--secondary)]">
        <div className="max-w-3xl mx-auto px-5 py-4">
          <div className="flex items-center gap-4">
            <Link href="/" className="text-white/70 hover:text-white text-sm font-bold">
              ← ホームへ
            </Link>
            <Link
              href={`/store/${storeId}`}
              className="text-white/70 hover:text-white text-sm font-bold"
            >
              ← この店舗の口コミ一覧
            </Link>
          </div>
          <h1 className="text-white font-black text-2xl mt-2">{storeName ?? "口コミ詳細"}</h1>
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

      <section className="max-w-3xl mx-auto px-5 py-10">
        {loading ? (
          <div className="text-center py-16 text-[color:var(--muted-foreground)]">
            <p className="font-semibold">読み込み中...</p>
          </div>
        ) : error || !review ? (
          <div className="text-center py-16 text-[color:var(--muted-foreground)]">
            <p className="text-4xl mb-3">⚠️</p>
            <p className="font-semibold">データの取得に失敗しました</p>
            {error && <p className="text-sm mt-1">{error}</p>}
          </div>
        ) : (
          <div className="bg-[color:var(--card)] rounded-2xl p-6 border border-[color:var(--border)] space-y-5">
            <div>
              <p className="text-xs font-bold text-[color:var(--muted-foreground)] mb-2">総合評価</p>
              <div className="flex items-center gap-2">
                <StarRating value={review.rating} />
                <span className="font-bold">{review.rating.toFixed(1)}</span>
              </div>
            </div>
            <div>
              <p className="text-xs font-bold text-[color:var(--muted-foreground)] mb-2">投稿日時</p>
              <p className="font-medium">{formatReviewDate(review.createdAt)}</p>
            </div>
            <div>
              <p className="text-xs font-bold text-[color:var(--muted-foreground)] mb-2">月収</p>
              <p className="font-medium">{review.income === null ? "記載なし" : formatIncome(review.income)}</p>
            </div>
            <div>
              <p className="text-xs font-bold text-[color:var(--muted-foreground)] mb-2">忙しさ</p>
              <p className="font-medium">{review.busyness === null ? "記載なし" : `${review.busyness} / 10`}</p>
            </div>
            <div>
              <p className="text-xs font-bold text-[color:var(--muted-foreground)] mb-2">部署</p>
              <p className="font-medium">{review.departmentName ?? "部署情報なし"}</p>
            </div>
            {review.goodPoints && (
              <div>
                <p className="text-xs font-bold text-[color:var(--muted-foreground)] mb-2">よかったところ</p>
                <p className="leading-relaxed whitespace-pre-wrap">{review.goodPoints}</p>
              </div>
            )}
            <div>
              <p className="text-xs font-bold text-[color:var(--muted-foreground)] mb-2">求人状況のギャップとよくなかったところ</p>
              <p className="leading-relaxed whitespace-pre-wrap">{review.jobGap || "記載なし"}</p>
            </div>
            <div>
              <p className="text-xs font-bold text-[color:var(--muted-foreground)] mb-2">大学生バイトの人数</p>
              <p className="font-medium">{review.numberOfPeople || "不明"}</p>
            </div>
            {/* 以下は投稿フォームから廃止した項目。過去の口コミに記載がある場合だけ表示する */}
            {review.badPoints && (
              <div>
                <p className="text-xs font-bold text-[color:var(--muted-foreground)] mb-2">よくなかったところ</p>
                <p className="leading-relaxed whitespace-pre-wrap">{review.badPoints}</p>
              </div>
            )}
            {review.jobDescription && (
              <div>
                <p className="text-xs font-bold text-[color:var(--muted-foreground)] mb-2">業務内容</p>
                <p className="leading-relaxed whitespace-pre-wrap">{review.jobDescription}</p>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
