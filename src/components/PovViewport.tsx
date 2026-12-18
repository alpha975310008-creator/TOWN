import React, { useState } from 'react';
import {
  CloudRain,
  CloudFog,
  Wind,
  Sun,
  Signal,
  SignalLow,
  SignalZero,
  MapPin,
  Users,
  Clock,
  Eye,
} from 'lucide-react';
import type { NpcProfile, PoiLocation, WorldClock } from '../game/types';
import { DISTRICTS } from '../game/worldData';
import { formatShortTime, getTimeSlot, WEEKDAY_NAMES } from '../game/rules';

interface PovViewportProps {
  poi: PoiLocation;
  clock: WorldClock;
  presentNpcs: Array<{ npc: NpcProfile; activity: string }>;
  onSelectNpcAction: (npc: NpcProfile) => void;
  onInspectSurroundings: () => void;
  onOpenMap: () => void;
}

export const PovViewport: React.FC<PovViewportProps> = ({
  poi,
  clock,
  presentNpcs,
  onSelectNpcAction,
  onInspectSurroundings,
  onOpenMap,
}) => {
  const [imgError, setImgError] = useState(false);
  const district = DISTRICTS[poi.districtId];
  const timeSlot = getTimeSlot(clock.hour);
  const isNight = clock.hour >= 19 || clock.hour < 6;
  const isDuskOrDawn = (clock.hour >= 17 && clock.hour < 19) || (clock.hour >= 5 && clock.hour < 7);
  const isRaining =
    clock.weather === 'Mưa phùn dai dẳng' || clock.weather === 'Mưa rào lạnh';
  const isFoggy =
    clock.weather === 'Sương mù dày đặc' || clock.weather === 'Âm u gió biển';

  const WeatherIcon =
    clock.weather === 'Quang đãng hiếm hoi'
      ? Sun
      : clock.weather === 'Sương mù dày đặc'
        ? CloudFog
        : clock.weather === 'Âm u gió biển'
          ? Wind
          : CloudRain;

  const SignalIcon =
    poi.signal === 'Mất sóng'
      ? SignalZero
      : poi.signal === 'Yếu'
        ? SignalLow
        : Signal;

  const timeTint = isNight
    ? 'rgba(7, 13, 22, 0.52)'
    : isDuskOrDawn
      ? 'rgba(32, 22, 16, 0.28)'
      : 'rgba(11, 18, 22, 0.16)';

  return (
    <section
      aria-label="Khung cảnh góc nhìn thứ nhất"
      className="relative w-full h-[176px] sm:h-[236px] lg:h-[264px] shrink-0 overflow-hidden border-b border-[#23323b] bg-[#0e161b]"
    >
      {/* Generated POV1 Illustration with CSS Fallback */}
      {!imgError ? (
        <img
          key={district.sceneImage}
          src={district.sceneImage}
          alt={`Góc nhìn thứ nhất tại ${poi.name}, ${district.viName}`}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="h-full w-full object-cover object-center transition-opacity duration-500"
        />
      ) : (
        <div
          className="h-full w-full"
          style={{
            background: `radial-gradient(circle at 70% 30%, ${district.color}44 0%, #0d161b 70%)`,
          }}
        />
      )}

      {/* Time-of-day atmospheric tint */}
      <div
        className="pointer-events-none absolute inset-0 transition-colors duration-700"
        style={{ backgroundColor: timeTint }}
      />

      {/* Live Weather CSS overlays */}
      {isRaining && (
        <div className="pointer-events-none absolute inset-0 alder-rain-overlay opacity-75" />
      )}
      {isFoggy && (
        <div
          className="pointer-events-none absolute inset-0 alder-mist-layer"
          style={{
            background:
              'linear-gradient(180deg, rgba(164,186,194,0.16) 0%, rgba(18,28,34,0.04) 55%, rgba(11,17,21,0.5) 100%)',
          }}
        />
      )}

      {/* Readability gradient along top & bottom edges */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(8,13,17,0.82) 0%, rgba(8,13,17,0.12) 34%, rgba(8,13,17,0.15) 60%, rgba(10,16,20,0.94) 100%)',
        }}
      />

      {/* Top Perimeter Strip: Location + World Clock + Signal */}
      <div className="absolute inset-x-0 top-0 z-10 flex flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-6 sm:py-2.5">
        <div className="flex items-center gap-2 min-w-0 text-xs sm:text-[13px] text-[#e8e3d9]">
          <MapPin className="h-3.5 w-3.5 text-[#dfa045] shrink-0" />
          <span className="font-semibold truncate">{poi.name}</span>
          <span className="text-[#8ea6ae] hidden sm:inline">·</span>
          <span className="text-[#b5c7cd] hidden sm:inline truncate">{district.viName}</span>
        </div>

        <div className="flex items-center gap-3 text-xs font-mono tabular-nums text-[#d8e2e6] shrink-0">
          <span className="flex items-center gap-1.5 whitespace-nowrap">
            <Clock className="h-3.5 w-3.5 text-[#dfa045]" />
            Ngày {clock.day} · {WEEKDAY_NAMES[clock.weekdayIndex % 7]}, {formatShortTime(clock)} ({timeSlot})
          </span>
          <span className="hidden md:flex items-center gap-1 text-[#b5c7cd] whitespace-nowrap">
            <WeatherIcon className="h-3.5 w-3.5 text-[#8cb3c0]" />
            {clock.weather}
          </span>
          <span
            className={`hidden sm:flex items-center gap-1 whitespace-nowrap ${
              poi.signal === 'Mất sóng' ? 'text-[#e07668]' : 'text-[#96b8ad]'
            }`}
            title={`Sóng di động: ${poi.signal}`}
          >
            <SignalIcon className="h-3.5 w-3.5" />
            {poi.signal}
          </span>
        </div>
      </div>

      {/* Bottom Diegetic Scene Presence Bar: Sensory cue + Present NPCs + Quick Look */}
      <div className="absolute inset-x-0 bottom-0 z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-2 px-4 pb-2.5 pt-3 sm:px-6 sm:pb-3">
        <div className="min-w-0 space-y-1">
          <p className="text-xs sm:text-[13px] italic text-[#d1dce0] line-clamp-1">
            {poi.sensoryCue}
          </p>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="flex items-center gap-1 text-[11px] uppercase tracking-wider text-[#9bb1b9] mr-1">
              <Users className="h-3 w-3 text-[#8cb3a8]" />
              Hiện diện:
            </span>
            {presentNpcs.length > 0 ? (
              presentNpcs.map(({ npc, activity }) => (
                <button
                  key={npc.id}
                  type="button"
                  onClick={() => onSelectNpcAction(npc)}
                  title={`${npc.name} — ${activity}`}
                  className="rounded border border-[#dfa045]/45 bg-[#121c22]/90 px-2.5 py-0.5 sm:py-1 text-xs font-medium text-[#f4ede0] transition-colors hover:border-[#dfa045] hover:bg-[#1e2c35] cursor-pointer whitespace-nowrap"
                >
                  {npc.nickname ? `${npc.name} (${npc.nickname})` : npc.name}
                </button>
              ))
            ) : (
              <span className="text-xs text-[#91a6ae]">
                Khá vắng vẻ vào khung giờ này
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onInspectSurroundings}
            className="flex items-center gap-1.5 rounded border border-[#7ea398]/40 bg-[#121c22]/90 px-3 py-1 sm:py-1.5 text-xs font-medium text-[#dce6e9] transition-colors hover:border-[#dfa045] hover:text-white cursor-pointer whitespace-nowrap"
          >
            <Eye className="h-3.5 w-3.5 text-[#8cb3a8]" />
            Quan sát kỹ
          </button>
          <button
            type="button"
            onClick={onOpenMap}
            className="hidden lg:flex items-center gap-1.5 rounded border border-[#dfa045]/55 bg-[#192329]/95 px-3 py-1.5 text-xs font-semibold text-[#f3d199] transition-colors hover:bg-[#dfa045] hover:text-[#11171b] cursor-pointer whitespace-nowrap"
          >
            <MapPin className="h-3.5 w-3.5" />
            Bản đồ
          </button>
        </div>
      </div>
    </section>
  );
};
