import React, { useState } from 'react';
import {
  Backpack,
  BookOpen,
  DollarSign,
  Eye,
  HeartPulse,
  Pause,
  Save,
  Shield,
  Sparkles,
  User,
  Users,
  X,
} from 'lucide-react';
import type { AttributeKey, GameState, NpcProfile } from '../game/types';
import {
  DISTRICTS,
  SKILL_CATEGORY_LABELS,
  SKILLS_CATALOG,
} from '../game/worldData';
import {
  getNpcsAtLocation,
  getSkillBonus,
  getSkillMpCap,
} from '../game/rules';

interface SidePanelProps {
  state: GameState;
  onSave: () => void;
  onPause: () => void;
  onTalkToNpc: (npc: NpcProfile) => void;
  onCloseMobile?: () => void;
}

type TabKey = 'profile' | 'skills' | 'npcs' | 'journal';

const ATTR_LABELS: Record<AttributeKey, string> = {
  PHY: 'Thể Chất',
  INT: 'Trí Tuệ',
  PER: 'Nhận Thức',
  CHA: 'Sức Hút',
  WIL: 'Ý Chí',
};

export const SidePanel: React.FC<SidePanelProps> = ({
  state,
  onSave,
  onPause,
  onTalkToNpc,
  onCloseMobile,
}) => {
  const [activeTab, setActiveTab] = useState<TabKey>('profile');
  const [gmInspectorMode, setGmInspectorMode] = useState(false);
  const [expandedNpcId, setExpandedNpcId] = useState<string | null>(null);

  const presentNpcs = getNpcsAtLocation(state.npcs, state.currentPoiId, state.clock.hour);
  const presentIds = new Set(presentNpcs.map((p) => p.npc.id));

  const sortedNpcs = Object.values(state.npcs).sort((a, b) => {
    const aPresent = presentIds.has(a.id) ? 1 : 0;
    const bPresent = presentIds.has(b.id) ? 1 : 0;
    if (aPresent !== bPresent) return bPresent - aPresent;
    if (a.metPlayer !== b.metPlayer) return a.metPlayer ? -1 : 1;
    return b.bond.FAM - a.bond.FAM;
  });

  const skillCategories = ['life', 'academic', 'social', 'survival', 'streetwise'] as const;

  return (
    <aside className="flex h-full w-full flex-col border-l border-[#22313b] bg-[#0f171d] text-[#e5e1d8]">
      {/* Compact Top Utility Row */}
      <div className="flex items-center justify-between gap-2 border-b border-[#202e37] px-4 py-2.5">
        <div className="min-w-0">
          <div className="font-display text-sm font-semibold text-[#f5efe4] truncate">
            {state.player.name} · {state.player.age}t
          </div>
          <div className="text-[11px] font-mono tabular-nums text-[#8da4ac]">
            Lượt {state.turnCount} · {state.player.healthStatus}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onSave}
            title="Lưu tiến trình"
            className="flex items-center gap-1 rounded border border-[#2c3f4a] bg-[#142028] px-2.5 py-1.5 text-xs font-medium text-[#d4e0e4] hover:border-[#dfa045] hover:text-white cursor-pointer whitespace-nowrap"
          >
            <Save className="h-3.5 w-3.5 text-[#dfa045]" />
            <span>Lưu</span>
          </button>
          <button
            type="button"
            onClick={onPause}
            title="Tạm dừng (Esc)"
            aria-label="Mở menu tạm dừng"
            className="rounded border border-[#2c3f4a] bg-[#142028] p-1.5 text-[#b5c7cd] hover:border-[#dfa045] hover:text-white cursor-pointer"
          >
            <Pause className="h-3.5 w-3.5" />
          </button>
          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Đóng bảng nhân vật"
              className="rounded p-1.5 text-[#9eb4bc] hover:text-white lg:hidden cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* 4 Clean Navigation Tabs */}
      <div className="grid grid-cols-4 border-b border-[#202e37] bg-[#0c1318] text-xs">
        {(
          [
            { key: 'profile', label: 'Hồ sơ', icon: User },
            { key: 'skills', label: 'Kỹ năng', icon: Sparkles },
            { key: 'npcs', label: 'Nhân vật', icon: Users },
            { key: 'journal', label: 'Sổ tay', icon: BookOpen },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`flex flex-col items-center justify-center gap-1 py-2.5 font-medium transition-colors border-b-2 cursor-pointer ${
                active
                  ? 'border-[#dfa045] text-[#f5efe4] bg-[#131e25]'
                  : 'border-transparent text-[#88a0a8] hover:text-[#d5e0e4]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Scrollable Tab Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {activeTab === 'profile' && (
          <>
            {/* Vitality & Stamina */}
            <div className="rounded border border-[#22323b] bg-[#121c23] p-3 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 font-medium text-[#d5e0e4]">
                  <HeartPulse className="h-3.5 w-3.5 text-[#87ba9d]" />
                  Thể trạng: {state.player.healthStatus}
                </span>
                <span className="font-mono tabular-nums text-[#dfa045]">
                  Thể lực {state.player.stamina}/100
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-sm bg-[#1f2e37]">
                <div
                  className="h-full bg-[#7db59b] transition-all duration-300"
                  style={{ width: `${state.player.stamina}%` }}
                />
              </div>
            </div>

            {/* Economy USD */}
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded border border-[#22323b] bg-[#121c23] p-3">
                <div className="flex items-center gap-1 text-[11px] uppercase tracking-wider text-[#8ba2aa]">
                  <DollarSign className="h-3 w-3 text-[#dfa045]" />
                  Tiền mặt
                </div>
                <div className="mt-1 font-mono text-lg font-semibold tabular-nums text-[#f5efe4]">
                  ${state.player.cash}
                </div>
              </div>
              <div className="rounded border border-[#22323b] bg-[#121c23] p-3">
                <div className="text-[11px] uppercase tracking-wider text-[#8ba2aa]">
                  Tài khoản PCS
                </div>
                <div className="mt-1 font-mono text-lg font-semibold tabular-nums text-[#b5d6c9]">
                  ${state.player.bank}
                </div>
              </div>
            </div>

            {/* 5 Core Attributes */}
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#90a8b0]">
                <Shield className="h-3.5 w-3.5 text-[#dfa045]" />
                5 Chỉ số cốt lõi
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                {(Object.keys(ATTR_LABELS) as AttributeKey[]).map((key) => (
                  <div
                    key={key}
                    className="rounded border border-[#22323b] bg-[#111a21] px-1.5 py-2 text-center"
                    title={ATTR_LABELS[key]}
                  >
                    <div className="font-mono text-[10px] text-[#8aa2aa]">{key}</div>
                    <div className="mt-0.5 font-mono text-base font-semibold tabular-nums text-[#f5efe4]">
                      {state.player.attributes[key]}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Active Goal */}
            <div className="rounded border border-[#243640] bg-[#111b22] p-3 space-y-1">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#dfa045]">
                Mục tiêu trước mắt
              </div>
              <p className="text-xs leading-relaxed text-[#d2dde1]">{state.player.activeGoal}</p>
            </div>

            {/* Inventory */}
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#90a8b0]">
                <Backpack className="h-3.5 w-3.5 text-[#8cb3a8]" />
                Hành trang ({state.player.inventory.length})
              </div>
              <ul className="space-y-1.5">
                {state.player.inventory.map((item) => (
                  <li
                    key={item.id}
                    className="rounded border border-[#202e37] bg-[#111a20] px-3 py-2 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-[#ede8de]">{item.name}</span>
                      {item.quantity > 1 && (
                        <span className="font-mono text-[#dfa045] tabular-nums">
                          x{item.quantity}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[11px] text-[#8ba1a9] leading-snug">
                      {item.description}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          </>
        )}

        {activeTab === 'skills' && (
          <div className="space-y-4">
            <p className="text-xs text-[#8ea4ac] leading-relaxed">
              Kỹ năng tăng điểm thành thạo (MP) khi bạn thực sự vận dụng trong tình huống có thử thách.
            </p>
            {skillCategories.map((cat) => {
              const items = SKILLS_CATALOG.filter((s) => s.category === cat);
              return (
                <div key={cat} className="space-y-2">
                  <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[#dfa045]">
                    {SKILL_CATEGORY_LABELS[cat]}
                  </h3>
                  <div className="space-y-2">
                    {items.map((def) => {
                      const st = state.player.skills[def.id] ?? {
                        id: def.id,
                        level: 0,
                        mp: 0,
                      };
                      const cap = getSkillMpCap(st.level);
                      const bonus = getSkillBonus(st.level);
                      const pct = st.level >= 5 ? 100 : cap > 0 ? Math.min(100, (st.mp / cap) * 100) : 0;

                      return (
                        <div
                          key={def.id}
                          className="rounded border border-[#202e37] bg-[#111a20] px-3 py-2 space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-medium text-[#ede8de] truncate">{def.name}</span>
                            <span className="font-mono tabular-nums text-[11px] shrink-0 text-[#b7cad0]">
                              Lv.{st.level}{' '}
                              <span className={bonus >= 0 ? 'text-[#87c7a5]' : 'text-[#c98b7c]'}>
                                ({bonus >= 0 ? `+${bonus}` : bonus})
                              </span>
                            </span>
                          </div>
                          <div className="h-1 w-full overflow-hidden rounded-sm bg-[#1d2b33]">
                            <div
                              className="h-full bg-[#dfa045] transition-all duration-300"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <div className="flex items-center justify-between text-[10px] font-mono tabular-nums text-[#7e969f]">
                            <span>{def.primaryAttr}</span>
                            <span>{st.level >= 5 ? 'TỐI ĐA' : `${st.mp}/${cap} MP`}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {activeTab === 'npcs' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2 rounded border border-[#22333d] bg-[#111b22] px-3 py-2">
              <span className="text-xs text-[#b5c7cd]">Soi chỉ số ẩn (GM Inspector)</span>
              <button
                type="button"
                onClick={() => setGmInspectorMode((v) => !v)}
                className={`flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium cursor-pointer ${
                  gmInspectorMode
                    ? 'bg-[#dfa045] text-[#11171b]'
                    : 'border border-[#304450] bg-[#16222a] text-[#a5bac2]'
                }`}
              >
                <Eye className="h-3 w-3" />
                {gmInspectorMode ? 'Đang bật' : 'Đang ẩn'}
              </button>
            </div>

            <div className="space-y-2">
              {sortedNpcs.map((npc) => {
                const isHere = presentIds.has(npc.id);
                const isExpanded = expandedNpcId === npc.id;
                const district = DISTRICTS[npc.districtId];

                return (
                  <div
                    key={npc.id}
                    className={`rounded border bg-[#111a20] transition-colors ${
                      isHere ? 'border-[#dfa045]/55' : 'border-[#202e37]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setExpandedNpcId(isExpanded ? null : npc.id)}
                      className="w-full px-3 py-2.5 text-left cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#f3ede2]">
                          {npc.name}
                          {npc.nickname ? ` (${npc.nickname})` : ''}
                        </span>
                        <span
                          className={`text-[10px] font-mono ${
                            isHere
                              ? 'text-[#dfa045]'
                              : npc.metPlayer
                                ? 'text-[#89b5a6]'
                                : 'text-[#738a92]'
                          }`}
                        >
                          {isHere ? 'Đang ở đây' : npc.metPlayer ? 'Đã quen' : 'Chưa gặp'}
                        </span>
                      </div>
                      <div className="mt-0.5 text-[11px] text-[#8da4ac] truncate">
                        {npc.role} · {district.viName.split('&')[0].trim()}
                      </div>
                    </button>

                    {isExpanded && (
                      <div className="border-t border-[#1e2d36] px-3 py-2.5 space-y-2 text-xs">
                        <p className="text-[#ccd8dc] leading-relaxed">{npc.knownLore}</p>
                        <p className="text-[11px] text-[#9eb4bc]">
                          <strong className="text-[#d7e2e6]">Tính cách:</strong> {npc.surfacePersonality}
                        </p>

                        {gmInspectorMode && (
                          <div className="rounded border border-[#2a3f4a] bg-[#0c1419] p-2.5 space-y-1.5 font-mono text-[11px] tabular-nums">
                            <div className="text-[#dfa045]">
                              Bond: CMP {npc.bond.CMP} · TRST {npc.bond.TRST} · RSP {npc.bond.RSP} · FAM{' '}
                              {npc.bond.FAM} · LOY {npc.bond.LOY}
                            </div>
                            <div className="text-[#8fc4b2]">
                              {npc.bond.specialLabel}: {npc.bond.specialValue}/100
                            </div>
                            {npc.romance && (
                              <div className="text-[#e3a8b8]">
                                Tình cảm: ROM {npc.romance.ROM} · ATT {npc.romance.ATT} · VUL{' '}
                                {npc.romance.VUL} · INH {npc.romance.INH} · FRC {npc.romance.FRC}
                              </div>
                            )}
                            <div className="font-sans text-[11px] text-[#b5c7cd] pt-1 border-t border-[#1c2a33]">
                              <strong>Cử chỉ vi mô:</strong> {npc.microTell}
                            </div>
                            <div className="font-sans text-[11px] text-[#d9b88c]">
                              <strong>Bí mật ({npc.secretUnlocked ? 'Đã rõ' : 'Ẩn'}):</strong>{' '}
                              {npc.hiddenSecret}
                            </div>
                          </div>
                        )}

                        {isHere && (
                          <button
                            type="button"
                            onClick={() => {
                              onTalkToNpc(npc);
                              onCloseMobile?.();
                            }}
                            className="w-full rounded border border-[#dfa045]/60 bg-[#1a242b] px-3 py-1.5 text-xs font-medium text-[#f4d49c] hover:bg-[#dfa045] hover:text-[#11171b] cursor-pointer"
                          >
                            Bắt chuyện với {npc.nickname || npc.name}
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'journal' && (
          <div className="space-y-3">
            <p className="text-xs text-[#8ea4ac]">
              Những mạch chuyện và tin đồn đáng chú ý quanh thị trấn Vịnh Alder.
            </p>
            {state.journal.map((lead) => (
              <div
                key={lead.id}
                className="rounded border border-[#22323b] bg-[#111a20] p-3 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-mono uppercase tracking-wider text-[#dfa045]">
                    {lead.category}
                  </span>
                  <span className="text-[#8cb3a8]">{lead.status}</span>
                </div>
                <h4 className="text-xs font-semibold text-[#f3ede2]">{lead.title}</h4>
                <p className="text-xs leading-relaxed text-[#bdcdd2]">{lead.summary}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </aside>
  );
};
