"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export default function ReviewLikeButton({ reviewId }: { reviewId: string | number }) {
  const [count, setCount] = useState(0);
  const [liked, setLiked] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const [{ data: userData }, { data, error: fetchError }] = await Promise.all([
        supabase.auth.getUser(),
        supabase.from("review_like").select("user_id").eq("review_id", reviewId),
      ]);
      if (cancelled) return;
      if (fetchError) {
        setError(fetchError.message);
        return;
      }
      const uid = userData.user?.id ?? null;
      setUserId(uid);
      setCount(data?.length ?? 0);
      setLiked(!!uid && (data ?? []).some((row) => row.user_id === uid));
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [reviewId]);

  async function toggle() {
    if (busy) return;
    if (!userId) {
      setError("いいねするにはログインしてください");
      return;
    }
    setError(null);
    setBusy(true);
    const { error: mutationError } = liked
      ? await supabase.from("review_like").delete().eq("review_id", reviewId).eq("user_id", userId)
      : await supabase.from("review_like").insert({ review_id: reviewId, user_id: userId });
    setBusy(false);

    // 23505 = すでにいいね済み（二重押し）。状態だけ合わせる。
    if (mutationError && mutationError.code !== "23505") {
      setError(mutationError.message);
      return;
    }
    if (!mutationError) setCount((c) => Math.max(0, c + (liked ? -1 : 1)));
    setLiked(!liked);
  }

  return (
    <div>
      <button
        type="button"
        onClick={toggle}
        disabled={busy}
        aria-pressed={liked}
        className={`flex items-center gap-3 rounded-lg border px-4 py-2 transition-colors disabled:opacity-60 ${
          liked
            ? "border-[color:var(--primary)] bg-[color:var(--primary)]/10 text-[color:var(--primary)]"
            : "border-[color:var(--border)] bg-[color:var(--card)] text-[color:var(--muted-foreground)] hover:bg-[color:var(--background)]"
        }`}
      >
        <svg width="26" height="26" viewBox="0 0 24 24" fill={liked ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden>
          <path d="M12 20.5C5 16 3 12.6 3 9.5 3 7 5 5 7.5 5c1.8 0 3.3 1 4.5 2.700C13.200 6 14.700 5 16.500 5 19 5 21 7 21 9.500c0 3.100-2 6.500-9 11z" />
        </svg>
        <span className="leading-tight text-left">
          <span className="block font-bold">いいね</span>
          <span className="block text-sm">{count}</span>
        </span>
      </button>
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
    </div>
  );
}
