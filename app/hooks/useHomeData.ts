import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import type { Industry } from "../components/IndustrySelect";
import type { Municipality, Store } from "../types";

async function loadStoreRows(): Promise<Store[]> {
  const { data, error } = await supabase
    .from("store")
    .select(
      "id, name, munisipality_id, type_of_industry_id, average, review_count, recruiting_status",
    );

  if (error) throw error;

  return (data ?? []).map((row) => ({
    id: Number(row.id),
    name: row.name as string,
    reviewCount: Number(row.review_count) || 0,
    averageRating: Number(row.review_count) === 0 ? null : Number(row.average),
    municipalityId:
      row.munisipality_id !== null && row.munisipality_id !== undefined
        ? Number(row.munisipality_id)
        : null,
    industryId:
      row.type_of_industry_id !== null && row.type_of_industry_id !== undefined
        ? Number(row.type_of_industry_id)
        : null,
    recruitingStatus:
      row.recruiting_status === null || row.recruiting_status === undefined
        ? null
        : (row.recruiting_status as string).trim() || null,
  }));
}

export function useHomeData() {
  const [stores, setStores] = useState<Store[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [municipalities, setMunicipalities] = useState<Municipality[]>([]);
  const [industries, setIndustries] = useState<Industry[]>([]);
  const [industryLoadError, setIndustryLoadError] = useState<string | null>(null);

  useEffect(() => {
    void loadStoreRows()
      .then((rows) => {
        setStores(rows);
        setError(null);
      })
      .catch((error: Error) => setError(error.message))
      .finally(() => setLoading(false));

    async function loadMunicipalities() {
      const { data } = await supabase
        .from("municipality")
        .select("id, name")
        .order("id");

      setMunicipalities(
        (data ?? []).map((row) => ({
          id: Number(row.id),
          name: row.name as string,
        })),
      );
    }

    async function loadIndustries() {
      const { data, error } = await supabase
        .from("type_of_industry")
        .select("id, name, description")
        .order("id");

      if (error) {
        setIndustryLoadError(error.message);
        return;
      }

      setIndustries(
        (data ?? []).map((row) => ({
          id: Number(row.id),
          name: row.name as string,
          description: (row.description as string | null) ?? null,
        })),
      );
    }

    void loadMunicipalities();
    void loadIndustries();
  }, []);

  async function reloadStores() {
    setLoading(true);
    try {
      setStores(await loadStoreRows());
      setError(null);
    } catch (error) {
      setError(error instanceof Error ? error.message : "店舗一覧の取得に失敗しました");
    } finally {
      setLoading(false);
    }
  }

  return {
    stores,
    loading,
    error,
    municipalities,
    industries,
    industryLoadError,
    reloadStores,
  };
}
