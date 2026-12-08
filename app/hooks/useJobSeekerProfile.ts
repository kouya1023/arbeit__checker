import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import type { Industry } from "../components/IndustrySelect";
import type { Municipality } from "../types";

type Experience = { municipalityId: string; industryId: string };
type Props = { municipalities: Municipality[]; industries: Industry[] };

export function useJobSeekerProfile({ municipalities, industries }: Props) {
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [isGuest, setIsGuest] = useState(true);
  const [jobHunting, setJobHunting] = useState(false);
  const [preferredMunicipalityId, setPreferredMunicipalityId] = useState("");
  const [preferredIndustryId, setPreferredIndustryId] = useState("");
  const [jobHuntingCount, setJobHuntingCount] = useState<number | null>(null);
  const [showProfileForm, setShowProfileForm] = useState(false);
  const [profileDraft, setProfileDraft] = useState(false);
  const [profileDraftMunicipalityId, setProfileDraftMunicipalityId] = useState("");
  const [profileDraftIndustryId, setProfileDraftIndustryId] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [experiences, setExperiences] = useState<Experience[]>([]);
  const [experienceDrafts, setExperienceDrafts] = useState<Experience[]>([]);
  const [matchAreaIds, setMatchAreaIds] = useState<number[]>([]);
  const [matchIndustryIds, setMatchIndustryIds] = useState<number[]>([]);

  const refreshJobHuntingStats = useCallback(async () => {
    const { data, error } = await supabase.rpc("count_job_hunting");
    if (!error && typeof data === "number") setJobHuntingCount(data);
  }, []);

  const loadMatchingSeekers = useCallback(async () => {
    const { data, error } = await supabase.rpc("matching_job_seekers");
    if (error || !Array.isArray(data)) {
      setMatchAreaIds([]);
      setMatchIndustryIds([]);
      return;
    }

    const areas = new Set<number>();
    const matchedIndustries = new Set<number>();
    for (const row of data) {
      if (row.area_match && row.municipality_id != null) {
        areas.add(Number(row.municipality_id));
      }
      if (row.industry_match && row.industry_id != null) {
        matchedIndustries.add(Number(row.industry_id));
      }
    }
    setMatchAreaIds([...areas]);
    setMatchIndustryIds([...matchedIndustries]);
  }, []);

  useEffect(() => {
    async function loadUserProfile() {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      const guest = user.is_anonymous === true;
      setCurrentUserId(user.id);
      setIsGuest(guest);
      if (guest) return;

      const { data } = await supabase
        .from("profile")
        .select("is_job_hunting, preferred_municipality_id, preferred_industry_id, experiences")
        .eq("id", user.id)
        .maybeSingle();
      setJobHunting(Boolean(data?.is_job_hunting));
      setPreferredMunicipalityId(
        data?.preferred_municipality_id != null
          ? String(data.preferred_municipality_id)
          : "",
      );
      setPreferredIndustryId(
        data?.preferred_industry_id != null ? String(data.preferred_industry_id) : "",
      );

      const rawExperiences = Array.isArray(data?.experiences)
        ? (data.experiences as {
            municipality_id: number | null;
            industry_id: number | null;
          }[])
        : [];
      setExperiences(
        rawExperiences.map((row) => ({
          municipalityId: row.municipality_id != null ? String(row.municipality_id) : "",
          industryId: row.industry_id != null ? String(row.industry_id) : "",
        })),
      );

      await loadMatchingSeekers();
    }

    void refreshJobHuntingStats();
    void loadUserProfile();
  }, [loadMatchingSeekers, refreshJobHuntingStats]);

  const matchAreaNames = matchAreaIds
    .map((id) => municipalities.find((municipality) => municipality.id === id)?.name)
    .filter((name): name is string => Boolean(name));
  const matchIndustryNames = matchIndustryIds
    .map((id) => industries.find((industry) => industry.id === id)?.name)
    .filter((name): name is string => Boolean(name));
  const hasJobSeekerMatch =
    !isGuest && (matchAreaNames.length > 0 || matchIndustryNames.length > 0);

  function openProfileForm() {
    setProfileDraft(jobHunting);
    setProfileDraftMunicipalityId(preferredMunicipalityId);
    setProfileDraftIndustryId(preferredIndustryId);
    setExperienceDrafts(experiences.map((experience) => ({ ...experience })));
    setProfileError(null);
    setShowProfileForm(true);
  }

  async function handleSaveProfile() {
    if (!currentUserId || isGuest) return;
    setSavingProfile(true);
    setProfileError(null);

    const validExperiences = experienceDrafts.filter(
      (experience) => experience.municipalityId || experience.industryId,
    );
    const { error } = await supabase.from("profile").upsert({
      id: currentUserId,
      is_job_hunting: profileDraft,
      preferred_municipality_id: profileDraftMunicipalityId
        ? Number(profileDraftMunicipalityId)
        : null,
      preferred_industry_id: profileDraftIndustryId
        ? Number(profileDraftIndustryId)
        : null,
      experiences: validExperiences.map((experience) => ({
        municipality_id: experience.municipalityId
          ? Number(experience.municipalityId)
          : null,
        industry_id: experience.industryId ? Number(experience.industryId) : null,
      })),
      job_hunting_updated_at: new Date().toISOString(),
    });

    setSavingProfile(false);
    if (error) {
      setProfileError(error.message);
      return;
    }

    setJobHunting(profileDraft);
    setPreferredMunicipalityId(profileDraftMunicipalityId);
    setPreferredIndustryId(profileDraftIndustryId);
    setExperiences(validExperiences);
    setShowProfileForm(false);
    await refreshJobHuntingStats();
    await loadMatchingSeekers();
  }

  function addExperienceDraft() {
    setExperienceDrafts((previous) => [
      ...previous,
      { municipalityId: "", industryId: "" },
    ]);
  }

  function updateExperienceDraft(index: number, patch: Partial<Experience>) {
    setExperienceDrafts((previous) =>
      previous.map((experience, currentIndex) =>
        currentIndex === index ? { ...experience, ...patch } : experience,
      ),
    );
  }

  function removeExperienceDraft(index: number) {
    setExperienceDrafts((previous) => previous.filter((_, currentIndex) => currentIndex !== index));
  }

  return {
    isGuest,
    jobHuntingCount,
    matchAreaNames,
    matchIndustryNames,
    hasJobSeekerMatch,
    openProfileForm,
    closeProfileForm: () => setShowProfileForm(false),
    profileModalProps: {
      isOpen: showProfileForm && !isGuest,
      municipalities,
      industries,
      profileDraft,
      setProfileDraft,
      profileDraftMunicipalityId,
      setProfileDraftMunicipalityId,
      profileDraftIndustryId,
      setProfileDraftIndustryId,
      experienceDrafts,
      addExperienceDraft,
      updateExperienceDraft,
      removeExperienceDraft,
      profileError,
      savingProfile,
      handleSaveProfile,
    },
  };
}
