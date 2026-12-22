import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { AddressLookupError, lookupStoreAddress } from "@/lib/address/lookup";
import type { AddressLookupResponse, AddressLookupStatus } from "@/lib/address/types";

export const maxDuration = 30;

const MAX_BODY_BYTES = 1_000;

function respond(status: AddressLookupStatus, httpStatus = 200) {
  const body: AddressLookupResponse = { status };
  return Response.json(body, { status: httpStatus });
}

export async function POST(request: Request) {
  // 無料枠の乱用を防ぐため、ログイン済みのユーザーだけが呼べるようにする
  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { cookies: { getAll: () => cookieStore.getAll(), setAll: () => {} } },
  );
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return Response.json({ error: "unauthorized" }, { status: 401 });

  if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY_BYTES) {
    return Response.json({ error: "bad_request" }, { status: 413 });
  }

  let storeId: unknown;
  try {
    storeId = ((await request.json()) as { storeId?: unknown }).storeId;
  } catch {
    return Response.json({ error: "bad_request" }, { status: 400 });
  }
  if (typeof storeId !== "number" || !Number.isSafeInteger(storeId) || storeId <= 0) {
    return Response.json({ error: "bad_request" }, { status: 400 });
  }

  // 店舗名・市町村はクライアントから受け取らず、DB から読み直す（好きな名前で検索させないため）
  const { data: store } = await supabase
    .from("store")
    .select("id, name, munisipality_id, adress")
    .eq("id", storeId)
    .maybeSingle();
  if (!store) return respond("not_found");

  const currentAddress = typeof store.adress === "string" ? store.adress : null;
  // 登録済みの住所（管理者が直したものを含む）は上書きしない
  if (currentAddress !== null && currentAddress.trim() !== "") return respond("skipped");

  let municipalityName: string | null = null;
  if (store.munisipality_id !== null && store.munisipality_id !== undefined) {
    const { data: municipality } = await supabase
      .from("municipality")
      .select("name")
      .eq("id", store.munisipality_id)
      .maybeSingle();
    municipalityName = typeof municipality?.name === "string" ? municipality.name : null;
  }

  let address: string | null;
  try {
    address = await lookupStoreAddress({ storeName: String(store.name), municipalityName });
  } catch (error) {
    // 店舗名や住所そのものはログに残さない
    if (error instanceof AddressLookupError) {
      console.error(`[store-address] ${error.code}: ${error.message}`);
    } else {
      console.error("[store-address] unexpected error:", error instanceof Error ? error.name : "unknown");
    }
    return respond("failed", 502);
  }
  if (address === null) return respond("not_found");

  // 検索中に他の人が住所を入れていた場合に上書きしないよう、「まだ空」の行だけを更新する
  const update = supabase.from("store").update({ adress: address }).eq("id", store.id);
  const { data: updated, error } = await (currentAddress === null
    ? update.is("adress", null)
    : update.eq("adress", "")
  ).select("id");

  if (error) {
    console.error(`[store-address] update failed: ${error.code ?? "unknown"}`);
    return respond("not_updated", 500);
  }
  // 権限（RLS）で弾かれた場合も、エラーにならず 0 行の更新になる
  return respond(updated && updated.length > 0 ? "updated" : "not_updated");
}
