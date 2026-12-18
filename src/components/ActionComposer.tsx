import React, { useState } from 'react';
import { Send, Sparkles } from 'lucide-react';
import type { SuggestedAction } from '../game/types';

interface ActionComposerProps {
  suggestedActions: SuggestedAction[];
  isLoading: boolean;
  onSubmitAction: (text: string) => void;
  onRunQuickCommand: (cmd: string) => void;
}

const QUICK_COMMANDS = [
  { cmd: '/status', label: '/status' },
  { cmd: '/skills', label: '/skills' },
  { cmd: '/gm_npc', label: '/gm_npc' },
  { cmd: '/skip 2h', label: '/skip 2h' },
  { cmd: '/save', label: '/save' },
];

export const ActionComposer: React.FC<ActionComposerProps> = ({
  suggestedActions,
  isLoading,
  onSubmitAction,
  onRunQuickCommand,
}) => {
  const [input, setInput] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isLoading) return;
    setInput('');
    onSubmitAction(trimmed);
  };

  const handlePickSuggestion = (action: SuggestedAction) => {
    if (isLoading) return;
    onSubmitAction(action.actionText);
  };

  return (
    <div className="shrink-0 border-t border-[#22313b] bg-[#0e161c] px-3.5 py-2.5 sm:px-6 sm:py-3.5">
      <div className="mx-auto max-w-[70ch] space-y-2">
        {/* Contextual Quick Choices */}
        {suggestedActions.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-[118px] sm:max-h-none overflow-y-auto">
            {suggestedActions.slice(0, 4).map((choice, idx) => (
              <button
                key={`${choice.label}-${idx}`}
                type="button"
                disabled={isLoading}
                onClick={() => handlePickSuggestion(choice)}
                className="group flex items-center justify-between gap-2 rounded border border-[#2a3c47] bg-[#131e25] px-3 py-1.5 sm:py-2 text-left text-xs sm:text-[13px] text-[#e3dfd6] transition-colors hover:border-[#dfa045]/75 hover:bg-[#1a2932] disabled:opacity-50 cursor-pointer"
              >
                <span className="line-clamp-1 font-medium group-hover:text-[#fff6e6]">
                  {choice.label}
                </span>
                {choice.skillHint && (
                  <span className="shrink-0 font-mono text-[10px] text-[#8eb2a7]">
                    {choice.skillHint}
                  </span>
                )}
              </button>
            ))}
          </div>
        )}

        {/* Free-text POV1 Input */}
        <form onSubmit={handleSubmit} className="flex items-stretch gap-2">
          <div className="relative flex-1">
            <label htmlFor="pov-action-input" className="sr-only">
              Nhập hành động hoặc lời thoại góc nhìn thứ nhất
            </label>
            <input
              id="pov-action-input"
              type="text"
              value={input}
              disabled={isLoading}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Tôi làm gì hoặc nói gì tiếp theo? (hoặc gõ /status, /skills...)"
              className="w-full rounded-md border border-[#314552] bg-[#091014] px-3.5 py-2 text-sm text-[#f4efe4] placeholder:text-[#6f858f] focus:border-[#dfa045] focus:outline-none disabled:opacity-60"
            />
          </div>
          <button
            type="submit"
            disabled={isLoading || !input.trim()}
            className="flex items-center justify-center gap-1.5 rounded-md bg-[#dfa045] px-4 py-2 text-sm font-semibold text-[#11171b] transition-colors hover:bg-[#e8ae58] disabled:opacity-45 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Send className="h-4 w-4" />
            <span>Gửi</span>
          </button>
        </form>

        {/* Flat Single-Line Quick Command Bar */}
        <div className="flex items-center justify-between gap-2 text-[11px] text-[#8ba1a9]">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            <span className="flex items-center gap-1 text-[#7ea398] shrink-0 whitespace-nowrap">
              <Sparkles className="h-3 w-3" />
              Lệnh:
            </span>
            {QUICK_COMMANDS.map((item) => (
              <button
                key={item.cmd}
                type="button"
                onClick={() => onRunQuickCommand(item.cmd)}
                className="rounded border border-[#24343e] bg-[#111b21] px-2 py-0.5 font-mono text-[11px] text-[#b8cad0] transition-colors hover:border-[#dfa045]/60 hover:text-[#f6e8ce] cursor-pointer whitespace-nowrap shrink-0"
              >
                {item.label}
              </button>
            ))}
          </div>
          <span className="hidden md:inline text-[#6f858f] shrink-0 whitespace-nowrap">
            Góc nhìn POV1 · Tự do nhập hành động
          </span>
        </div>
      </div>
    </div>
  );
};
