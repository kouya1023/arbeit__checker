type FilterKey = "municipality" | "industry";

export function readFilterIds(params: Pick<URLSearchParams, "getAll">, key: FilterKey) {
  return [...new Set(params.getAll(key).filter((id) => /^\d+$/.test(id)).map((id) => String(Number(id))))];
}

export function matchesStoreFilters(
  store: { municipalityId: number | null; industryId: number | null },
  municipalityIds: string[],
  industryIds: string[],
) {
  return (
    (municipalityIds.length === 0 || municipalityIds.includes(String(store.municipalityId))) &&
    (industryIds.length === 0 || industryIds.includes(String(store.industryId)))
  );
}
