import React, { useEffect, useRef } from 'react';
import { Compass, Dices, Terminal, User } from 'lucide-react';
import type { CheckOutcomeTier, StoryFeedEntry } from '../game/types';

interface NarrativeFeedProps {
  entries: StoryFeedEntry[];
  isLoading: boolean;
  errorMessage: string | null;
  onRetryLast?: () => void;
}

function getTierColorClass(tier: CheckOutcomeTier): string {
  switch (tier) {
    case 'Đại thành công':
      return 'text-[#7fd1ae] border-[#7fd1ae]/40 bg-[#122621]';
    case 'Thành công':
      return 'text-[#a5d6a7] border-[#a5d6a7]/35 bg-[#14251e]';
    case 'Thành công kèm chi phí':
      return 'text-[#e8ba6b] border-[#e8ba6b]/40 bg-[#272014]';
    case 'Bế tắc':
      return 'text-[#c2d1d6] border-[#6b828c]/40 bg-[#182228]';
    case 'Thất bại':
      return 'text-[#e6927c] border-[#e6927c]/40 bg-[#2a1917]';
    case 'Thảm bại nguy hiểm':
      return 'text-[#f07676] border-[#f07676]/50 bg-[#301417]';
  }
}

export const NarrativeFeed: React.FC<NarrativeFeedProps> = ({
  entries,
  isLoading,
  errorMessage,
  onRetryLast,
}) => {
  const endRef = useRef<HTMLDivElement | null>(null);
  const lastEntryId = entries[entries.length - 1]?.id ?? '';

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [lastEntryId, isLoading, errorMessage]);

  return (
    <div className="flex-1 overflow-y-auto px-4 py-5 sm:px-7 sm:py-6">
      <div className="mx-auto max-w-[70ch] space-y-5">
        {entries.map((entry) => {
          if (entry.kind === 'player') {
            return (
              <div
                key={entry.id}
                className="animate-fade-slide ml-auto max-w-[92%] rounded-md border border-[#3a4f5c]/70 bg-[#17232b] px-4 py-3 text-[15px] leading-relaxed text-[#f5efe4]"
              >
                <div className="mb-1 flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-[#dfa045]">
                  <User className="h-3 w-3" />
                  <span>Hành động của tôi</span>
                </div>
                <p className="whitespace-pre-wrap">{entry.content}</p>
              </div>
            );
          }

          if (entry.kind === 'command') {
            return (
              <div
                key={entry.id}
                className="animate-fade-slide rounded-md border border-[#2c3f4a] bg-[#0e171c] px-4 py-3 font-mono text-xs leading-6 text-[#c6d8de]"
              >
                <div className="mb-1.5 flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-[#88afa3]">
                  <Terminal className="h-3.5 w-3.5" />
                  <span>Phản hồi hệ thống</span>
                </div>
                <pre className="whitespace-pre-wrap font-mono">{entry.content}</pre>
              </div>
            );
          }

          if (entry.kind === 'travel') {
            return (
              <div
                key={entry.id}
                className="animate-fade-slide rounded-md border border-[#2d434d] bg-[#101a20] px-4 py-3.5 text-sm leading-relaxed text-[#d7e2e6]"
              >
                <div className="mb-1.5 flex items-center justify-between gap-2 text-xs text-[#8cb3a8]">
                  <span className="flex items-center gap-1.5 font-medium">
                    <Compass className="h-3.5 w-3.5 text-[#dfa045]" />
                    Di chuyển tới {entry.locationName}
                  </span>
                  <span className="font-mono text-[11px] tabular-nums text-[#8ea4ac]">
                    {entry.timestampLabel}
                  </span>
                </div>
                <p className="whitespace-pre-wrap">{entry.content}</p>
                {entry.deltas && entry.deltas.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap gap-x-3 gap-y-1 text-xs font-mono text-[#dfa045]">
                    {entry.deltas.map((d, i) => (
                      <span key={i}>{d}</span>
                    ))}
                  </div>
                )}
              </div>
            );
          }

          // Primary Literary Narrative Block
          return (
            <article key={entry.id} className="animate-fade-slide space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1d2a32] pb-1.5 text-xs text-[#8fa6ae]">
                <span className="font-medium text-[#c5d4d9]">{entry.locationName}</span>
                <span className="font-mono text-[11px] tabular-nums">{entry.timestampLabel}</span>
              </div>

              {entry.checkResult && (
                <div
                  className={`rounded border px-3 py-2 text-xs font-mono tabular-nums ${getTierColorClass(
                    entry.checkResult.tier
                  )}`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 font-semibold">
                      <Dices className="h-3.5 w-3.5" />
                      Kiểm tra {entry.checkResult.actionLabel}: {entry.checkResult.tier}
                    </span>
                    <span>
                      {entry.checkResult.attribute} {entry.checkResult.attributeValue}
                      {entry.checkResult.skillBonus >= 0
                        ? ` + ${entry.checkResult.skillBonus}`
                        : ` - ${Math.abs(entry.checkResult.skillBonus)}`}
                      {entry.checkResult.modifier !== 0
                        ? entry.checkResult.modifier > 0
                          ? ` + ${entry.checkResult.modifier}`
                          : ` - ${Math.abs(entry.checkResult.modifier)}`
                        : ''}{' '}
                      = {entry.checkResult.total} / DC {entry.checkResult.dc}
                    </span>
                  </div>
                </div>
              )}

              <div className="space-y-3.5 text-[15.5px] sm:text-[16px] leading-[1.78] text-[#eae6de]">
                {entry.content.split(/\n\n+/).map((para, idx) => (
                  <p key={idx} className="whitespace-pre-wrap">
                    {para}
                  </p>
                ))}
              </div>

              {entry.deltas && entry.deltas.length > 0 && (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 text-xs font-mono text-[#a3beb5]">
                  {entry.deltas.map((delta, i) => (
                    <span key={i}>
                      {i > 0 && <span className="mr-3 text-[#465c66]">·</span>}
                      {delta}
                    </span>
                  ))}
                </div>
              )}
            </article>
          );
        })}

        {isLoading && (
          <div className="rounded-md border border-[#24353f] bg-[#10191f] px-4 py-3.5 text-sm text-[#9cb3bb]">
            Thị trấn Vịnh Alder đang chuyển động theo lựa chọn của bạn...
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="rounded-md border border-[#96453e] bg-[#261414] px-4 py-3.5 text-sm text-[#f2c4bf] space-y-2.5"
          >
            <p>{errorMessage}</p>
            {onRetryLast && (
              <button
                type="button"
                onClick={onRetryLast}
                className="rounded border border-[#d67a70]/60 bg-[#381d1b] px-3 py-1.5 text-xs font-medium text-[#ffe3df] hover:bg-[#492522] cursor-pointer"
              >
                Thử gửi lại hành động
              </button>
            )}
          </div>
        )}

        <div ref={endRef} />
      </div>
    </div>
  );
};
