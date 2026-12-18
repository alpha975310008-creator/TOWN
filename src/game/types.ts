export type GameScreenState = 'title' | 'playing' | 'paused';

export type AttributeKey = 'PHY' | 'INT' | 'PER' | 'CHA' | 'WIL';

export interface PlayerAttributes {
  PHY: number;
  INT: number;
  PER: number;
  CHA: number;
  WIL: number;
}

export type SkillCategory =
  | 'life'
  | 'academic'
  | 'social'
  | 'survival'
  | 'streetwise';

export interface SkillDefinition {
  id: string;
  name: string;
  category: SkillCategory;
  primaryAttr: AttributeKey;
  description: string;
}

export interface PlayerSkillState {
  id: string;
  level: number; // 0 to 5
  mp: number; // mastery points toward next level
}

export type HealthStatus = 'Khỏe mạnh' | 'Xước xát' | 'Mệt mỏi' | 'Trọng thương';

export interface InventoryItem {
  id: string;
  name: string;
  quantity: number;
  category: 'gear' | 'food' | 'document' | 'key';
  description: string;
}

export interface PlayerProfile {
  name: string;
  age: number;
  gender: string;
  appearance: string;
  personality: string;
  originNote: string;
  homePoiId: string;
  attributes: PlayerAttributes;
  skills: Record<string, PlayerSkillState>;
  healthStatus: HealthStatus;
  stamina: number; // 0 to 100
  cash: number; // USD
  bank: number; // USD
  inventory: InventoryItem[];
  activeGoal: string;
}

export type TimeSlot = 'Sáng sớm' | 'Sáng' | 'Trưa' | 'Chiều' | 'Hoàng hôn' | 'Tối' | 'Đêm khuya';

export type WeatherType =
  | 'Mưa phùn dai dẳng'
  | 'Sương mù dày đặc'
  | 'Âm u gió biển'
  | 'Mưa rào lạnh'
  | 'Quang đãng hiếm hoi';

export interface WorldClock {
  day: number; // 1..365
  weekdayIndex: number; // 0 = Thứ Hai .. 6 = Chủ Nhật
  hour: number; // 0..23
  minute: number; // 0..59
  season: 'Thu' | 'Đông' | 'Xuân' | 'Hạ';
  weather: WeatherType;
}

export type DistrictId =
  | 'maple_mud'
  | 'old_wharf'
  | 'downtown'
  | 'hillcrest'
  | 'timberline'
  | 'cliffside'
  | 'rust_flats';

export interface DistrictInfo {
  id: DistrictId;
  name: string;
  viName: string;
  color: string;
  description: string;
  signalStrength: 'Tốt' | 'Trung bình' | 'Yếu' | 'Mất sóng';
  sceneImage: string;
  vibe: string;
}

export type PoiCategory =
  | 'home'
  | 'civic'
  | 'campus'
  | 'commerce'
  | 'nature'
  | 'industry'
  | 'secret';

export interface PoiLocation {
  id: string;
  name: string;
  shortName: string;
  districtId: DistrictId;
  x: number; // Map SVG coordinate (0..1000)
  y: number; // Map SVG coordinate (0..700)
  category: PoiCategory;
  isSecret?: boolean;
  busLines: string[];
  signal: 'Tốt' | 'Trung bình' | 'Yếu' | 'Mất sóng';
  description: string;
  sensoryCue: string;
  ambientTags: string[];
}

export interface NpcScheduleSlot {
  startHour: number;
  endHour: number;
  poiId: string;
  activity: string;
}

export interface NpcBondStats {
  CMP: number; // Companionship 0..100
  TRST: number; // Trust 0..100
  RSP: number; // Respect 0..100
  FAM: number; // Familiarity 0..100
  LOY: number; // Loyalty 0..100
  specialLabel: string;
  specialValue: number; // 0..100
}

export interface NpcRomanceStats {
  ROM: number; // Romantic affection 0..100
  ATT: number; // Attraction / chemistry 0..100
  VUL: number; // Emotional vulnerability 0..100
  INH: number; // Inhibition / guardedness 0..100 (higher = more guarded)
  FRC: number; // Friction / unresolved tension 0..100
}

export interface NpcProfile {
  id: string;
  name: string;
  nickname?: string;
  age: number;
  gender: 'Nam' | 'Nữ';
  role: string;
  districtId: DistrictId;
  relationshipTag: string;
  canRomance: boolean;
  appearance: string;
  surfacePersonality: string;
  microTell: string;
  innerTension: string;
  knownLore: string;
  hiddenSecret: string;
  secretUnlocked: boolean;
  metPlayer: boolean;
  bond: NpcBondStats;
  romance?: NpcRomanceStats;
  schedule: NpcScheduleSlot[];
}

export type CheckOutcomeTier =
  | 'Đại thành công'
  | 'Thành công'
  | 'Thành công kèm chi phí'
  | 'Bế tắc'
  | 'Thất bại'
  | 'Thảm bại nguy hiểm';

export interface ActionCheckResult {
  actionLabel: string;
  attribute: AttributeKey;
  attributeValue: number;
  skillId?: string;
  skillName?: string;
  skillLevel: number;
  skillBonus: number;
  modifier: number;
  total: number;
  dc: number;
  margin: number;
  tier: CheckOutcomeTier;
}

export type FeedEntryKind = 'narrative' | 'player' | 'system' | 'travel' | 'command';

export interface StoryFeedEntry {
  id: string;
  kind: FeedEntryKind;
  timestampLabel: string;
  locationName: string;
  content: string;
  checkResult?: ActionCheckResult;
  deltas?: string[];
  npcMentions?: string[];
}

export interface SuggestedAction {
  label: string;
  actionText: string;
  skillHint?: string;
}

export interface JournalLead {
  id: string;
  title: string;
  category: 'Gia đình' | 'Thị trấn' | 'Bí ẩn' | 'Đại học';
  status: 'Đang mở' | 'Cập nhật' | 'Đã rõ';
  summary: string;
}

export interface GameState {
  version: number;
  turnCount: number;
  player: PlayerProfile;
  clock: WorldClock;
  currentPoiId: string;
  discoveredPoiIds: string[];
  revealSecretsOnMap: boolean;
  npcs: Record<string, NpcProfile>;
  feed: StoryFeedEntry[];
  suggestedActions: SuggestedAction[];
  journal: JournalLead[];
  lastSavedAt: string | null;
}

export interface GmStateUpdates {
  timeElapsedMinutes?: number;
  moneyCashDelta?: number;
  moneyBankDelta?: number;
  staminaDelta?: number;
  healthStatus?: HealthStatus;
  moveToPoiId?: string;
  weatherShift?: WeatherType;
  skillMpGains?: Array<{ skillId: string; mp: number; reason?: string }>;
  npcUpdates?: Array<{
    npcId: string;
    metPlayer?: boolean;
    secretUnlocked?: boolean;
    cmpDelta?: number;
    trstDelta?: number;
    rspDelta?: number;
    famDelta?: number;
    loyDelta?: number;
    specialDelta?: number;
    romDelta?: number;
    attDelta?: number;
    vulDelta?: number;
    inhDelta?: number;
    frcDelta?: number;
  }>;
  addItems?: Array<{
    id: string;
    name: string;
    quantity: number;
    category: 'gear' | 'food' | 'document' | 'key';
    description: string;
  }>;
  removeItemIds?: string[];
  journalUpdate?: {
    id: string;
    title: string;
    category: 'Gia đình' | 'Thị trấn' | 'Bí ẩn' | 'Đại học';
    status: 'Đang mở' | 'Cập nhật' | 'Đã rõ';
    summary: string;
  };
  activeGoal?: string;
}

export interface GmTurnResponse {
  narrative: string;
  suggestedActions: SuggestedAction[];
  checkPerformed?: {
    actionLabel: string;
    attribute: AttributeKey;
    skillId?: string;
    modifier: number;
    dc: number;
  } | null;
  stateUpdates?: GmStateUpdates;
}
