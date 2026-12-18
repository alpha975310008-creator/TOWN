import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addSkillMastery,
  advanceWorldClock,
  applyStateUpdates,
  estimateTravel,
  getNpcsAtLocation,
  getSkillBonus,
  parseSlashCommand,
  resolveActionCheck,
} from './rules.ts';
import { createInitialGameState, POIS } from './worldData.ts';

test('resolveActionCheck classifies all 6 outcome tiers accurately', () => {
  // Stat 60 + Lv2 (+12) + mod 0 = 72
  const crit = resolveActionCheck({
    actionLabel: 'Đọc vị cảm xúc',
    attribute: 'PER',
    attributeValue: 60,
    skillId: 'empathy_listening',
    skillLevel: 2,
    dc: 55, // margin +17
  });
  assert.equal(crit.total, 72);
  assert.equal(crit.tier, 'Đại thành công');

  const success = resolveActionCheck({
    actionLabel: 'Thương lượng',
    attribute: 'CHA',
    attributeValue: 50,
    skillLevel: 1, // +5 -> 55
    dc: 50, // margin +5
  });
  assert.equal(success.tier, 'Thành công');

  const cost = resolveActionCheck({
    actionLabel: 'Vượt hàng rào',
    attribute: 'PHY',
    attributeValue: 55,
    skillLevel: 0, // -10 -> 45
    dc: 45, // margin 0
  });
  assert.equal(cost.tier, 'Thành công kèm chi phí');

  const stalemate = resolveActionCheck({
    actionLabel: 'Dò hỏi',
    attribute: 'CHA',
    attributeValue: 46,
    skillLevel: 0, // -10 -> 36
    dc: 42, // margin -6
  });
  assert.equal(stalemate.tier, 'Bế tắc');

  const fail = resolveActionCheck({
    actionLabel: 'Bẻ khóa',
    attribute: 'INT',
    attributeValue: 50,
    skillLevel: 0, // -10 -> 40
    dc: 52, // margin -12
  });
  assert.equal(fail.tier, 'Thất bại');

  const disaster = resolveActionCheck({
    actionLabel: 'Leo vách đá ướt',
    attribute: 'PHY',
    attributeValue: 40,
    skillLevel: 0, // -10 -> 30
    dc: 55, // margin -25
  });
  assert.equal(disaster.tier, 'Thảm bại nguy hiểm');
});

test('getSkillBonus and addSkillMastery progress through Lv0-Lv5 caps correctly', () => {
  assert.equal(getSkillBonus(0), -10);
  assert.equal(getSkillBonus(2), 12);
  assert.equal(getSkillBonus(5), 35);

  const lv0 = { id: 'stealth', level: 0, mp: 35 };
  const promoted = addSkillMastery(lv0, 25); // 60 >= 50 -> Lv1, 10 MP
  assert.equal(promoted.leveledUp, true);
  assert.equal(promoted.next.level, 1);
  assert.equal(promoted.next.mp, 10);

  const maxed = addSkillMastery({ id: 'cooking', level: 5, mp: 0 }, 40);
  assert.equal(maxed.leveledUp, false);
  assert.equal(maxed.next.level, 5);
  assert.equal(maxed.next.mp, 0);
});

test('advanceWorldClock rolls over hours, weekdays, and days cleanly', () => {
  const start = {
    day: 1,
    weekdayIndex: 0,
    hour: 22,
    minute: 45,
    season: 'Thu' as const,
    weather: 'Mưa phùn dai dẳng' as const,
  };
  const res = advanceWorldClock(start, 150); // +2h30m -> 01:15 next day
  assert.equal(res.daysAdvanced, 1);
  assert.equal(res.clock.day, 2);
  assert.equal(res.clock.weekdayIndex, 1);
  assert.equal(res.clock.hour, 1);
  assert.equal(res.clock.minute, 15);
});

test('estimateTravel calculates distance, bus option, and secret/no-signal warnings', () => {
  const home = POIS.find((p) => p.id === 'holloway_house')!;
  const campus = POIS.find((p) => p.id === 'absu_main_quad')!;
  const secretCave = POIS.find((p) => p.id === 'secret_ghostcap_grove')!;

  const toCampus = estimateTravel(home, campus);
  assert.ok(toCampus.distanceKm > 0);
  assert.ok(toCampus.busMinutes !== null);
  assert.equal(toCampus.recommendedMode, 'Xe buýt Alder Transit');

  const toSecret = estimateTravel(home, secretCave);
  assert.equal(toSecret.busMinutes, null);
  assert.ok(toSecret.warning && toSecret.warning.includes('mất sóng'));
});

test('getNpcsAtLocation returns schedule-accurate NPCs at morning Holloway House', () => {
  const state = createInitialGameState();
  const morningPresent = getNpcsAtLocation(state.npcs, 'holloway_house', 7);
  const names = morningPresent.map((x) => x.npc.name);
  assert.ok(names.includes('Claire Holloway'));
  assert.ok(names.includes('Sloane Holloway'));
});

test('parseSlashCommand handles /status, /skills, /gm_npc, and /skip deterministically', () => {
  const state = createInitialGameState();

  const statusRes = parseSlashCommand('/status', state);
  assert.equal(statusRes.handled, true);
  assert.ok(statusRes.outputText?.includes('PHY 55'));

  const skillRes = parseSlashCommand('/skills', state);
  assert.equal(skillRes.handled, true);
  assert.ok(skillRes.outputText?.includes('Nấu Ăn & Dinh Dưỡng'));

  const npcRes = parseSlashCommand('/gm_npc Juni', state);
  assert.equal(npcRes.handled, true);
  assert.ok(npcRes.outputText?.includes('JUNIPER FINCH'));

  const skipRes = parseSlashCommand('/skip 2h', state);
  assert.equal(skipRes.handled, true);
  assert.ok(skipRes.nextState);
  assert.equal(skipRes.nextState?.clock.hour, 9);
  assert.equal(skipRes.nextState?.clock.minute, 15);
});

test('applyStateUpdates clamps stats, updates money, inventory, and NPC relationships', () => {
  const state = createInitialGameState();
  const { nextState, deltaLabels } = applyStateUpdates(state, {
    timeElapsedMinutes: 45,
    moneyCashDelta: -15,
    staminaDelta: -10,
    moveToPoiId: 'salty_pine_diner',
    skillMpGains: [{ skillId: 'empathy_listening', mp: 20 }],
    npcUpdates: [{ npcId: 'marge_callahan', trstDelta: 8, cmpDelta: 5 }],
  });

  assert.equal(nextState.player.cash, 70);
  assert.equal(nextState.player.stamina, 78);
  assert.equal(nextState.currentPoiId, 'salty_pine_diner');
  assert.equal(nextState.player.skills.empathy_listening.mp, 80);
  assert.equal(nextState.npcs.marge_callahan.bond.TRST, 68);
  assert.ok(deltaLabels.length >= 4);
});
