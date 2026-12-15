"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { THEME, outfit } from "../theme";

type AdminStore = {
  id: number;
  name: string;
  municipalityName: string | null;
  // 未登録は空文字
  address: string;
};

type Access = "checking" | "allowed" | "denied";

const PAGE_SIZE = 1000;
const MAX_ADDRESS_CHARS = 200;

// Supabase は1回の取得が最大1000行なので、ページを分けて全店舗を取得する
async function loadStores(): Promise<AdminStore[]> {
  const { data: municipalityRows, error: municipalityError } = await supabase
    .from("municipality")
    .select("id, name");
  if (municipalityError) throw municipalityError;
  const municipalityNames = new Map(
    (municipalityRows ?? []).map((row) => [Number(row.id), row.name as string]),
  );

  const stores: AdminStore[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await supabase
      .from("store")
      .select("id, name, munisipality_id, adress")
      .order("id")
      .range(from, from + PAGE_SIZE - 1);
    if (error) throw error;

    for (const row of data ?? []) {
      stores.push({
        id: Number(row.id),
        name: row.name as string,
        municipalityName:
          row.munisipality_id == null
            ? null
            : (municipalityNames.get(Number(row.munisipality_id)) ?? null),
        address: typeof row.adress === "string" ? row.adress : "",
      });
    }
    if ((data ?? []).length < PAGE_SIZE) break;
  }
  return stores;
}

export default function AdminPage() {
  const [access, setAccess] = useState<Access>("checking");
  const [stores, setStores] = useState<AdminStore[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [onlyMissing, setOnlyMissing] = useState(false);

  const [editingId, setEditingId] = useState<number | null>(null);
  const [draft, setDraft] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // 管理者かどうかは DB の is_admin() で判定する（画面の表示制御だけに頼らない）
  useEffect(() => {
    let cancelled = false;
    supabase.rpc("is_admin").then(({ data }) => {
      if (!cancelled) setAccess(data === true ? "allowed" : "denied");
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (access !== "allowed") return;
    let cancelled = false;
    loadStores()
      .then((rows) => {
        if (!cancelled) setStores(rows);
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof Error ? e.message : "店舗の取得に失敗しました");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [access]);

  const keyword = search.trim();
  const visible = stores.filter(
    (s) => (keyword === "" || s.name.includes(keyword)) && (!onlyMissing || s.address === ""),
  );
  const missingCount = stores.filter((s) => s.address === "").length;

  function startEdit(store: AdminStore) {
    setEditingId(store.id);
    setDraft(store.address);
    setSaveError(null);
  }

  function cancelEdit() {
    setEditingId(null);
    setSaveError(null);
  }

  async function saveEdit(store: AdminStore) {
    const next = draft.trim();
    setSaving(true);
    setSaveError(null);

    // 0 行の更新（権限で弾かれた場合など）もエラーにならないため、更新できた行を受け取って確認する
    const { data, error: updateError } = await supabase
      .from("store")
      .update({ adress: next === "" ? null : next })
      .eq("id", store.id)
      .select("id");
    setSaving(false);

    if (updateError) {
      setSaveError(updateError.message);
      return;
    }
    if (!data || data.length === 0) {
      setSaveError("更新できませんでした。管理者の権限があるか確認してください。");
      return;
    }

    setStores((prev) => prev.map((s) => (s.id === store.id ? { ...s, address: next } : s)));
    setEditingId(null);
  }

  return (
    <div
      className={`flex min-h-screen flex-1 flex-col bg-[color:var(--background)] text-[color:var(--foreground)] ${outfit.className}`}
      style={THEME}
    >
      <header className="bg-[color:var(--secondary)]">
        <div className="mx-auto max-w-6xl px-5 py-4">
          <Link href="/" className="text-sm font-bold text-white/70 hover:text-white">
            ← 店舗一覧に戻る
          </Link>
          <h1 className="mt-2 text-2xl font-black text-white">管理画面</h1>
        </div>
      </header>

      <section className="mx-auto w-full max-w-6xl flex-1 px-5 py-8">
        {access === "checking" ? (
          <p className="py-16 text-center font-semibold text-[color:var(--muted-foreground)]">
            確認中...
          </p>
        ) : access === "denied" ? (
          <div className="py-16 text-center text-[color:var(--muted-foreground)]">
            <p className="mb-3 text-4xl">🔒</p>
            <p className="font-semibold">この画面を表示する権限がありません</p>
            <Link href="/" className="mt-4 inline-block text-sm font-bold text-[color:var(--primary)] hover:underline">
              店舗一覧に戻る
            </Link>
          </div>
        ) : (
          <>
            <h2 className="text-lg font-black">店舗の住所</h2>
            <p className="mt-1 mb-5 text-sm text-[color:var(--muted-foreground)]">
              口コミの投稿時に AI が自動で入れた住所は、間違っていることがあります。内容を確認し、必要なら修正してください。
            </p>

            <div className="mb-4 flex flex-wrap items-center gap-3">
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="店舗名で絞り込み"
                placeholder="店舗名で絞り込み..."
                className="h-10 w-full max-w-xs rounded-xl border border-[color:var(--border)] bg-white px-4 text-sm font-medium outline-none focus:border-[color:var(--primary)]"
              />
              <label className="flex cursor-pointer items-center gap-2 text-sm font-bold">
                <input
                  type="checkbox"
                  checked={onlyMissing}
                  onChange={(e) => setOnlyMissing(e.target.checked)}
                  className="h-4 w-4 accent-[color:var(--primary)]"
                />
                住所が未登録の店舗のみ
              </label>
              <p className="text-sm text-[color:var(--muted-foreground)]">
                {loading
                  ? "読み込み中..."
                  : `${visible.length}件を表示（全${stores.length}件・住所未登録 ${missingCount}件）`}
              </p>
            </div>

            {error ? (
              <div className="py-16 text-center text-[color:var(--muted-foreground)]">
                <p className="mb-3 text-4xl">⚠️</p>
                <p className="font-semibold">データの取得に失敗しました</p>
                <p className="mt-1 text-sm">{error}</p>
              </div>
            ) : loading ? null : visible.length === 0 ? (
              <p className="py-16 text-center font-semibold text-[color:var(--muted-foreground)]">
                該当する店舗がありません
              </p>
            ) : (
              <ul className="divide-y divide-[color:var(--border)] overflow-hidden rounded-2xl border border-[color:var(--border)] bg-[color:var(--card)]">
                {visible.map((store) => {
                  const isEditing = editingId === store.id;
                  return (
                    <li key={store.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start">
                      <div className="sm:w-64 sm:shrink-0">
                        <Link
                          href={`/store/${store.id}`}
                          className="font-bold hover:text-[color:var(--primary)] hover:underline"
                        >
                          {store.name}
                        </Link>
                        <p className="mt-0.5 text-xs text-[color:var(--muted-foreground)]">
                          {store.municipalityName ?? "市町村なし"}
                        </p>
                      </div>

                      <div className="min-w-0 flex-1">
                        {isEditing ? (
                          <div className="space-y-2">
                            <input
                              type="text"
                              value={draft}
                              onChange={(e) => setDraft(e.target.value)}
                              maxLength={MAX_ADDRESS_CHARS}
                              aria-label={`${store.name}の住所`}
                              placeholder="例: 沖縄県那覇市おもろまち4丁目4-9"
                              autoFocus
                              className="w-full rounded-xl border border-[color:var(--border)] bg-[color:var(--background)] px-4 py-2.5 text-sm font-medium outline-none focus:border-[color:var(--primary)]"
                            />
                            {saveError && <p className="text-xs font-medium text-red-600">{saveError}</p>}
                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={() => saveEdit(store)}
                                disabled={saving}
                                className="rounded-full bg-[color:var(--primary)] px-4 py-1.5 text-xs font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-60"
                              >
                                {saving ? "保存中..." : "保存"}
                              </button>
                              <button
                                type="button"
                                onClick={cancelEdit}
                                disabled={saving}
                                className="rounded-full border border-[color:var(--border)] px-4 py-1.5 text-xs font-bold transition-colors hover:bg-[color:var(--background)] disabled:opacity-60"
                              >
                                キャンセル
                              </button>
                            </div>
                          </div>
                        ) : store.address === "" ? (
                          <span className="inline-flex rounded-md bg-amber-50 px-2 py-0.5 text-xs font-bold text-amber-700">
                            未登録
                          </span>
                        ) : (
                          <p className="break-words text-sm font-medium">{store.address}</p>
                        )}
                      </div>

                      {!isEditing && (
                        <button
                          type="button"
                          onClick={() => startEdit(store)}
                          aria-label={`${store.name}の住所を編集`}
                          className="shrink-0 self-start rounded-full border border-[color:var(--border)] px-4 py-1.5 text-xs font-bold transition-colors hover:bg-[color:var(--background)]"
                        >
                          編集
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </>
        )}
      </section>
    </div>
  );
}
