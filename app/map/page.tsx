"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import { geocodeAddresses } from "@/lib/geocode";
import { matchesStoreFilters, readFilterIds } from "@/lib/storeFilters";
import IndustrySelect, { type Industry } from "../components/IndustrySelect";
import MunicipalitySelect, { type Municipality } from "../components/MunicipalitySelect";
import { THEME, outfit } from "../theme";
import type { MapStore } from "./StoreMap";

// Leaflet は window を参照するため SSR しない
const StoreMap = dynamic(() => import("./StoreMap"), {
  ssr: false,
  loading: () => (
    <p className="p-6 text-center text-[color:var(--muted-foreground)]">地図を読み込み中...</p>
  ),
});

type SearchMapStore = MapStore & { industryId: number | null };
type StoreCategory = Pick<SearchMapStore, "municipalityId" | "industryId">;

const CONTROL_CLASS =
  "min-h-10 rounded-xl bg-white px-3 py-2 text-sm font-bold text-[color:var(--foreground)]";

async function loadMapStores() {
  // 住所は店舗（store.adress）から取得する
  const { data: storeRows, error } = await supabase
    .from("store")
    .select("id, name, munisipality_id, type_of_industry_id, adress")
    .not("adress", "is", null);
  if (error) throw error;

  const withAddress = (storeRows ?? [])
    .map((row) => ({
      id: Number(row.id),
      name: row.name as string,
      municipalityId: row.munisipality_id == null ? null : Number(row.munisipality_id),
      industryId: row.type_of_industry_id == null ? null : Number(row.type_of_industry_id),
      address: ((row.adress as string | null) ?? "").trim(),
    }))
    .filter((s) => s.address);

  const points = await geocodeAddresses(withAddress.map((s) => s.address));

  const stores: SearchMapStore[] = [];
  const failed: StoreCategory[] = [];
  for (const s of withAddress) {
    const point = points.get(s.address);
    if (point) {
      stores.push({ ...s, ...point });
    } else {
      failed.push(s);
    }
  }
  return { stores, failed };
}

function MapContent() {
  const params = useSearchParams();
  const [municipalityIds, setMunicipalityIds] = useState(() => readFilterIds(params, "municipality"));
  const [industryIds, setIndustryIds] = useState(() => readFilterIds(params, "industry"));
  const [municipalities, setMunicipalities] = useState<Municipality[]>([]);
  const [industries, setIndustries] = useState<Industry[]>([]);
  const [filterError, setFilterError] = useState(false);
  const [allStores, setAllStores] = useState<SearchMapStore[]>([]);
  const [failedStores, setFailedStores] = useState<StoreCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadMapStores()
      .then((result) => {
        setAllStores(result.stores);
        setFailedStores(result.failed);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "店舗情報の取得に失敗しました"))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    async function loadFilters() {
      const [municipalityResult, industryResult] = await Promise.all([
        supabase.from("municipality").select("id, name").order("id"),
        supabase.from("type_of_industry").select("id, name, description").order("id"),
      ]);
      setFilterError(Boolean(municipalityResult.error || industryResult.error));
      setMunicipalities((municipalityResult.data ?? []).map((row) => ({
        id: Number(row.id),
        name: row.name as string,
      })));
      setIndustries((industryResult.data ?? []).map((row) => ({
        id: Number(row.id),
        name: row.name as string,
        description: (row.description as string | null) ?? null,
      })));
    }

    void loadFilters();
  }, []);

  const stores = useMemo(
    () => allStores.filter((store) => matchesStoreFilters(store, municipalityIds, industryIds)),
    [allStores, municipalityIds, industryIds],
  );
  const failed = failedStores.filter((store) =>
    matchesStoreFilters(store, municipalityIds, industryIds),
  ).length;

  return (
    <div
      className={`flex h-dvh flex-col bg-[color:var(--background)] ${outfit.className}`}
      style={THEME}
    >
      <header className="relative z-10 flex flex-wrap items-center justify-between gap-3 bg-[color:var(--secondary)] px-5 py-3 text-white">
        <Link
          href={{ pathname: "/", query: { municipality: municipalityIds, industry: industryIds } }}
          className="text-sm font-bold hover:underline"
        >
          ← 店舗一覧に戻る
        </Link>
        <div className="grid w-full grid-cols-2 gap-2 sm:w-96">
          <MunicipalitySelect
            multiple
            value={municipalityIds}
            onChange={setMunicipalityIds}
            municipalities={municipalities}
            allLabel="すべての市町村"
            ariaLabel="市町村で絞り込み"
            triggerClassName={CONTROL_CLASS}
          />
          <IndustrySelect
            multiple
            value={industryIds}
            onChange={setIndustryIds}
            industries={industries}
            allLabel="すべての業種"
            ariaLabel="業種で絞り込み"
            triggerClassName={CONTROL_CLASS}
          />
        </div>
        {filterError && <p role="status" className="w-full text-sm">絞り込み候補の一部を取得できませんでした。</p>}
        <p role="status" className="text-sm font-bold">
          {loading
            ? "住所を検索中..."
            : stores.length > 0
              ? `${stores.length}件の店舗を表示`
              : "条件に合う店舗のピンはありません"}
          {failed > 0 && `（位置不明 ${failed}件）`}
        </p>
      </header>
      {error ? (
        <p className="p-6 text-center text-red-700">{error}</p>
      ) : (
        <main className="isolate min-h-0 flex-1">
          <StoreMap stores={stores} focus={null} />
        </main>
      )}
    </div>
  );
}

export default function MapPage() {
  return (
    <Suspense>
      <MapContent />
    </Suspense>
  );
}
