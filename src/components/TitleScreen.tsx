import React, { useEffect, useState } from 'react';
import { SlidersHorizontal, Play, RotateCcw, X } from 'lucide-react';
import type { AttributeKey, PlayerAttributes } from '../game/types';
import {
  ATTRIBUTE_POINT_BUDGET,
  DEFAULT_ALEX_ATTRIBUTES,
  TITLE_KEY_ART,
  type CharacterSetupOptions,
} from '../game/worldData';

interface TitleScreenProps {
  hasSavedGame: boolean;
  savedSummary?: string;
  onStartNew: (setup?: CharacterSetupOptions) => void;
  onContinue: () => void;
}

const ATTR_META: Array<{ key: AttributeKey; label: string; hint: string }> = [
  { key: 'PHY', label: 'Thể Chất (PHY)', hint: 'Sức bền, leo trèo, mang vác, tự vệ' },
  { key: 'INT', label: 'Trí Tuệ (INT)', hint: 'Nghiên cứu, nấu ăn, sửa chữa, y tế' },
  { key: 'PER', label: 'Nhận Thức (PER)', hint: 'Quan sát cử chỉ vi mô, định hướng rừng' },
  { key: 'CHA', label: 'Sức Hút (CHA)', hint: 'Thuyết phục, thương lượng, dò tin đồn' },
  { key: 'WIL', label: 'Ý Chí (WIL)', hint: 'Giữ bình tĩnh, chịu áp lực, ứng biến' },
];

const ORIGIN_OPTIONS = [
  {
    id: 'holloway_house',
    label: 'Nhà Holloway · Ngoại ô Maple & Mud (Mặc định)',
    note: 'Sống cùng mẹ kế Claire & em gái kế Sloane gần rìa rừng Cascadia.',
  },
  {
    id: 'absu_dormitories',
    label: 'Ký Túc Xá Pine Hall · Đồi Đại học ABSU',
    note: 'Tự lập sớm ngay trên đồi trường, sát phòng lab và sinh viên năm nhất.',
  },
  {
    id: 'salty_pine_diner',
    label: 'Bến Cảng Cũ · Gần quán Salty Pine Diner',
    note: 'Khởi đầu buổi sáng sớm bên vịnh mặn mòi và cánh ngư dân.',
  },
];

export const TitleScreen: React.FC<TitleScreenProps> = ({
  hasSavedGame,
  savedSummary,
  onStartNew,
  onContinue,
}) => {
  const [showCustomize, setShowCustomize] = useState(false);
  const [name, setName] = useState('Alex');
  const [homePoiId, setHomePoiId] = useState('holloway_house');
  const [appearance, setAppearance] = useState(
    'Cao 1m82, dáng gầy thư sinh, tóc nâu sẫm rối nhẹ vì gió biển, mặc áo khoác chống mưa xanh rêu.'
  );
  const [attributes, setAttributes] = useState<PlayerAttributes>({ ...DEFAULT_ALEX_ATTRIBUTES });

  const totalPoints =
    attributes.PHY + attributes.INT + attributes.PER + attributes.CHA + attributes.WIL;
  const remainingPoints = ATTRIBUTE_POINT_BUDGET - totalPoints;

  useEffect(() => {
    if (showCustomize) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'BUTTON') {
          return;
        }
        e.preventDefault();
        if (hasSavedGame) {
          onContinue();
        } else {
          onStartNew();
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [showCustomize, hasSavedGame, onContinue, onStartNew]);

  const adjustAttr = (key: AttributeKey, delta: number) => {
    setAttributes((prev) => {
      const nextVal = prev[key] + delta;
      if (nextVal < 25 || nextVal > 85) return prev;
      if (delta > 0 && remainingPoints <= 0) return prev;
      return { ...prev, [key]: nextVal };
    });
  };

  const handleConfirmCustom = (e: React.FormEvent) => {
    e.preventDefault();
    onStartNew({
      name: name.trim() || 'Alex',
      homePoiId,
      appearance,
      attributes,
    });
  };

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#0a1014] text-[#ebe7df] select-none">
      {/* Full-bleed illustrated key art backdrop */}
      <img
        src={TITLE_KEY_ART}
        alt="Quang cảnh Vịnh Alder trong sương sớm với ngọn hải đăng Beacon Point và cầu tàu"
        referrerPolicy="no-referrer"
        className="absolute inset-0 h-full w-full object-cover object-right md:object-center"
      />

      {/* Asymmetric calm dark vignette over left 45% negative space for crisp readability */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(100deg, rgba(9,14,18,0.92) 0%, rgba(10,16,21,0.78) 38%, rgba(10,16,21,0.22) 68%, rgba(9,14,18,0.45) 100%)',
        }}
      />
      <div className="pointer-events-none absolute inset-0 alder-rain-overlay opacity-55" />

      {/* Main Title Layout anchored strictly in left negative space */}
      <main className="relative z-10 flex h-full flex-col justify-between px-7 py-8 sm:px-12 sm:py-11 md:px-16">
        {/* Top quiet location coordinate mark */}
        <div className="flex items-center gap-3 text-xs tracking-[0.22em] uppercase text-[#a6bcc4]/80 font-mono">
          <span>44.6368° N · 124.0535° W</span>
          <span className="text-[#dfa045]">·</span>
          <span>Tây Bắc Thái Bình Dương</span>
        </div>

        {/* Center-Left Title Lockup + <= 3 Menu Actions */}
        <div className="max-w-md space-y-7">
          {/* Custom inline SVG coastal emblem & typography lockup */}
          <div className="space-y-3">
            <svg
              viewBox="0 0 360 96"
              className="w-full max-w-[340px] h-auto overflow-visible"
              aria-label="Alder Bay"
              role="img"
            >
              {/* Beacon lantern ray silhouette */}
              <g opacity="0.9">
                <path
                  d="M20 68 L26 26 L36 26 L42 68 Z"
                  fill="#1d2b33"
                  stroke="#dfa045"
                  strokeWidth="1.4"
                />
                <rect x="24" y="18" width="14" height="8" rx="1" fill="#dfa045" />
                <polygon points="38,22 92,10 92,34" fill="#dfa045" opacity="0.22" />
                <line x1="8" y1="68" x2="54" y2="68" stroke="#8aa8b4" strokeWidth="1.5" />
                <path
                  d="M6 76 Q18 71 31 76 T56 76"
                  fill="none"
                  stroke="#7fa69b"
                  strokeWidth="1.4"
                />
              </g>

              <text
                x="72"
                y="54"
                fill="#f5efe4"
                style={{
                  fontFamily: 'Fraunces, Georgia, serif',
                  fontSize: '44px',
                  fontWeight: 600,
                  letterSpacing: '0.02em',
                }}
              >
                Alder Bay
              </text>
              <line x1="74" y1="66" x2="318" y2="66" stroke="#dfa045" strokeOpacity="0.45" strokeWidth="1" />
              <text
                x="74"
                y="84"
                fill="#c2d2d7"
                style={{
                  fontFamily: 'Plus Jakarta Sans, sans-serif',
                  fontSize: '13px',
                  fontWeight: 500,
                  letterSpacing: '0.18em',
                }}
              >
                NHẬP VAI THẾ GIỚI MỞ · POV1
              </text>
            </svg>

            <p className="text-sm sm:text-[15px] leading-relaxed text-[#c6d3d8] max-w-sm">
              Một thị trấn cảng mưa sương, bảy phân khu sống động và những bí mật ẩn sau rừng già Cascadia.
            </p>
          </div>

          {/* Primary Menu Actions (strictly <= 3 buttons, solid world-matched palette) */}
          <div className="flex flex-col gap-3 max-w-xs">
            {hasSavedGame ? (
              <>
                <button
                  type="button"
                  data-start="true"
                  onClick={onContinue}
                  className="group flex items-center justify-between gap-3 rounded-md bg-[#dfa045] px-5 py-3.5 text-left font-semibold text-[#11171b] shadow-lg transition-colors hover:bg-[#e8ae58] focus:outline-none focus:ring-2 focus:ring-[#f6cc84] cursor-pointer whitespace-nowrap"
                >
                  <span className="flex items-center gap-2.5 text-[15px]">
                    <Play className="h-4 w-4 fill-current shrink-0" />
                    Tiếp tục hành trình
                  </span>
                  {savedSummary && (
                    <span className="font-mono text-xs text-[#261b0b]/85 tabular-nums">
                      {savedSummary}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => onStartNew()}
                  className="flex items-center justify-center gap-2 rounded-md border border-[#8aa8b4]/35 bg-[#121c22]/85 px-5 py-3 text-sm font-medium text-[#ebe7df] transition-colors hover:border-[#dfa045]/60 hover:bg-[#19262e] cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="h-4 w-4 text-[#dfa045] shrink-0" />
                  Bắt đầu mới (Mặc định Alex)
                </button>
              </>
            ) : (
              <button
                type="button"
                data-start="true"
                onClick={() => onStartNew()}
                className="group flex items-center justify-center gap-2.5 rounded-md bg-[#dfa045] px-6 py-3.5 text-[15px] font-semibold text-[#11171b] shadow-lg transition-colors hover:bg-[#e8ae58] focus:outline-none focus:ring-2 focus:ring-[#f6cc84] cursor-pointer whitespace-nowrap"
              >
                <Play className="h-4 w-4 fill-current shrink-0" />
                Bắt đầu nhập vai
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowCustomize(true)}
              className="flex items-center justify-center gap-2 rounded-md border border-[#8aa8b4]/25 bg-[#0e161b]/75 px-5 py-2.5 text-sm font-medium text-[#cbd6da] transition-colors hover:border-[#dfa045]/50 hover:text-[#fff6e6] cursor-pointer whitespace-nowrap"
            >
              <SlidersHorizontal className="h-4 w-4 text-[#8eb2a7] shrink-0" />
              Tùy chỉnh hồ sơ nhân vật
            </button>
          </div>
        </div>

        {/* Bottom flat borderless control hint line */}
        <div className="text-xs text-[#9cb1b8]/85 tracking-wide">
          Enter / Space Bắt đầu · Tự do nhập hành động POV1 · Lệnh /status · /skills · /map
        </div>
      </main>

      {/* Character Customization Modal */}
      {showCustomize && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#070c10]/85 p-4">
          <form
            onSubmit={handleConfirmCustom}
            className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-lg border border-[#324652] bg-[#111a20] p-6 shadow-2xl space-y-5"
          >
            <div className="flex items-center justify-between border-b border-[#25353f] pb-3.5">
              <div>
                <h2 className="font-display text-xl font-semibold text-[#f5efe4]">
                  Tùy chỉnh nhân vật POV1
                </h2>
                <p className="text-xs text-[#9cb1b8] mt-0.5">
                  Quỹ chỉ số khởi điểm 275 điểm · Mặc định Alex, 18 tuổi, sinh viên năm nhất ABSU
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCustomize(false)}
                aria-label="Đóng cửa sổ tùy chỉnh"
                className="rounded p-1.5 text-[#9cb1b8] hover:bg-[#1e2c35] hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block space-y-1.5">
                <span className="text-xs font-medium uppercase tracking-wider text-[#9cb1b8]">
                  Tên nhân vật
                </span>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={32}
                  className="w-full rounded border border-[#2d404b] bg-[#0b1216] px-3 py-2 text-sm text-[#f5efe4] focus:border-[#dfa045] focus:outline-none"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium uppercase tracking-wider text-[#9cb1b8]">
                  Điểm xuất phát
                </span>
                <select
                  value={homePoiId}
                  onChange={(e) => setHomePoiId(e.target.value)}
                  className="w-full rounded border border-[#2d404b] bg-[#0b1216] px-3 py-2 text-sm text-[#f5efe4] focus:border-[#dfa045] focus:outline-none"
                >
                  {ORIGIN_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium uppercase tracking-wider text-[#9cb1b8]">
                Ngoại hình & phong thái
              </span>
              <textarea
                rows={2}
                value={appearance}
                onChange={(e) => setAppearance(e.target.value)}
                className="w-full rounded border border-[#2d404b] bg-[#0b1216] px-3 py-2 text-sm text-[#f5efe4] focus:border-[#dfa045] focus:outline-none resize-none"
              />
            </label>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium uppercase tracking-wider text-[#9cb1b8]">
                  Phân bổ 5 chỉ số gốc
                </span>
                <span className="font-mono text-xs tabular-nums text-[#dfa045]">
                  Còn lại: {remainingPoints} điểm ({totalPoints}/{ATTRIBUTE_POINT_BUDGET})
                </span>
              </div>

              <div className="space-y-2">
                {ATTR_META.map((item) => (
                  <div
                    key={item.key}
                    className="flex items-center justify-between gap-3 rounded border border-[#22313a] bg-[#0d151a] px-3 py-2"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-[#ebe7df]">{item.label}</div>
                      <div className="text-xs text-[#8ea4ac] truncate">{item.hint}</div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => adjustAttr(item.key, -2)}
                        className="h-7 w-7 rounded border border-[#304450] bg-[#16222a] text-sm font-mono text-[#d8e2e6] hover:border-[#dfa045] cursor-pointer"
                      >
                        -
                      </button>
                      <span className="w-8 text-center font-mono text-sm font-semibold tabular-nums text-[#f5efe4]">
                        {attributes[item.key]}
                      </span>
                      <button
                        type="button"
                        onClick={() => adjustAttr(item.key, 2)}
                        disabled={remainingPoints <= 0}
                        className="h-7 w-7 rounded border border-[#304450] bg-[#16222a] text-sm font-mono text-[#d8e2e6] hover:border-[#dfa045] disabled:opacity-35 cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#25353f]">
              <button
                type="button"
                onClick={() => setAttributes({ ...DEFAULT_ALEX_ATTRIBUTES })}
                className="rounded px-3.5 py-2 text-xs font-medium text-[#9cb1b8] hover:text-white cursor-pointer whitespace-nowrap"
              >
                Khôi phục mặc định
              </button>
              <button
                type="submit"
                className="rounded-md bg-[#dfa045] px-5 py-2.5 text-sm font-semibold text-[#11171b] hover:bg-[#e8ae58] cursor-pointer whitespace-nowrap"
              >
                Vào Vịnh Alder
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
