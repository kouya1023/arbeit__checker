"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type SubmitEvent } from "react";
import { supabase } from "@/lib/supabase";
import { THEME, outfit } from "../../theme";
import JobSeekerBanner from "./JobSeekerBanner";
import ProfileEditModal from "./ProfileEditModal";
import StoreList from "./StoreList";
import { useHomeData } from "../../hooks/useHomeData";
import { useJobSeekerProfile } from "../../hooks/useJobSeekerProfile";
import ReviewFormModal from "../ReviewFormModal";
import SearchFilters from "../SearchFilters";

export default function HomeContent() {
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);
  const [search, setSearch] = useState("");
  // 地図ページから戻ってきたとき、その絞り込みを引き継ぐ
  const [filterMunicipalityId, setFilterMunicipalityId] = useState(
    useSearchParams().get("municipality") ?? "",
  );
  const [filterIndustryId, setFilterIndustryId] = useState("");
  const [filterRecruiting, setFilterRecruiting] = useState("");
  const [showWriteForm, setShowWriteForm] = useState(false);

  const {
    stores,
    loading,
    error,
    municipalities,
    industries,
    industryLoadError,
    reloadStores,
  } = useHomeData();
  const {
    isGuest,
    jobHuntingCount,
    matchAreaNames,
    matchIndustryNames,
    hasJobSeekerMatch,
    openProfileForm,
    closeProfileForm,
    profileModalProps,
  } = useJobSeekerProfile({ municipalities, industries });

  const filtered = stores
    .filter((store) => {
      const matchesSearch = search === "" || store.name.includes(search);
      const matchesMunicipality =
        filterMunicipalityId === "" ||
        store.municipalityId === Number(filterMunicipalityId);
      const matchesIndustry =
        filterIndustryId === "" || store.industryId === Number(filterIndustryId);
      const matchesRecruiting =
        filterRecruiting === "" || store.recruitingStatus === filterRecruiting;
      return matchesSearch && matchesMunicipality && matchesIndustry && matchesRecruiting;
    })
    // 募集中の店舗を上位に表示（それ以外は元の並び順を維持）
    .sort((a, b) => {
      const aTop = a.recruitingStatus === "募集中" ? 0 : 1;
      const bTop = b.recruitingStatus === "募集中" ? 0 : 1;
      return aTop - bTop;
    });

  function handleSearchSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
  }

  async function handlePosted() {
    setShowWriteForm(false);
    await reloadStores();
  }

  async function handleLogout() {
    setLoggingOut(true);
    await supabase.auth.signOut();
    router.push("/login");
  }

  return (
    <div
      className={`min-h-screen flex-1 bg-[color:var(--background)] text-[color:var(--foreground)] ${outfit.className}`}
      style={THEME}
    >
      <div className="bg-[color:var(--secondary)]">
        {/* Header */}
        <header className="max-w-6xl mx-auto px-5 py-2 flex items-center justify-between">
          <Image
            src="/logo/Arbeit_checker_logo.png"
            alt="バイトチェッカー"
            width={48}
            height={48}
            priority
            className="shrink-0"
          />
          <div className="flex items-center gap-2">
            <Link
              href={filterMunicipalityId ? `/map?municipality=${filterMunicipalityId}` : "/map"}
              className="border border-white/30 text-white text-sm font-bold px-4 py-1.5 rounded-full hover:bg-white/10 transition-colors"
            >
              マップから店を探す
            </Link>
            <button
              onClick={() => setShowWriteForm(true)}
              className="bg-[color:var(--primary)] text-white text-sm font-bold px-4 py-1.5 rounded-full hover:opacity-90 transition-opacity"
            >
              口コミを書く
            </button>
            {!isGuest && (
              <button
                onClick={openProfileForm}
                className="border border-white/30 text-white text-sm font-bold px-4 py-1.5 rounded-full hover:bg-white/10 transition-colors"
              >
                プロフィール
              </button>
            )}
            <button
              onClick={handleLogout}
              disabled={loggingOut}
              className="border border-white/30 text-white text-sm font-bold px-4 py-1.5 rounded-full hover:bg-white/10 transition-colors disabled:opacity-60"
            >
              {loggingOut ? "ログアウト中..." : "ログアウト"}
            </button>
          </div>
        </header>

        {/* Search */}
        <SearchFilters
          search={search}
          onSearchChange={setSearch}
          onSearchSubmit={handleSearchSubmit}
          municipalities={municipalities}
          filterMunicipalityId={filterMunicipalityId}
          onMunicipalityChange={setFilterMunicipalityId}
          industries={industries}
          filterIndustryId={filterIndustryId}
          onIndustryChange={setFilterIndustryId}
          filterRecruiting={filterRecruiting}
          onRecruitingChange={setFilterRecruiting}
        />
      </div>

      <JobSeekerBanner
        jobHuntingCount={jobHuntingCount}
        hasJobSeekerMatch={hasJobSeekerMatch}
        matchAreaNames={matchAreaNames}
        matchIndustryNames={matchIndustryNames}
        onWriteClick={() => setShowWriteForm(true)}
      />

      <StoreList filtered={filtered} loading={loading} error={error} />

      {/* Write Form Modal */}
      {showWriteForm && (
        <ReviewFormModal
          stores={stores}
          municipalities={municipalities}
          industries={industries}
          industryLoadError={industryLoadError}
          onClose={() => setShowWriteForm(false)}
          onPosted={handlePosted}
        />
      )}

      <ProfileEditModal {...profileModalProps} onClose={closeProfileForm} />
    </div>
  );
}
