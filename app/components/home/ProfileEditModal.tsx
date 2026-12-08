"use client";

import IndustrySelect, { type Industry } from "../IndustrySelect";
import type { Municipality } from "../../types";

type Experience = { municipalityId: string; industryId: string };

type Props = {
  isOpen: boolean;
  municipalities: Municipality[];
  industries: Industry[];
  profileDraft: boolean;
  setProfileDraft: (value: boolean) => void;
  profileDraftMunicipalityId: string;
  setProfileDraftMunicipalityId: (value: string) => void;
  profileDraftIndustryId: string;
  setProfileDraftIndustryId: (value: string) => void;
  experienceDrafts: Experience[];
  addExperienceDraft: () => void;
  updateExperienceDraft: (index: number, patch: Partial<Experience>) => void;
  removeExperienceDraft: (index: number) => void;
  profileError: string | null;
  savingProfile: boolean;
  handleSaveProfile: () => void | Promise<void>;
  onClose: () => void;
};

function RequirementBadge({ required }: { required: boolean }) {
  return (
    <span
      className={
        required
          ? "ml-1 inline-flex rounded-md bg-red-50 px-1.5 py-0.5 text-[11px] font-bold text-red-700"
          : "ml-1 inline-flex rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-bold text-slate-600"
      }
    >
      {required ? "必須" : "任意"}
    </span>
  );
}

export default function ProfileEditModal({
  isOpen,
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
  onClose,
}: Props) {
  if (!isOpen) return null;

  return (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/40 backdrop-blur-sm"
          onClick={onClose}
        >
          <div
            className="bg-[color:var(--card)] rounded-3xl w-full max-w-sm max-h-[calc(100dvh-2rem)] overflow-y-auto shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-6">
              <div className="flex items-center justify-between mb-5">
                <h3 className="font-black text-xl">プロフィール</h3>
                <button
                  type="button"
                  onClick={onClose}
                  className="w-8 h-8 rounded-full bg-[color:var(--background)] flex items-center justify-center text-sm font-bold hover:bg-[color:var(--border)] transition-colors"
                >
                  ✕
                </button>
              </div>

              <label className="flex items-start gap-3 cursor-pointer rounded-2xl border border-[color:var(--border)] p-4">
                <input
                  type="checkbox"
                  checked={profileDraft}
                  onChange={(e) => setProfileDraft(e.target.checked)}
                  className="mt-0.5 h-5 w-5 accent-[color:var(--primary)]"
                />
                <span>
                  <span className="block text-sm font-bold">アルバイトを探している</span>
                  <span className="mt-1 block text-xs text-[color:var(--muted-foreground)]">
                    オンにすると「◯人が探しています」の人数に加算されます。見つかったらオフにしてください。
                  </span>
                </span>
              </label>

              <div className="mt-4">
                <label
                  htmlFor="preferred-municipality"
                  className="mb-2 block text-xs font-bold text-[color:var(--muted-foreground)]"
                >
                  希望勤務地 <RequirementBadge required={false} />
                </label>
                <select
                  id="preferred-municipality"
                  value={profileDraftMunicipalityId}
                  onChange={(e) => setProfileDraftMunicipalityId(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-[color:var(--border)] text-sm font-medium outline-none focus:border-[color:var(--primary)] transition-colors bg-[color:var(--background)]"
                >
                  <option value="">指定しない</option>
                  {municipalities.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="mt-4">
                <label
                  htmlFor="preferred-industry"
                  className="mb-2 block text-xs font-bold text-[color:var(--muted-foreground)]"
                >
                  希望業種 <RequirementBadge required={false} />
                </label>
                <IndustrySelect
                  id="preferred-industry"
                  value={profileDraftIndustryId}
                  onChange={setProfileDraftIndustryId}
                  industries={industries}
                  allLabel="指定しない"
                  ariaLabel="希望業種"
                  triggerClassName="px-4 py-3 rounded-xl border border-[color:var(--border)] text-sm font-medium outline-none focus:border-[color:var(--primary)] transition-colors bg-[color:var(--background)]"
                />
              </div>

              <div className="mt-5">
                <div className="mb-1 flex items-center justify-between">
                  <span className="text-xs font-bold text-[color:var(--muted-foreground)]">
                    アルバイト経験（複数可）
                  </span>
                  <button
                    type="button"
                    onClick={addExperienceDraft}
                    className="rounded-full bg-[color:var(--background)] px-3 py-1 text-xs font-bold text-[color:var(--primary)] hover:bg-[color:var(--border)] transition-colors"
                  >
                    ＋ 追加
                  </button>
                </div>
                <p className="mb-2 text-xs text-[color:var(--muted-foreground)]">
                  経験したエリア・職種を登録すると、条件が合う求職中の学生がいるときにお知らせします。
                </p>
                {experienceDrafts.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-[color:var(--border)] px-4 py-3 text-center text-xs text-[color:var(--muted-foreground)]">
                    まだ登録がありません。「＋追加」から経験を登録できます。
                  </p>
                ) : (
                  <div className="space-y-2">
                    {experienceDrafts.map((exp, index) => (
                      <div key={index} className="rounded-xl border border-[color:var(--border)] p-3">
                        <div className="mb-2 flex items-center justify-between">
                          <span className="text-xs font-bold text-[color:var(--muted-foreground)]">
                            経験 {index + 1}
                          </span>
                          <button
                            type="button"
                            onClick={() => removeExperienceDraft(index)}
                            className="text-xs font-bold text-red-600 hover:underline"
                          >
                            削除
                          </button>
                        </div>
                        <div className="space-y-2">
                          <select
                            value={exp.municipalityId}
                            onChange={(e) =>
                              updateExperienceDraft(index, { municipalityId: e.target.value })
                            }
                            aria-label={`経験${index + 1}のエリア`}
                            className="w-full px-3 py-2 rounded-lg border border-[color:var(--border)] text-sm font-medium outline-none focus:border-[color:var(--primary)] transition-colors bg-[color:var(--background)]"
                          >
                            <option value="">エリアを選択</option>
                            {municipalities.map((m) => (
                              <option key={m.id} value={m.id}>
                                {m.name}
                              </option>
                            ))}
                          </select>
                          <IndustrySelect
                            value={exp.industryId}
                            onChange={(value) => updateExperienceDraft(index, { industryId: value })}
                            industries={industries}
                            placeholder="職種を選択"
                            ariaLabel={`経験${index + 1}の職種`}
                            triggerClassName="px-3 py-2 rounded-lg border border-[color:var(--border)] text-sm font-medium outline-none focus:border-[color:var(--primary)] transition-colors bg-[color:var(--background)]"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {profileError && <p className="mt-3 text-sm text-red-600">{profileError}</p>}

              <button
                type="button"
                onClick={handleSaveProfile}
                disabled={savingProfile}
                className="mt-5 w-full bg-[color:var(--primary)] text-white font-black py-3.5 rounded-xl hover:opacity-90 transition-opacity disabled:opacity-60"
              >
                {savingProfile ? "保存中..." : "保存する"}
              </button>
            </div>
          </div>
        </div>
  );
}
