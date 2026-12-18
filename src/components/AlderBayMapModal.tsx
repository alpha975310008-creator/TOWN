import React, { useMemo, useState } from 'react';
import {
  Bus,
  Compass,
  Eye,
  EyeOff,
  Layers,
  MapPin,
  Navigation,
  Signal,
  Users,
  X,
  ZoomIn,
  ZoomOut,
  AlertTriangle,
} from 'lucide-react';
import type { DistrictId, NpcProfile, PoiLocation, WorldClock } from '../game/types';
import { DISTRICTS, POIS } from '../game/worldData';
import { estimateTravel, getNpcsAtLocation, getPoiById } from '../game/rules';

interface AlderBayMapModalProps {
  currentPoiId: string;
  discoveredPoiIds: string[];
  revealSecrets: boolean;
  onToggleRevealSecrets: () => void;
  npcs: Record<string, NpcProfile>;
  clock: WorldClock;
  onTravelTo: (poiId: string) => void;
  onClose: () => void;
}

const DISTRICT_ZONES: Array<{
  id: DistrictId;
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  labelX: number;
  labelY: number;
  mapLabel: string;
  shortFilter: string;
}> = [
  { id: 'cliffside', cx: 222, cy: 155, rx: 120, ry: 72, labelX: 220, labelY: 96, mapLabel: 'VÁCH ĐÁ & HẢI ĐĂNG', shortFilter: 'Vách Đá' },
  { id: 'hillcrest', cx: 468, cy: 205, rx: 112, ry: 68, labelX: 468, labelY: 148, mapLabel: 'ĐỒI ĐẠI HỌC ABSU', shortFilter: 'Đồi ABSU' },
  { id: 'old_wharf', cx: 228, cy: 360, rx: 84, ry: 95, labelX: 226, labelY: 274, mapLabel: 'BẾN CẢNG CŨ', shortFilter: 'Bến Cảng' },
  { id: 'downtown', cx: 424, cy: 364, rx: 98, ry: 76, labelX: 424, labelY: 298, mapLabel: 'PHỐ CỔ ALDER', shortFilter: 'Phố Cổ' },
  { id: 'maple_mud', cx: 690, cy: 362, rx: 94, ry: 74, labelX: 690, labelY: 296, mapLabel: 'NGOẠI Ô MAPLE & MUD', shortFilter: 'Maple & Mud' },
  { id: 'timberline', cx: 855, cy: 315, rx: 108, ry: 175, labelX: 842, labelY: 148, mapLabel: 'TIMBERLINE & RỪNG ĐÔNG', shortFilter: 'Rừng Đông' },
  { id: 'rust_flats', cx: 486, cy: 558, rx: 225, ry: 82, labelX: 485, labelY: 632, mapLabel: 'RUST FLATS & BÃI NAM', shortFilter: 'Rust Flats' },
];

export const AlderBayMapModal: React.FC<AlderBayMapModalProps> = ({
  currentPoiId,
  discoveredPoiIds,
  revealSecrets,
  onToggleRevealSecrets,
  npcs,
  clock,
  onTravelTo,
  onClose,
}) => {
  const [selectedPoiId, setSelectedPoiId] = useState<string>(currentPoiId);
  const [showDistricts, setShowDistricts] = useState(true);
  const [showTransit, setShowTransit] = useState(true);
  const [showSignalZones, setShowSignalZones] = useState(false);
  const [filterDistrict, setFilterDistrict] = useState<DistrictId | 'all'>('all');
  const [zoom, setZoom] = useState(1);

  const currentPoi = getPoiById(currentPoiId);
  const selectedPoi = getPoiById(selectedPoiId);
  const selectedDistrict = DISTRICTS[selectedPoi.districtId];

  const visiblePois = useMemo(() => {
    return POIS.filter((poi) => {
      if (poi.isSecret && !revealSecrets && !discoveredPoiIds.includes(poi.id)) {
        return false;
      }
      if (filterDistrict !== 'all' && poi.districtId !== filterDistrict) {
        return false;
      }
      return true;
    });
  }, [revealSecrets, discoveredPoiIds, filterDistrict]);

  const travelEst = useMemo(
    () => estimateTravel(currentPoi, selectedPoi),
    [currentPoi, selectedPoi]
  );

  const selectedPresentNpcs = useMemo(
    () => getNpcsAtLocation(npcs, selectedPoi.id, clock.hour),
    [npcs, selectedPoi.id, clock.hour]
  );

  const handleTravelClick = () => {
    if (selectedPoi.id === currentPoiId) return;
    onTravelTo(selectedPoi.id);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Bản đồ tương tác Thị trấn Vịnh Alder"
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#060b0f]/88 p-2 sm:p-5"
    >
      <div className="flex h-[94vh] w-full max-w-6xl flex-col overflow-hidden rounded-lg border border-[#2f4350] bg-[#0e161c] shadow-2xl">
        {/* Modal Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#22323c] bg-[#111b22] px-4 py-3 sm:px-5">
          <div className="flex items-center gap-2.5">
            <Compass className="h-5 w-5 text-[#dfa045] shrink-0" />
            <div>
              <h2 className="font-display text-lg font-semibold text-[#f5efe4] leading-tight">
                Bản Đồ Thị Trấn Vịnh Alder
              </h2>
              <p className="text-xs text-[#93abb3]">
                7 phân khu · {POIS.length} địa điểm · Tuyến xe buýt Alder Transit & US-101
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowDistricts((v) => !v)}
              className={`flex items-center gap-1.5 rounded border px-2.5 py-1.5 text-xs font-medium cursor-pointer whitespace-nowrap ${
                showDistricts
                  ? 'border-[#7ea398] bg-[#1a2c2b] text-[#d9f0e8]'
                  : 'border-[#2c3e48] bg-[#10191f] text-[#90a6ae]'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              7 Phân khu
            </button>

            <button
              type="button"
              onClick={() => setShowTransit((v) => !v)}
              className={`flex items-center gap-1.5 rounded border px-2.5 py-1.5 text-xs font-medium cursor-pointer whitespace-nowrap ${
                showTransit
                  ? 'border-[#dfa045]/75 bg-[#292114] text-[#f6d9a8]'
                  : 'border-[#2c3e48] bg-[#10191f] text-[#90a6ae]'
              }`}
            >
              <Bus className="h-3.5 w-3.5" />
              Xe buýt & US-101
            </button>

            <button
              type="button"
              onClick={() => setShowSignalZones((v) => !v)}
              className={`flex items-center gap-1.5 rounded border px-2.5 py-1.5 text-xs font-medium cursor-pointer whitespace-nowrap ${
                showSignalZones
                  ? 'border-[#d67a70]/75 bg-[#2c1717] text-[#f6c8c3]'
                  : 'border-[#2c3e48] bg-[#10191f] text-[#90a6ae]'
              }`}
            >
              <Signal className="h-3.5 w-3.5" />
              Vùng mất sóng
            </button>

            <button
              type="button"
              onClick={onToggleRevealSecrets}
              className={`flex items-center gap-1.5 rounded border px-2.5 py-1.5 text-xs font-medium cursor-pointer whitespace-nowrap ${
                revealSecrets
                  ? 'border-[#6ec5d6]/75 bg-[#12262e] text-[#bceff7]'
                  : 'border-[#2c3e48] bg-[#10191f] text-[#90a6ae]'
              }`}
            >
              {revealSecrets ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
              Bí mật GM (5)
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng bản đồ"
              className="rounded p-1.5 text-[#9eb4bc] hover:bg-[#1e2d36] hover:text-white cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Main Split Body: Interactive SVG Map + POI Inspector */}
        <div className="flex flex-1 min-h-0 flex-col lg:flex-row">
          {/* Interactive Map Canvas */}
          <div className="relative flex-1 min-h-[300px] overflow-auto bg-[#0a131a]">
            {/* District Quick Filter Strip */}
            <div className="sticky top-0 left-0 z-10 flex items-center justify-between gap-2 border-b border-[#1d2c36] bg-[#0c161d]/95 px-3 py-2">
              <div className="flex items-center gap-1.5 overflow-x-auto">
                <button
                  type="button"
                  onClick={() => setFilterDistrict('all')}
                  className={`rounded px-2 py-1 text-[11px] font-medium whitespace-nowrap cursor-pointer ${
                    filterDistrict === 'all'
                      ? 'bg-[#dfa045] text-[#11171b]'
                      : 'bg-[#142028] text-[#a5bac2] hover:text-white'
                  }`}
                >
                  Tất cả
                </button>
                {DISTRICT_ZONES.map((zone) => (
                  <button
                    key={zone.id}
                    type="button"
                    onClick={() => setFilterDistrict(zone.id)}
                    className={`rounded px-2 py-1 text-[11px] font-medium whitespace-nowrap cursor-pointer ${
                      filterDistrict === zone.id
                        ? 'bg-[#dfa045] text-[#11171b]'
                        : 'bg-[#142028] text-[#a5bac2] hover:text-white'
                    }`}
                  >
                    {zone.shortFilter}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  aria-label="Thu nhỏ bản đồ"
                  onClick={() => setZoom((z) => Math.max(0.85, Math.round((z - 0.15) * 100) / 100))}
                  className="rounded border border-[#283a45] bg-[#132028] p-1 text-[#b5c7cd] hover:text-white cursor-pointer"
                >
                  <ZoomOut className="h-3.5 w-3.5" />
                </button>
                <span className="font-mono text-[11px] text-[#8ea4ac] w-10 text-center tabular-nums">
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  type="button"
                  aria-label="Phóng to bản đồ"
                  onClick={() => setZoom((z) => Math.min(1.6, Math.round((z + 0.15) * 100) / 100))}
                  className="rounded border border-[#283a45] bg-[#132028] p-1 text-[#b5c7cd] hover:text-white cursor-pointer"
                >
                  <ZoomIn className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="p-3 sm:p-4 flex items-center justify-center min-h-[calc(100%-44px)]">
              <svg
                viewBox="0 0 1000 700"
                style={{ width: `${Math.round(zoom * 100)}%`, maxWidth: '1000px' }}
                className="h-auto rounded border border-[#1d2e38] bg-[#0b1822]"
                role="img"
                aria-label="Bản đồ địa hình Vịnh Alder"
              >
                <defs>
                  <linearGradient id="pacificWater" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#0a1c29" />
                    <stop offset="100%" stopColor="#0f2836" />
                  </linearGradient>
                  <linearGradient id="coastalLand" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#162529" />
                    <stop offset="65%" stopColor="#172826" />
                    <stop offset="100%" stopColor="#12231e" />
                  </linearGradient>
                </defs>

                {/* Pacific Ocean & Bay */}
                <rect x="0" y="0" width="1000" height="700" fill="url(#pacificWater)" />

                {/* Subtle marine contour lines */}
                <path
                  d="M 0 140 Q 95 160 110 265 T 145 480 T 120 700"
                  fill="none"
                  stroke="#1c3d4f"
                  strokeWidth="1"
                  strokeDasharray="6 6"
                />
                <text
                  x="32"
                  y="390"
                  fill="#49748a"
                  fontSize="13"
                  letterSpacing="4"
                  style={{ fontFamily: 'JetBrains Mono, monospace' }}
                  transform="rotate(-90 32 390)"
                >
                  THÁI BÌNH DƯƠNG · VỊNH ALDER
                </text>

                {/* Alder Bay Landmass Coastline */}
                <path
                  d="M 110 0 L 1000 0 L 1000 700 L 235 700 C 215 620, 210 555, 250 510 C 230 465, 165 445, 175 375 C 185 320, 155 280, 128 242 C 95 190, 95 125, 152 86 C 175 68, 150 28, 110 0 Z"
                  fill="url(#coastalLand)"
                  stroke="#3b5e6b"
                  strokeWidth="2"
                />

                {/* Cedar Creek River */}
                <path
                  d="M 985 340 C 890 355, 815 365, 745 385 C 670 405, 625 460, 560 515 C 485 570, 380 578, 255 568"
                  fill="none"
                  stroke="#204a5e"
                  strokeWidth="5"
                  strokeLinecap="round"
                  opacity="0.7"
                />

                {/* District Soft Regions */}
                {showDistricts &&
                  DISTRICT_ZONES.map((zone) => {
                    const info = DISTRICTS[zone.id];
                    const isFiltered = filterDistrict !== 'all' && filterDistrict !== zone.id;
                    return (
                      <g key={zone.id} opacity={isFiltered ? 0.15 : 0.9}>
                        <ellipse
                          cx={zone.cx}
                          cy={zone.cy}
                          rx={zone.rx}
                          ry={zone.ry}
                          fill={info.color}
                          fillOpacity="0.13"
                          stroke={info.color}
                          strokeOpacity="0.38"
                          strokeWidth="1.2"
                          strokeDasharray="4 4"
                        />
                        <text
                          x={zone.labelX}
                          y={zone.labelY}
                          textAnchor="middle"
                          fill={info.color}
                          fontSize="11"
                          fontWeight="600"
                          letterSpacing="0.8"
                          style={{ fontFamily: 'Plus Jakarta Sans, sans-serif' }}
                        >
                          {zone.mapLabel}
                        </text>
                      </g>
                    );
                  })}

                {/* No-Signal / Hazard Zones Layer */}
                {showSignalZones && (
                  <g>
                    <ellipse
                      cx="888"
                      cy="312"
                      rx="95"
                      ry="165"
                      fill="#c94b4b"
                      fillOpacity="0.16"
                      stroke="#e06f6f"
                      strokeWidth="1.5"
                      strokeDasharray="5 3"
                    />
                    <ellipse
                      cx="125"
                      cy="170"
                      rx="42"
                      ry="48"
                      fill="#c94b4b"
                      fillOpacity="0.16"
                      stroke="#e06f6f"
                      strokeWidth="1.2"
                      strokeDasharray="4 3"
                    />
                    <text
                      x="888"
                      y="305"
                      textAnchor="middle"
                      fill="#f09a92"
                      fontSize="11"
                      fontWeight="600"
                    >
                      VÙNG MẤT SÓNG RỪNG SÂU
                    </text>
                  </g>
                )}

                {/* US-101 Highway & Alder Transit Bus Routes */}
                {showTransit && (
                  <g>
                    {/* US 101 Coastal Highway */}
                    <path
                      d="M 338 0 L 348 165 L 365 340 L 395 490 L 420 700"
                      fill="none"
                      stroke="#728994"
                      strokeWidth="3"
                      strokeOpacity="0.55"
                    />
                    {/* Bus Line 1: Wharf <-> Downtown */}
                    <path
                      d="M 178 284 L 205 332 L 268 358 L 382 368 L 418 332 L 446 376"
                      fill="none"
                      stroke="#59a6c4"
                      strokeWidth="2"
                      strokeDasharray="5 4"
                      opacity="0.8"
                    />
                    {/* Bus Line 4: Maple & Mud <-> Downtown <-> Hillcrest Campus */}
                    <path
                      d="M 785 448 L 680 335 L 625 365 L 494 348 L 418 332 L 458 205 L 542 236"
                      fill="none"
                      stroke="#dfa045"
                      strokeWidth="2.2"
                      strokeDasharray="6 4"
                      opacity="0.85"
                    />
                    {/* Bus Line 7: Hillcrest <-> Downtown <-> Rust Flats <-> South Beach */}
                    <path
                      d="M 405 235 L 418 332 L 406 416 L 472 525 L 584 548 L 274 562"
                      fill="none"
                      stroke="#84bd98"
                      strokeWidth="2"
                      strokeDasharray="5 4"
                      opacity="0.8"
                    />
                  </g>
                )}

                {/* Active Route Line from Current POI to Selected POI */}
                {selectedPoi.id !== currentPoi.id && (
                  <line
                    x1={currentPoi.x}
                    y1={currentPoi.y}
                    x2={selectedPoi.x}
                    y2={selectedPoi.y}
                    stroke="#f6c770"
                    strokeWidth="2.4"
                    strokeDasharray="6 4"
                  />
                )}

                {/* POI Markers */}
                {visiblePois.map((poi) => {
                  const isCurrent = poi.id === currentPoiId;
                  const isSelected = poi.id === selectedPoiId;
                  const hasNpcNow = getNpcsAtLocation(npcs, poi.id, clock.hour).length > 0;
                  const fillColor = poi.isSecret
                    ? '#4fd1e8'
                    : isCurrent
                      ? '#dfa045'
                      : isSelected
                        ? '#f5efe4'
                        : DISTRICTS[poi.districtId].color;

                  return (
                    <g
                      key={poi.id}
                      onClick={() => setSelectedPoiId(poi.id)}
                      className="cursor-pointer"
                      role="button"
                      tabIndex={0}
                      aria-label={`Chọn địa điểm ${poi.name}`}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedPoiId(poi.id);
                        }
                      }}
                    >
                      {(isCurrent || isSelected) && (
                        <circle
                          cx={poi.x}
                          cy={poi.y}
                          r={isCurrent ? 14 : 12}
                          fill="none"
                          stroke={isCurrent ? '#dfa045' : '#f5efe4'}
                          strokeWidth="1.6"
                          strokeOpacity="0.8"
                        />
                      )}
                      <circle
                        cx={poi.x}
                        cy={poi.y}
                        r={isCurrent || isSelected ? 7 : 5.5}
                        fill={fillColor}
                        stroke="#091014"
                        strokeWidth="1.8"
                      />
                      {hasNpcNow && !poi.isSecret && (
                        <circle
                          cx={poi.x + 7}
                          cy={poi.y - 7}
                          r="2.8"
                          fill="#9de0b8"
                          stroke="#091014"
                          strokeWidth="1"
                        />
                      )}
                      <text
                        x={poi.x}
                        y={poi.y + 18}
                        textAnchor="middle"
                        fill={isSelected || isCurrent ? '#fff7e8' : '#b8cad0'}
                        fontSize={isSelected || isCurrent ? '11' : '9.5'}
                        fontWeight={isSelected || isCurrent ? '600' : '400'}
                        style={{
                          fontFamily: 'Plus Jakarta Sans, sans-serif',
                          paintOrder: 'stroke',
                          stroke: '#081016',
                          strokeWidth: 3,
                        }}
                      >
                        {poi.shortName}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>

          {/* Right POI Inspector & Travel Action */}
          <aside className="w-full lg:w-[330px] shrink-0 border-t lg:border-t-0 lg:border-l border-[#22323c] bg-[#101920] p-4 sm:p-5 flex flex-col justify-between gap-4 overflow-y-auto">
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between gap-2 text-xs text-[#8ea6ae]">
                  <span>{selectedDistrict.viName}</span>
                  <span
                    className={`font-mono ${
                      selectedPoi.signal === 'Mất sóng' ? 'text-[#e88276]' : 'text-[#8eb8ab]'
                    }`}
                  >
                    Sóng: {selectedPoi.signal}
                  </span>
                </div>
                <h3 className="mt-1 font-display text-lg font-semibold text-[#f5efe4]">
                  {selectedPoi.name}
                </h3>
                {selectedPoi.id === currentPoiId && (
                  <p className="mt-1 text-xs font-medium text-[#dfa045]">
                    Bạn đang đứng tại địa điểm này
                  </p>
                )}
              </div>

              <p className="text-sm leading-relaxed text-[#cfdbe0]">{selectedPoi.description}</p>

              <p className="text-xs italic text-[#9eb4bc] border-t border-[#1e2d36] pt-2.5">
                {selectedPoi.sensoryCue}
              </p>

              {/* Bus lines */}
              <div className="flex items-center gap-2 text-xs text-[#b5c7cd]">
                <Bus className="h-3.5 w-3.5 text-[#dfa045] shrink-0" />
                <span>
                  {selectedPoi.busLines.length > 0
                    ? `Alder Transit: ${selectedPoi.busLines.join(', ')}`
                    : 'Không có tuyến xe buýt chạy thẳng tới đây'}
                </span>
              </div>

              {/* NPCs currently at this POI */}
              <div className="space-y-1.5 border-t border-[#1e2d36] pt-3">
                <div className="flex items-center gap-1.5 text-xs font-medium text-[#95adb5]">
                  <Users className="h-3.5 w-3.5 text-[#8cb3a8]" />
                  <span>Nhân vật có mặt lúc này</span>
                </div>
                {selectedPresentNpcs.length > 0 ? (
                  <ul className="space-y-1.5">
                    {selectedPresentNpcs.map(({ npc, activity }) => (
                      <li
                        key={npc.id}
                        className="rounded border border-[#22323b] bg-[#0c1419] px-2.5 py-1.5 text-xs"
                      >
                        <div className="font-medium text-[#f2ece0]">{npc.name}</div>
                        <div className="text-[#8ea4ac] mt-0.5">{activity}</div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-[#799098]">
                    Không ghi nhận người quen nào ở đây vào giờ này.
                  </p>
                )}
              </div>

              {/* Travel Time & Distance Breakdown */}
              {selectedPoi.id !== currentPoiId && (
                <div className="rounded border border-[#283b46] bg-[#0c1419] p-3 space-y-2">
                  <div className="flex items-center justify-between text-xs font-medium text-[#dce6e9]">
                    <span className="flex items-center gap-1.5">
                      <Navigation className="h-3.5 w-3.5 text-[#dfa045]" />
                      Ước tính lộ trình
                    </span>
                    <span className="font-mono tabular-nums text-[#dfa045]">
                      {travelEst.distanceKm} km
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs font-mono tabular-nums text-[#a6bcc4]">
                    <div>Đi bộ: ~{travelEst.walkMinutes}p</div>
                    <div>
                      Xe buýt: {travelEst.busMinutes !== null ? `~${travelEst.busMinutes}p` : 'Không có'}
                    </div>
                  </div>
                  <div className="text-xs text-[#8eb8ab]">
                    Đề xuất: {travelEst.recommendedMode} ({travelEst.recommendedMinutes} phút · -{travelEst.staminaCost} thể lực)
                  </div>
                  {travelEst.warning && (
                    <div className="flex items-start gap-1.5 pt-1 text-xs text-[#e89d82]">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                      <span>{travelEst.warning}</span>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="pt-2 border-t border-[#1e2d36]">
              <button
                type="button"
                disabled={selectedPoi.id === currentPoiId}
                onClick={handleTravelClick}
                className="flex w-full items-center justify-center gap-2 rounded-md bg-[#dfa045] px-4 py-2.5 text-sm font-semibold text-[#11171b] transition-colors hover:bg-[#e8ae58] disabled:bg-[#23323b] disabled:text-[#7c929a] cursor-pointer whitespace-nowrap"
              >
                <MapPin className="h-4 w-4" />
                {selectedPoi.id === currentPoiId
                  ? 'Đang ở vị trí này'
                  : `Di chuyển tới ${selectedPoi.shortName}`}
              </button>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};
