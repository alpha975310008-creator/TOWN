import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Map, Menu, Play, RotateCcw, Save, Home } from 'lucide-react';
import type {
  GameScreenState,
  GameState,
  GmTurnResponse,
  NpcProfile,
  StoryFeedEntry,
} from './game/types';
import {
  applyStateUpdates,
  clearSavedGameState,
  estimateTravel,
  formatClockLabel,
  getNpcsAtLocation,
  getPoiById,
  loadGameStateFromStorage,
  parseSlashCommand,
  resolveActionCheck,
  saveGameStateToStorage,
} from './game/rules';
import {
  createInitialGameState,
  DISTRICTS,
  POIS,
  type CharacterSetupOptions,
} from './game/worldData';
import { TitleScreen } from './components/TitleScreen';
import { PovViewport } from './components/PovViewport';
import { NarrativeFeed } from './components/NarrativeFeed';
import { ActionComposer } from './components/ActionComposer';
import { SidePanel } from './components/SidePanel';
import { AlderBayMapModal } from './components/AlderBayMapModal';

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export default function App() {
  const [savedSnapshot, setSavedSnapshot] = useState<GameState | null>(() =>
    loadGameStateFromStorage()
  );

  const shouldAutostart = useMemo(() => {
    if (typeof window === 'undefined') return false;
    const params = new URLSearchParams(window.location.search);
    return params.get('autostart') === '1';
  }, []);

  const [screen, setScreen] = useState<GameScreenState>(() =>
    shouldAutostart ? 'playing' : 'title'
  );
  const [gameState, setGameState] = useState<GameState>(() => {
    if (shouldAutostart) {
      return loadGameStateFromStorage() ?? createInitialGameState();
    }
    return createInitialGameState();
  });

  const [showMap, setShowMap] = useState(false);
  const [showMobileDrawer, setShowMobileDrawer] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [lastSubmittedAction, setLastSubmittedAction] = useState<string | null>(null);
  const [saveToast, setSaveToast] = useState<string | null>(null);

  // Sync game state machine to document.body.dataset.state
  useEffect(() => {
    document.body.dataset.state = screen;
  }, [screen]);

  // Escape key toggles pause or closes open modals
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (showMap) {
        setShowMap(false);
        return;
      }
      if (showMobileDrawer) {
        setShowMobileDrawer(false);
        return;
      }
      if (screen === 'playing') {
        setScreen('paused');
      } else if (screen === 'paused') {
        setScreen('playing');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen, showMap, showMobileDrawer]);

  const flashToast = useCallback((msg: string) => {
    setSaveToast(msg);
    window.setTimeout(() => {
      setSaveToast((curr) => (curr === msg ? null : curr));
    }, 2400);
  }, []);

  const persistState = useCallback((next: GameState, announce = false) => {
    const saved = saveGameStateToStorage(next);
    setGameState(saved);
    setSavedSnapshot(saved);
    if (announce) {
      flashToast('Đã lưu tiến trình');
    }
  }, [flashToast]);

  const handleStartNew = useCallback(
    (setup?: CharacterSetupOptions) => {
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      const fresh = createInitialGameState(setup);
      const saved = saveGameStateToStorage(fresh);
      setGameState(saved);
      setSavedSnapshot(saved);
      setErrorMessage(null);
      setShowMap(false);
      setScreen('playing');
    },
    []
  );

  const handleContinue = useCallback(() => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    const loaded = loadGameStateFromStorage();
    if (loaded) {
      setGameState(loaded);
      setSavedSnapshot(loaded);
    }
    setErrorMessage(null);
    setScreen('playing');
  }, []);

  const currentPoi = useMemo(
    () => getPoiById(gameState.currentPoiId),
    [gameState.currentPoiId]
  );

  const presentNpcs = useMemo(
    () => getNpcsAtLocation(gameState.npcs, gameState.currentPoiId, gameState.clock.hour),
    [gameState.npcs, gameState.currentPoiId, gameState.clock.hour]
  );

  const handleTravelTo = useCallback(
    (destPoiId: string) => {
      const fromPoi = getPoiById(gameState.currentPoiId);
      const toPoi = getPoiById(destPoiId);
      if (fromPoi.id === toPoi.id) return;

      const est = estimateTravel(fromPoi, toPoi);
      const { nextState, deltaLabels } = applyStateUpdates(gameState, {
        timeElapsedMinutes: est.recommendedMinutes,
        staminaDelta: -est.staminaCost,
        moveToPoiId: destPoiId,
      });

      const destNpcs = getNpcsAtLocation(nextState.npcs, destPoiId, nextState.clock.hour);
      const npcLine =
        destNpcs.length > 0
          ? `Quanh đây có mặt: ${destNpcs.map((p) => `${p.npc.name} (${p.activity})`).join('; ')}.`
          : 'Khu vực này lúc này khá yên tĩnh, chưa thấy người quen nào.';

      const travelModeLabel =
        est.recommendedMode === 'Xe buýt Alder Transit'
          ? 'xe buýt Alder Transit'
          : est.recommendedMode.toLowerCase();

      const travelEntry: StoryFeedEntry = {
        id: makeId('travel'),
        kind: 'travel',
        timestampLabel: formatClockLabel(nextState.clock),
        locationName: toPoi.name,
        content: `Tôi rời ${fromPoi.shortName} bằng ${travelModeLabel} (${est.distanceKm} km, mất khoảng ${est.recommendedMinutes} phút) để tới ${toPoi.name}.\n\n${toPoi.sensoryCue} ${npcLine}`,
        deltas: deltaLabels,
      };

      const nextSuggestions =
        destNpcs.length > 0
          ? [
              {
                label: `Bắt chuyện với ${destNpcs[0].npc.nickname || destNpcs[0].npc.name}`,
                actionText: `Tôi tiến lại gần ${destNpcs[0].npc.name}, gật đầu chào và mở lời hỏi thăm.`,
                skillHint: 'Giao tiếp',
              },
              {
                label: 'Quan sát kỹ không gian xung quanh',
                actionText: `Tôi dừng chân quan sát kỹ quang cảnh và những chi tiết đáng chú ý quanh ${toPoi.shortName}.`,
                skillHint: 'Nhận Thức',
              },
              {
                label: 'Hỏi thăm tin tức thị trấn gần đây',
                actionText: 'Tôi lắng nghe câu chuyện quanh đây xem người dân đang bàn tán điều gì về thị trấn.',
                skillHint: 'Dò Hỏi Tin Đồn',
              },
            ]
          : [
              {
                label: `Khám phá quanh ${toPoi.shortName}`,
                actionText: `Tôi bước chậm dọc theo khu vực ${toPoi.name}, để ý từng dấu vết nhỏ và âm thanh xung quanh.`,
                skillHint: 'Nhận Thức',
              },
              {
                label: 'Nghỉ chân lấy lại sức',
                actionText: 'Tôi tìm một chỗ khuất gió đứng nghỉ vài phút, chỉnh lại áo khoác và xem lại ghi chú.',
                skillHint: 'Hồi phục',
              },
              {
                label: 'Quay về Nhà Holloway',
                actionText: 'Tôi thu xếp đồ đạc chuẩn bị quay lại hướng ngoại ô Maple & Mud.',
                skillHint: 'Di chuyển',
              },
            ];

      const updated: GameState = {
        ...nextState,
        turnCount: nextState.turnCount + 1,
        feed: [...nextState.feed, travelEntry],
        suggestedActions: nextSuggestions,
      };
      setErrorMessage(null);
      persistState(updated);
    },
    [gameState, persistState]
  );

  const handleSubmitAction = useCallback(
    async (rawText: string) => {
      const text = rawText.trim();
      if (!text || isLoading) return;

      setErrorMessage(null);

      // 1. Deterministic local slash commands (functional updater avoids stale state on rapid clicks)
      if (text.startsWith('/')) {
        let shouldOpenMap = false;
        let shouldAnnounceSave = false;
        setGameState((prev) => {
          const res = parseSlashCommand(text, prev);
          if (res.openMap) shouldOpenMap = true;
          if (res.triggerSave) shouldAnnounceSave = true;
          const baseState = res.nextState ?? prev;
          const cmdEntry: StoryFeedEntry = {
            id: makeId('cmd'),
            kind: 'command',
            timestampLabel: formatClockLabel(baseState.clock),
            locationName: getPoiById(baseState.currentPoiId).name,
            content: res.outputText ?? '',
          };
          const updated: GameState = {
            ...baseState,
            feed: [...baseState.feed, cmdEntry],
          };
          const saved = saveGameStateToStorage(updated);
          setSavedSnapshot(saved);
          return saved;
        });
        if (shouldOpenMap) setShowMap(true);
        if (shouldAnnounceSave) flashToast('Đã lưu tiến trình');
        return;
      }

      // 2. Append player POV1 action immediately
      const poi = getPoiById(gameState.currentPoiId);
      const playerEntry: StoryFeedEntry = {
        id: makeId('player'),
        kind: 'player',
        timestampLabel: formatClockLabel(gameState.clock),
        locationName: poi.name,
        content: text,
      };

      const stateWithPlayerMove: GameState = {
        ...gameState,
        feed: [...gameState.feed, playerEntry],
      };
      setGameState(stateWithPlayerMove);
      setLastSubmittedAction(text);
      setIsLoading(true);

      try {
        const nearbyNpcs = getNpcsAtLocation(
          stateWithPlayerMove.npcs,
          stateWithPlayerMove.currentPoiId,
          stateWithPlayerMove.clock.hour
        ).map(({ npc, activity }) => ({
          id: npc.id,
          name: npc.name,
          role: npc.role,
          activity,
          surfacePersonality: npc.surfacePersonality,
          microTell: npc.microTell,
          innerTension: npc.innerTension,
          bond: npc.bond,
          romance: npc.romance ?? null,
          secretUnlocked: npc.secretUnlocked,
        }));

        const recentHistory = stateWithPlayerMove.feed
          .filter((e) => e.kind === 'narrative' || e.kind === 'player' || e.kind === 'travel')
          .slice(-8)
          .map((e) => ({
            role: e.kind === 'player' ? 'player' : 'gm',
            location: e.locationName,
            text: e.content.slice(0, 600),
          }));

        const trainedSkills = Object.values(stateWithPlayerMove.player.skills)
          .filter((s) => s.level > 0)
          .map((s) => ({ id: s.id, level: s.level }));

        const contextPayload = {
          player: {
            name: stateWithPlayerMove.player.name,
            age: stateWithPlayerMove.player.age,
            appearance: stateWithPlayerMove.player.appearance,
            personality: stateWithPlayerMove.player.personality,
            attributes: stateWithPlayerMove.player.attributes,
            trainedSkills,
            healthStatus: stateWithPlayerMove.player.healthStatus,
            stamina: stateWithPlayerMove.player.stamina,
            cash: stateWithPlayerMove.player.cash,
            bank: stateWithPlayerMove.player.bank,
            inventory: stateWithPlayerMove.player.inventory.map((i) => i.name),
            activeGoal: stateWithPlayerMove.player.activeGoal,
          },
          world: {
            clockLabel: formatClockLabel(stateWithPlayerMove.clock),
            weather: stateWithPlayerMove.clock.weather,
            season: stateWithPlayerMove.clock.season,
            currentPoi: {
              id: poi.id,
              name: poi.name,
              district: DISTRICTS[poi.districtId].viName,
              signal: poi.signal,
              description: poi.description,
              sensoryCue: poi.sensoryCue,
            },
            availablePoiIds: POIS.map((p) => ({ id: p.id, name: p.shortName })),
          },
          presentNpcs: nearbyNpcs,
          activeLeads: stateWithPlayerMove.journal.map((j) => `${j.title}: ${j.summary}`),
          recentHistory,
        };

        const response = await fetch('/api/gm/turn', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            playerAction: text,
            context: contextPayload,
          }),
        });

        const data = (await response.json()) as GmTurnResponse & { error?: string };
        if (!response.ok) {
          throw new Error(data.error || `Máy chủ phản hồi mã lỗi ${response.status}.`);
        }

        // Compute transparent 6-tier action check if GM requested one
        let resolvedCheck = undefined;
        if (data.checkPerformed) {
          const cp = data.checkPerformed;
          const attrVal = stateWithPlayerMove.player.attributes[cp.attribute] ?? 50;
          const skillState = cp.skillId
            ? stateWithPlayerMove.player.skills[cp.skillId]
            : undefined;
          resolvedCheck = resolveActionCheck({
            actionLabel: cp.actionLabel,
            attribute: cp.attribute,
            attributeValue: attrVal,
            skillId: cp.skillId,
            skillLevel: skillState?.level ?? 0,
            modifier: cp.modifier ?? 0,
            dc: cp.dc ?? 60,
          });
        }

        const defaultTimeUpdate =
          data.stateUpdates?.timeElapsedMinutes !== undefined
            ? data.stateUpdates
            : { ...data.stateUpdates, timeElapsedMinutes: 15 };

        const { nextState, deltaLabels } = applyStateUpdates(
          stateWithPlayerMove,
          defaultTimeUpdate
        );

        const nextPoi = getPoiById(nextState.currentPoiId);
        const gmEntry: StoryFeedEntry = {
          id: makeId('gm'),
          kind: 'narrative',
          timestampLabel: formatClockLabel(nextState.clock),
          locationName: nextPoi.name,
          content: data.narrative,
          checkResult: resolvedCheck,
          deltas: deltaLabels,
        };

        const finalState: GameState = {
          ...nextState,
          turnCount: nextState.turnCount + 1,
          feed: [...nextState.feed, gmEntry],
          suggestedActions:
            Array.isArray(data.suggestedActions) && data.suggestedActions.length > 0
              ? data.suggestedActions
              : stateWithPlayerMove.suggestedActions,
        };

        persistState(finalState);
      } catch (err: unknown) {
        const msg =
          err instanceof Error
            ? err.message
            : 'Không thể nhận phản hồi từ Quản Trò AI. Vui lòng thử lại.';
        setErrorMessage(msg);
      } finally {
        setIsLoading(false);
      }
    },
    [gameState, isLoading, persistState]
  );

  const handleTalkToNpc = useCallback(
    (npc: NpcProfile) => {
      const displayName = npc.nickname ? `${npc.name} (${npc.nickname})` : npc.name;
      handleSubmitAction(
        `Tôi bước lại gần ${displayName}, ánh mắt chạm nhau một nhịp rồi khẽ mở lời chào hỏi.`
      );
    },
    [handleSubmitAction]
  );

  const handleInspectSurroundings = useCallback(() => {
    handleSubmitAction(
      `Tôi dừng lại một nhịp, hít sâu không khí tại ${currentPoi.shortName} và quan sát kỹ từng chi tiết nhỏ xung quanh.`
    );
  }, [currentPoi.shortName, handleSubmitAction]);

  const savedSummary = useMemo(() => {
    if (!savedSnapshot) return undefined;
    return `Ngày ${savedSnapshot.clock.day} · Lượt ${savedSnapshot.turnCount}`;
  }, [savedSnapshot]);

  if (screen === 'title') {
    return (
      <TitleScreen
        hasSavedGame={Boolean(savedSnapshot)}
        savedSummary={savedSummary}
        onStartNew={handleStartNew}
        onContinue={handleContinue}
      />
    );
  }

  return (
    <div className="relative flex h-screen w-screen overflow-hidden bg-[#0b1115] text-[#ebe7df]">
      {/* Left/Center Main POV1 Stage + Literary Feed + Action Composer */}
      <div className="flex flex-1 min-w-0 flex-col">
        {/* Compact Mobile Top Bar (only visible < lg) */}
        <div className="flex items-center justify-between border-b border-[#202e37] bg-[#0e161b] px-3 py-2 lg:hidden">
          <span className="font-display text-sm font-semibold text-[#f5efe4]">
            Alder Bay · {gameState.player.name}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowMap(true)}
              className="flex items-center gap-1 rounded border border-[#dfa045]/50 bg-[#182229] px-2.5 py-1 text-xs font-medium text-[#f4d49c] cursor-pointer"
            >
              <Map className="h-3.5 w-3.5" />
              Bản đồ
            </button>
            <button
              type="button"
              onClick={() => setShowMobileDrawer(true)}
              aria-label="Mở bảng nhân vật và kỹ năng"
              className="rounded border border-[#2c3f4a] bg-[#142028] p-1.5 text-[#d4e0e4] cursor-pointer"
            >
              <Menu className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* First-Person POV1 Scene Window */}
        <PovViewport
          poi={currentPoi}
          clock={gameState.clock}
          presentNpcs={presentNpcs}
          onSelectNpcAction={handleTalkToNpc}
          onInspectSurroundings={handleInspectSurroundings}
          onOpenMap={() => setShowMap(true)}
        />

        {/* Literary Narrative Stream */}
        <NarrativeFeed
          entries={gameState.feed}
          isLoading={isLoading}
          errorMessage={errorMessage}
          onRetryLast={
            lastSubmittedAction
              ? () => handleSubmitAction(lastSubmittedAction)
              : undefined
          }
        />

        {/* Player Action & Slash Command Composer */}
        <ActionComposer
          suggestedActions={gameState.suggestedActions}
          isLoading={isLoading}
          onSubmitAction={handleSubmitAction}
          onRunQuickCommand={handleSubmitAction}
        />
      </div>

      {/* Persistent Desktop Right Inspector Panel */}
      <div className="hidden lg:block w-[348px] xl:w-[372px] shrink-0 h-full">
        <SidePanel
          state={gameState}
          onSave={() => persistState(gameState, true)}
          onPause={() => setScreen('paused')}
          onTalkToNpc={handleTalkToNpc}
        />
      </div>

      {/* Mobile Slide-Over Inspector Drawer */}
      {showMobileDrawer && (
        <div className="fixed inset-0 z-30 flex justify-end bg-[#05090d]/80 lg:hidden">
          <div className="h-full w-full max-w-sm shadow-2xl">
            <SidePanel
              state={gameState}
              onSave={() => persistState(gameState, true)}
              onPause={() => {
                setShowMobileDrawer(false);
                setScreen('paused');
              }}
              onTalkToNpc={handleTalkToNpc}
              onCloseMobile={() => setShowMobileDrawer(false)}
            />
          </div>
        </div>
      )}

      {/* Interactive Alder Bay Map Modal */}
      {showMap && (
        <AlderBayMapModal
          currentPoiId={gameState.currentPoiId}
          discoveredPoiIds={gameState.discoveredPoiIds}
          revealSecrets={gameState.revealSecretsOnMap}
          onToggleRevealSecrets={() =>
            setGameState((prev) => ({
              ...prev,
              revealSecretsOnMap: !prev.revealSecretsOnMap,
            }))
          }
          npcs={gameState.npcs}
          clock={gameState.clock}
          onTravelTo={handleTravelTo}
          onClose={() => setShowMap(false)}
        />
      )}

      {/* Focused Pause Modal */}
      {screen === 'paused' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Menu tạm dừng"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#060b0f]/85 p-4"
        >
          <div className="w-full max-w-sm rounded-lg border border-[#2f4350] bg-[#101920] p-6 shadow-2xl space-y-5">
            <div>
              <h2 className="font-display text-xl font-semibold text-[#f5efe4]">
                Tạm dừng hành trình
              </h2>
              <p className="mt-1 text-xs font-mono tabular-nums text-[#8ea4ac]">
                {formatClockLabel(gameState.clock)} · {currentPoi.shortName}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-center">
              <div className="rounded border border-[#22323b] bg-[#0c1419] py-2.5">
                <div className="text-[11px] text-[#8ba1a9]">Số lượt chơi</div>
                <div className="font-mono text-lg font-semibold tabular-nums text-[#f5efe4]">
                  {gameState.turnCount}
                </div>
              </div>
              <div className="rounded border border-[#22323b] bg-[#0c1419] py-2.5">
                <div className="text-[11px] text-[#8ba1a9]">Tổng tiền</div>
                <div className="font-mono text-lg font-semibold tabular-nums text-[#dfa045]">
                  ${gameState.player.cash + gameState.player.bank}
                </div>
              </div>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => setScreen('playing')}
                className="flex w-full items-center justify-center gap-2 rounded-md bg-[#dfa045] px-4 py-2.5 text-sm font-semibold text-[#11171b] hover:bg-[#e8ae58] cursor-pointer"
              >
                <Play className="h-4 w-4 fill-current" />
                Tiếp tục chơi
              </button>

              <button
                type="button"
                onClick={() => {
                  persistState(gameState, true);
                  setScreen('playing');
                }}
                className="flex w-full items-center justify-center gap-2 rounded-md border border-[#2f4350] bg-[#152129] px-4 py-2.5 text-sm font-medium text-[#e5e1d8] hover:border-[#dfa045]/60 cursor-pointer"
              >
                <Save className="h-4 w-4 text-[#dfa045]" />
                Lưu ngay
              </button>

              <button
                type="button"
                onClick={() => {
                  clearSavedGameState();
                  handleStartNew();
                }}
                className="flex w-full items-center justify-center gap-2 rounded-md border border-[#2f4350] bg-[#152129] px-4 py-2.5 text-sm font-medium text-[#d8c4b8] hover:border-[#c96e63] cursor-pointer"
              >
                <RotateCcw className="h-4 w-4 text-[#d67a70]" />
                Chơi lại từ đầu
              </button>

              <button
                type="button"
                onClick={() => setScreen('title')}
                className="flex w-full items-center justify-center gap-2 rounded-md px-4 py-2 text-xs font-medium text-[#95adb5] hover:text-white cursor-pointer"
              >
                <Home className="h-3.5 w-3.5" />
                Về màn hình chính
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Subtle non-blocking save confirmation */}
      {saveToast && (
        <div className="pointer-events-none fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded border border-[#dfa045]/60 bg-[#152129] px-4 py-2 text-xs font-medium text-[#f6e4c1] shadow-lg">
          {saveToast}
        </div>
      )}
    </div>
  );
}
