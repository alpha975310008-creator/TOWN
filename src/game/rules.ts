import type {
  ActionCheckResult,
  AttributeKey,
  CheckOutcomeTier,
  GameState,
  GmStateUpdates,
  NpcProfile,
  PlayerSkillState,
  PoiLocation,
  TimeSlot,
  WeatherType,
  WorldClock,
} from './types';
import { DISTRICTS, POIS, SKILLS_CATALOG } from './worldData';

export const SAVE_STORAGE_KEY = 'alder_bay_pov1_save_v1';

export const SKILL_LEVEL_BONUSES: readonly number[] = [-10, 5, 12, 20, 28, 35];
export const SKILL_LEVEL_MP_CAPS: readonly number[] = [50, 100, 200, 350, 500, 0];

export const WEEKDAY_NAMES: readonly string[] = [
  'Thứ Hai',
  'Thứ Ba',
  'Thứ Tư',
  'Thứ Năm',
  'Thứ Sáu',
  'Thứ Bảy',
  'Chủ Nhật',
];

export const WEATHER_CYCLE: readonly WeatherType[] = [
  'Mưa phùn dai dẳng',
  'Sương mù dày đặc',
  'Âm u gió biển',
  'Mưa rào lạnh',
  'Quang đãng hiếm hoi',
];

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function getSkillBonus(level: number): number {
  const safeLevel = clamp(Math.floor(level), 0, 5);
  return SKILL_LEVEL_BONUSES[safeLevel];
}

export function getSkillMpCap(level: number): number {
  const safeLevel = clamp(Math.floor(level), 0, 5);
  return SKILL_LEVEL_MP_CAPS[safeLevel];
}

export function resolveActionCheck(params: {
  actionLabel: string;
  attribute: AttributeKey;
  attributeValue: number;
  skillId?: string;
  skillLevel?: number;
  modifier?: number;
  dc: number;
}): ActionCheckResult {
  const skillLevel = clamp(params.skillLevel ?? 0, 0, 5);
  const skillBonus = getSkillBonus(skillLevel);
  const modifier = Math.round(params.modifier ?? 0);
  const total = Math.round(params.attributeValue + skillBonus + modifier);
  const margin = total - params.dc;

  let tier: CheckOutcomeTier;
  if (margin >= 15) {
    tier = 'Đại thành công';
  } else if (margin >= 5) {
    tier = 'Thành công';
  } else if (margin >= 0) {
    tier = 'Thành công kèm chi phí';
  } else if (margin >= -7) {
    tier = 'Bế tắc';
  } else if (margin >= -15) {
    tier = 'Thất bại';
  } else {
    tier = 'Thảm bại nguy hiểm';
  }

  const skillDef = params.skillId
    ? SKILLS_CATALOG.find((s) => s.id === params.skillId)
    : undefined;

  return {
    actionLabel: params.actionLabel,
    attribute: params.attribute,
    attributeValue: params.attributeValue,
    skillId: params.skillId,
    skillName: skillDef?.name,
    skillLevel,
    skillBonus,
    modifier,
    total,
    dc: params.dc,
    margin,
    tier,
  };
}

export function addSkillMastery(
  current: PlayerSkillState,
  gainedMp: number
): { next: PlayerSkillState; leveledUp: boolean } {
  if (gainedMp <= 0 || current.level >= 5) {
    return { next: { ...current }, leveledUp: false };
  }

  let level = current.level;
  let mp = current.mp + Math.round(gainedMp);
  let leveledUp = false;

  while (level < 5) {
    const cap = getSkillMpCap(level);
    if (cap > 0 && mp >= cap) {
      mp -= cap;
      level += 1;
      leveledUp = true;
    } else {
      break;
    }
  }

  if (level >= 5) {
    level = 5;
    mp = 0;
  }

  return {
    next: { id: current.id, level, mp },
    leveledUp,
  };
}

export function getTimeSlot(hour: number): TimeSlot {
  const h = ((hour % 24) + 24) % 24;
  if (h >= 5 && h < 7) return 'Sáng sớm';
  if (h >= 7 && h < 11) return 'Sáng';
  if (h >= 11 && h < 14) return 'Trưa';
  if (h >= 14 && h < 17) return 'Chiều';
  if (h >= 17 && h < 19) return 'Hoàng hôn';
  if (h >= 19 && h < 22) return 'Tối';
  return 'Đêm khuya';
}

export function formatClockLabel(clock: WorldClock): string {
  const hh = String(clock.hour).padStart(2, '0');
  const mm = String(clock.minute).padStart(2, '0');
  const weekday = WEEKDAY_NAMES[clock.weekdayIndex % 7];
  return `Ngày ${clock.day} · ${weekday}, ${hh}:${mm}`;
}

export function formatShortTime(clock: WorldClock): string {
  const hh = String(clock.hour).padStart(2, '0');
  const mm = String(clock.minute).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function advanceWorldClock(clock: WorldClock, deltaMinutes: number): {
  clock: WorldClock;
  daysAdvanced: number;
} {
  const addMins = Math.max(0, Math.round(deltaMinutes));
  const totalMinutes = clock.hour * 60 + clock.minute + addMins;
  const daysAdvanced = Math.floor(totalMinutes / 1440);
  const remMinutes = totalMinutes % 1440;
  const nextHour = Math.floor(remMinutes / 60);
  const nextMinute = remMinutes % 60;

  let nextWeather = clock.weather;
  if (daysAdvanced > 0 || (addMins >= 120 && (clock.day + nextHour) % 3 === 0)) {
    const idx = (clock.day * 2 + nextHour) % WEATHER_CYCLE.length;
    nextWeather = WEATHER_CYCLE[idx];
  }

  return {
    daysAdvanced,
    clock: {
      ...clock,
      day: clock.day + daysAdvanced,
      weekdayIndex: (clock.weekdayIndex + daysAdvanced) % 7,
      hour: nextHour,
      minute: nextMinute,
      weather: nextWeather,
    },
  };
}

export interface TravelEstimate {
  distanceKm: number;
  walkMinutes: number;
  busMinutes: number | null;
  carMinutes: number;
  recommendedMode: 'Đi bộ' | 'Xe buýt Alder Transit' | 'Đi nhờ / Lái xe';
  recommendedMinutes: number;
  staminaCost: number;
  warning: string | null;
}

export function estimateTravel(fromPoi: PoiLocation, toPoi: PoiLocation): TravelEstimate {
  if (fromPoi.id === toPoi.id) {
    return {
      distanceKm: 0,
      walkMinutes: 0,
      busMinutes: null,
      carMinutes: 0,
      recommendedMode: 'Đi bộ',
      recommendedMinutes: 0,
      staminaCost: 0,
      warning: null,
    };
  }

  const dx = toPoi.x - fromPoi.x;
  const dy = toPoi.y - fromPoi.y;
  const pixelDist = Math.hypot(dx, dy);
  // Map scale: ~1000px ~= 12 km across Alder Bay
  const distanceKm = Math.max(0.2, Math.round((pixelDist / 82) * 10) / 10);

  const walkMinutes = Math.max(3, Math.round(distanceKm * 12.5));
  const carMinutes = Math.max(2, Math.round(distanceKm * 2.4 + 2));

  const bothHaveBus = fromPoi.busLines.length > 0 && toPoi.busLines.length > 0;
  const sharedBus = fromPoi.busLines.some((l) => toPoi.busLines.includes(l));
  const busMinutes = bothHaveBus
    ? Math.max(6, Math.round(distanceKm * 3.8 + (sharedBus ? 4 : 10)))
    : null;

  let recommendedMode: TravelEstimate['recommendedMode'] = 'Đi bộ';
  let recommendedMinutes = walkMinutes;
  let staminaCost = Math.min(18, Math.max(2, Math.round(distanceKm * 2.6)));

  if (busMinutes !== null && distanceKm >= 1.4) {
    recommendedMode = 'Xe buýt Alder Transit';
    recommendedMinutes = busMinutes;
    staminaCost = Math.max(1, Math.round(distanceKm * 0.7));
  } else if (distanceKm >= 4.2) {
    recommendedMode = 'Đi nhờ / Lái xe';
    recommendedMinutes = carMinutes + 5;
    staminaCost = Math.max(4, Math.round(distanceKm * 1.4));
  }

  let warning: string | null = null;
  if (toPoi.signal === 'Mất sóng') {
    warning = 'Khu vực mất sóng điện thoại hoàn toàn — cần chuẩn bị đèn pin và định hướng cẩn thận.';
  } else if (toPoi.districtId === 'timberline' && toPoi.category === 'nature') {
    warning = 'Đường mòn rừng Cascadia trơn ướt và dễ có sương mù dày.';
  } else if (toPoi.isSecret) {
    warning = 'Điểm bí mật ngoài bản đồ công cộng — có thể gặp rủi ro an ninh.';
  }

  return {
    distanceKm,
    walkMinutes,
    busMinutes,
    carMinutes,
    recommendedMode,
    recommendedMinutes,
    staminaCost,
    warning,
  };
}

export function getPoiById(poiId: string): PoiLocation {
  return POIS.find((p) => p.id === poiId) ?? POIS[0];
}

export function getNpcsAtLocation(
  npcs: Record<string, NpcProfile>,
  poiId: string,
  hour: number
): Array<{ npc: NpcProfile; activity: string }> {
  const h = ((hour % 24) + 24) % 24;
  const present: Array<{ npc: NpcProfile; activity: string }> = [];

  for (const npc of Object.values(npcs)) {
    const slot = npc.schedule.find((s) => {
      if (s.startHour <= s.endHour) {
        return h >= s.startHour && h < s.endHour;
      }
      return h >= s.startHour || h < s.endHour;
    });
    if (slot && slot.poiId === poiId) {
      present.push({ npc, activity: slot.activity });
    }
  }
  return present;
}

export function applyStateUpdates(
  state: GameState,
  updates?: GmStateUpdates
): { nextState: GameState; deltaLabels: string[] } {
  if (!updates) {
    return { nextState: state, deltaLabels: [] };
  }

  const deltaLabels: string[] = [];
  let nextClock = state.clock;
  let nextCash = state.player.cash;
  let nextBank = state.player.bank;
  let nextStamina = state.player.stamina;
  let nextHealth = state.player.healthStatus;
  let nextPoiId = state.currentPoiId;
  let nextDiscovered = [...state.discoveredPoiIds];
  let nextInventory = state.player.inventory.map((i) => ({ ...i }));
  const nextSkills: Record<string, PlayerSkillState> = {};
  for (const [k, v] of Object.entries(state.player.skills)) {
    nextSkills[k] = { ...v };
  }
  const nextNpcs: Record<string, NpcProfile> = {};
  for (const [k, v] of Object.entries(state.npcs)) {
    nextNpcs[k] = {
      ...v,
      bond: { ...v.bond },
      romance: v.romance ? { ...v.romance } : undefined,
    };
  }
  let nextJournal = state.journal.map((j) => ({ ...j }));
  let nextGoal = state.player.activeGoal;

  if (typeof updates.timeElapsedMinutes === 'number' && updates.timeElapsedMinutes > 0) {
    const res = advanceWorldClock(nextClock, updates.timeElapsedMinutes);
    nextClock = res.clock;
    deltaLabels.push(`+${Math.round(updates.timeElapsedMinutes)} phút`);
    if (res.daysAdvanced > 0) {
      // Natural daily living expense if crossing days
      const dailyCost = res.daysAdvanced * 12;
      nextCash = Math.max(0, nextCash - dailyCost);
      deltaLabels.push(`Chi phí sinh hoạt -$${dailyCost}`);
    }
  }

  if (updates.weatherShift) {
    nextClock = { ...nextClock, weather: updates.weatherShift };
  }

  if (typeof updates.moneyCashDelta === 'number' && updates.moneyCashDelta !== 0) {
    const delta = Math.round(updates.moneyCashDelta);
    nextCash = Math.max(0, nextCash + delta);
    deltaLabels.push(delta > 0 ? `+$${delta} tiền mặt` : `-$${Math.abs(delta)} tiền mặt`);
  }

  if (typeof updates.moneyBankDelta === 'number' && updates.moneyBankDelta !== 0) {
    const delta = Math.round(updates.moneyBankDelta);
    nextBank = Math.max(0, nextBank + delta);
    deltaLabels.push(delta > 0 ? `+$${delta} ngân hàng` : `-$${Math.abs(delta)} ngân hàng`);
  }

  if (typeof updates.staminaDelta === 'number' && updates.staminaDelta !== 0) {
    const delta = Math.round(updates.staminaDelta);
    nextStamina = clamp(nextStamina + delta, 0, 100);
    deltaLabels.push(delta > 0 ? `+${delta} Thể lực` : `${delta} Thể lực`);
  }

  if (updates.healthStatus && updates.healthStatus !== nextHealth) {
    nextHealth = updates.healthStatus;
    deltaLabels.push(`Sức khỏe: ${nextHealth}`);
  }

  if (updates.moveToPoiId && POIS.some((p) => p.id === updates.moveToPoiId)) {
    nextPoiId = updates.moveToPoiId;
    if (!nextDiscovered.includes(nextPoiId)) {
      nextDiscovered.push(nextPoiId);
    }
    const dest = getPoiById(nextPoiId);
    deltaLabels.push(`Đến ${dest.shortName}`);
  }

  if (Array.isArray(updates.skillMpGains)) {
    for (const gain of updates.skillMpGains) {
      const existing = nextSkills[gain.skillId];
      if (!existing || gain.mp <= 0) continue;
      // Anti-grind cap per single turn
      const cappedMp = clamp(Math.round(gain.mp), 1, 35);
      const { next, leveledUp } = addSkillMastery(existing, cappedMp);
      nextSkills[gain.skillId] = next;
      const def = SKILLS_CATALOG.find((s) => s.id === gain.skillId);
      if (def) {
        deltaLabels.push(
          leveledUp
            ? `${def.name} thăng cấp Lv.${next.level}!`
            : `+${cappedMp} MP ${def.name}`
        );
      }
    }
  }

  if (Array.isArray(updates.npcUpdates)) {
    for (const nu of updates.npcUpdates) {
      const target = nextNpcs[nu.npcId];
      if (!target) continue;
      if (nu.metPlayer) target.metPlayer = true;
      if (nu.secretUnlocked) target.secretUnlocked = true;

      if (nu.cmpDelta) target.bond.CMP = clamp(target.bond.CMP + nu.cmpDelta, 0, 100);
      if (nu.trstDelta) target.bond.TRST = clamp(target.bond.TRST + nu.trstDelta, 0, 100);
      if (nu.rspDelta) target.bond.RSP = clamp(target.bond.RSP + nu.rspDelta, 0, 100);
      if (nu.famDelta) target.bond.FAM = clamp(target.bond.FAM + nu.famDelta, 0, 100);
      if (nu.loyDelta) target.bond.LOY = clamp(target.bond.LOY + nu.loyDelta, 0, 100);
      if (nu.specialDelta) {
        target.bond.specialValue = clamp(target.bond.specialValue + nu.specialDelta, 0, 100);
      }

      if (target.romance) {
        if (nu.romDelta) target.romance.ROM = clamp(target.romance.ROM + nu.romDelta, 0, 100);
        if (nu.attDelta) target.romance.ATT = clamp(target.romance.ATT + nu.attDelta, 0, 100);
        if (nu.vulDelta) target.romance.VUL = clamp(target.romance.VUL + nu.vulDelta, 0, 100);
        if (nu.inhDelta) target.romance.INH = clamp(target.romance.INH + nu.inhDelta, 0, 100);
        if (nu.frcDelta) target.romance.FRC = clamp(target.romance.FRC + nu.frcDelta, 0, 100);
      }

      const bondShift = (nu.trstDelta ?? 0) + (nu.cmpDelta ?? 0) + (nu.romDelta ?? 0);
      if (bondShift > 0) {
        deltaLabels.push(`Quan hệ với ${target.name} sâu sắc hơn`);
      } else if (bondShift < 0) {
        deltaLabels.push(`Căng thẳng với ${target.name} tăng lên`);
      }
    }
  }

  if (Array.isArray(updates.addItems)) {
    for (const item of updates.addItems) {
      const existing = nextInventory.find((i) => i.id === item.id);
      if (existing) {
        existing.quantity += Math.max(1, item.quantity);
      } else {
        nextInventory.push({ ...item, quantity: Math.max(1, item.quantity) });
      }
      deltaLabels.push(`Nhận vật phẩm: ${item.name}`);
    }
  }

  if (Array.isArray(updates.removeItemIds)) {
    for (const id of updates.removeItemIds) {
      const idx = nextInventory.findIndex((i) => i.id === id);
      if (idx >= 0) {
        const removed = nextInventory[idx];
        if (removed.quantity > 1) {
          removed.quantity -= 1;
        } else {
          nextInventory.splice(idx, 1);
        }
        deltaLabels.push(`Đã dùng: ${removed.name}`);
      }
    }
  }

  if (updates.journalUpdate) {
    const ju = updates.journalUpdate;
    const idx = nextJournal.findIndex((j) => j.id === ju.id);
    if (idx >= 0) {
      nextJournal[idx] = { ...ju };
    } else {
      nextJournal.unshift({ ...ju });
    }
    deltaLabels.push(`Sổ tay: ${ju.title}`);
  }

  if (updates.activeGoal && updates.activeGoal.trim()) {
    nextGoal = updates.activeGoal.trim();
  }

  return {
    deltaLabels,
    nextState: {
      ...state,
      clock: nextClock,
      currentPoiId: nextPoiId,
      discoveredPoiIds: nextDiscovered,
      npcs: nextNpcs,
      journal: nextJournal,
      player: {
        ...state.player,
        cash: nextCash,
        bank: nextBank,
        stamina: nextStamina,
        healthStatus: nextHealth,
        skills: nextSkills,
        inventory: nextInventory,
        activeGoal: nextGoal,
      },
    },
  };
}

export interface LocalCommandResult {
  handled: boolean;
  outputText?: string;
  nextState?: GameState;
  openMap?: boolean;
  triggerSave?: boolean;
}

export function parseSlashCommand(rawInput: string, state: GameState): LocalCommandResult {
  const trimmed = rawInput.trim();
  if (!trimmed.startsWith('/')) {
    return { handled: false };
  }

  const [cmdRaw, ...rest] = trimmed.split(/\s+/);
  const cmd = cmdRaw.toLowerCase();
  const arg = rest.join(' ').trim();
  const poi = getPoiById(state.currentPoiId);
  const district = DISTRICTS[poi.districtId];

  if (cmd === '/status') {
    const a = state.player.attributes;
    const lines = [
      `[HỒ SƠ NHÂN VẬT — ${state.player.name.toUpperCase()}]`,
      `Vị trí: ${poi.name} (${district.viName})`,
      `Thời gian: ${formatClockLabel(state.clock)} (${getTimeSlot(state.clock.hour)}) · ${state.clock.weather}`,
      `Sức khỏe: ${state.player.healthStatus} · Thể lực: ${state.player.stamina}/100`,
      `Tài chính: $${state.player.cash} tiền mặt · $${state.player.bank} ngân hàng Pacific Coast`,
      `Chỉ số gốc: PHY ${a.PHY} · INT ${a.INT} · PER ${a.PER} · CHA ${a.CHA} · WIL ${a.WIL}`,
      `Mục tiêu hiện tại: ${state.player.activeGoal}`,
    ];
    return { handled: true, outputText: lines.join('\n') };
  }

  if (cmd === '/skills') {
    const trained = SKILLS_CATALOG.filter((def) => {
      const s = state.player.skills[def.id];
      return s && (s.level > 0 || s.mp > 0);
    });
    const lines = ['[BẢNG KỸ NĂNG THÀNH THẠO]'];
    for (const def of trained) {
      const s = state.player.skills[def.id];
      const cap = getSkillMpCap(s.level);
      const bonus = getSkillBonus(s.level);
      const progress = s.level >= 5 ? 'MAX' : `${s.mp}/${cap} MP`;
      lines.push(`• ${def.name}: Lv.${s.level} (${bonus >= 0 ? `+${bonus}` : bonus}) — ${progress}`);
    }
    lines.push(`(Tổng ${SKILLS_CATALOG.length} kỹ năng, xem toàn bộ ở thẻ Kỹ năng bên phải)`);
    return { handled: true, outputText: lines.join('\n') };
  }

  if (cmd === '/gm_npc') {
    const allNpcs = Object.values(state.npcs);
    if (!arg) {
      const present = getNpcsAtLocation(state.npcs, state.currentPoiId, state.clock.hour);
      const names =
        present.length > 0
          ? present.map((p) => `${p.npc.name} (${p.activity})`).join('\n• ')
          : 'Hiện không có nhân vật nổi bật nào ngay tại đây.';
      return {
        handled: true,
        outputText: `[GM INSPECTOR — NHÂN VẬT TẠI ${poi.shortName.toUpperCase()}]\n• ${names}\nGõ "/gm_npc [tên]" để xem hồ sơ chi tiết (ví dụ: /gm_npc Claire).`,
      };
    }

    const q = arg.toLowerCase();
    const matched = allNpcs.find(
      (n) =>
        n.name.toLowerCase().includes(q) ||
        (n.nickname && n.nickname.toLowerCase().includes(q))
    );

    if (!matched) {
      return {
        handled: true,
        outputText: `[GM INSPECTOR] Không tìm thấy nhân vật khớp với "${arg}". Hãy thử: Claire, Sloane, Juni, Leo, Marge, Ethan, Nadia, Victoria...`,
      };
    }

    const b = matched.bond;
    const lines = [
      `[GM INSPECTOR — ${matched.name.toUpperCase()} (${matched.age}t · ${matched.role})]`,
      `Trạng thái: ${matched.metPlayer ? 'Đã quen biết' : 'Chưa tiếp xúc trực tiếp'} · Khu vực: ${DISTRICTS[matched.districtId].viName}`,
      `Bond: CMP ${b.CMP} · TRST ${b.TRST} · RSP ${b.RSP} · FAM ${b.FAM} · LOY ${b.LOY} · ${b.specialLabel}: ${b.specialValue}`,
    ];
    if (matched.romance) {
      const r = matched.romance;
      lines.push(
        `Tình cảm: ROM ${r.ROM} · ATT ${r.ATT} · VUL ${r.VUL} · INH ${r.INH} · FRC ${r.FRC}`
      );
    }
    lines.push(`Dấu hiệu vi mô: ${matched.microTell}`);
    lines.push(`Bí mật (${matched.secretUnlocked ? 'Đã hé lộ' : 'Còn ẩn'}): ${matched.hiddenSecret}`);

    return { handled: true, outputText: lines.join('\n') };
  }

  if (cmd === '/skip') {
    const match = arg.match(/(\d+)\s*(h|giờ|m|phút|d|ngày)?/i);
    let minutes = 120;
    if (match) {
      const num = clamp(parseInt(match[1], 10), 1, 72);
      const unit = (match[2] || 'h').toLowerCase();
      if (unit === 'm' || unit === 'phút') {
        minutes = num;
      } else if (unit === 'd' || unit === 'ngày') {
        minutes = Math.min(num, 3) * 1440;
      } else {
        minutes = num * 60;
      }
    }

    const isAtHome = state.currentPoiId === state.player.homePoiId;
    const staminaGain = isAtHome ? Math.min(45, Math.round(minutes / 10)) : Math.min(18, Math.round(minutes / 20));
    const { nextState, deltaLabels } = applyStateUpdates(state, {
      timeElapsedMinutes: minutes,
      staminaDelta: staminaGain,
    });

    return {
      handled: true,
      nextState,
      outputText: `[TUA THỜI GIAN] Đã trôi qua ${minutes >= 60 ? `${(minutes / 60).toFixed(minutes % 60 === 0 ? 0 : 1)} giờ` : `${minutes} phút`}. Hiện tại là ${formatClockLabel(nextState.clock)} (${nextState.clock.weather}). ${deltaLabels.join(' · ')}`,
    };
  }

  if (cmd === '/map') {
    return {
      handled: true,
      openMap: true,
      outputText: '[BẢN ĐỒ] Đang mở bản đồ tương tác Thị trấn Vịnh Alder.',
    };
  }

  if (cmd === '/save') {
    return {
      handled: true,
      triggerSave: true,
      outputText: `[LƯU TRÒ CHƠI] Đã lưu tiến trình của ${state.player.name} vào bộ nhớ trình duyệt (${formatClockLabel(state.clock)}).`,
    };
  }

  if (cmd === '/help') {
    return {
      handled: true,
      outputText: [
        '[LỆNH HỖ TRỢ NHANH]',
        '• /status — Xem hồ sơ chỉ số, tài chính và thời gian hiện tại',
        '• /skills — Xem danh sách kỹ năng và thanh thành thạo MP',
        '• /gm_npc [tên] — Soi chỉ số Bond/Tình cảm và bí mật của NPC',
        '• /skip [số]h — Tua nhanh thời gian (ví dụ: /skip 2h hoặc /skip 30m)',
        '• /map — Mở bản đồ tương tác Vịnh Alder để xem tuyến xe buýt & di chuyển',
        '• /save — Lưu ngay tiến trình hiện tại',
      ].join('\n'),
    };
  }

  return {
    handled: true,
    outputText: `Lệnh "${cmd}" chưa được hỗ trợ. Gõ /help để xem các lệnh nhanh.`,
  };
}

export function saveGameStateToStorage(state: GameState): GameState {
  const stamped: GameState = {
    ...state,
    lastSavedAt: new Date().toISOString(),
  };
  try {
    localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(stamped));
  } catch {
    // Ignore storage quota errors gracefully
  }
  return stamped;
}

export function loadGameStateFromStorage(): GameState | null {
  try {
    const raw = localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GameState;
    if (!parsed || !parsed.player || !parsed.clock || !parsed.currentPoiId) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function clearSavedGameState(): void {
  try {
    localStorage.removeItem(SAVE_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}
