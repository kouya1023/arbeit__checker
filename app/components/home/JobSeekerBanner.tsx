type Props = {
  jobHuntingCount: number | null;
  hasJobSeekerMatch: boolean;
  matchAreaNames: string[];
  matchIndustryNames: string[];
  onWriteClick: () => void;
};

export default function JobSeekerBanner({
  jobHuntingCount,
  hasJobSeekerMatch,
  matchAreaNames,
  matchIndustryNames,
  onWriteClick,
}: Props) {
  return (
    <>
{jobHuntingCount !== null && jobHuntingCount > 0 && (
        <div className="relative overflow-hidden bg-orange-500">
          {/* 効果線っぽい装飾 */}
          <div className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full bg-white/25 blur-2xl" />
          <div className="pointer-events-none absolute -left-6 bottom-0 h-20 w-20 rounded-full bg-white/15 blur-xl" />
          <div className="relative mx-auto flex max-w-6xl items-center gap-3 px-5 py-2.5">
            <p className="shrink-0 whitespace-nowrap font-black leading-none text-white">
              <span className="align-middle text-sm drop-shadow sm:text-base">現在、琉大生</span>
              <span className="mx-1 align-middle text-2xl text-yellow-200 [text-shadow:_0_3px_0_rgb(159_18_57)] sm:text-3xl">
                {jobHuntingCount}
              </span>
              <span className="align-middle text-base drop-shadow sm:text-lg">人</span>
              <span className="ml-1 align-middle text-sm drop-shadow sm:text-base">
                がアルバイトを探しています！
              </span>
            </p>
            <p className="min-w-0 flex-1 text-sm font-bold text-white drop-shadow sm:text-base wide-full">
              {hasJobSeekerMatch ? (
                <>
                  {matchAreaNames.length > 0 && (
                    <>
                      <span className="text-white">
                        あなたの経験にある
                      </span>
                    
                      <span className="text-yellow-200">  
                        {matchAreaNames.slice(0, 3).join("・")}エリア
                      </span>
                    </>
                  )}
                  {matchAreaNames.length > 0 && matchIndustryNames.length > 0 && "、"}
                  {matchIndustryNames.length > 0 && (
                    <span className="text-yellow-200">
                      {matchIndustryNames.slice(0, 3).join("・")}職種
                    </span>
                  )}
                  で、アルバイトを探している学生がいます！
                  <br />
                </>
              ):(
                <span className="text-white">
                  あなたのアルバイト経験を書いて、バイト探しの手助けをしてみませんか？
                </span>
              )}
              
            </p>
            <button
              onClick={() => onWriteClick()}
              className="shrink-0 rounded-full bg-white px-5 py-2 text-sm font-black text-rose-600 shadow-[0_4px_0_0_rgba(0,0,0,0.2)] transition-transform hover:-translate-y-0.5 active:translate-y-0"
            >
              口コミを書く
            </button>
            </div>
          </div>
      )}
    </>
  );
}
