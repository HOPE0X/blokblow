import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Pause,
  RotateCw,
  Shuffle,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  BOARD_SIZE,
  BoardGrid,
  CellCoord,
  FloatingScore,
  GamePhase,
  INITIAL_MORPH_CHARGES,
  LeaderboardEntry,
  MAX_MORPH_CHARGES,
  POINTS_PER_MORPH_CHARGE,
  TrayPiece,
} from './game/types';
import {
  canPlaceAnywhere,
  canPlaceBlock,
  createEmptyBoard,
  generateTrayBlocks,
  getBestSnapAnchor,
  getCycleIndex,
  hasAnyValidMove,
  placeBlock,
  previewLineClears,
} from './game/rules';
import { BLOCK_PALETTE, THEME_CYCLES, isRotatable, rotatePiece } from './game/shapes';
import {
  clearLeaderboard,
  loadBestScore,
  loadLeaderboard,
  loadSavedPlayerName,
  saveBestScore,
  saveLeaderboardEntry,
  updateEntryName,
} from './game/leaderboard';
import { soundEngine } from './utils/audio';
import { TitleScreen } from './components/TitleScreen';
import { ParticleCanvas, ParticleBurstHandle } from './components/ParticleCanvas';
import { BlockShapeView } from './components/BlockShapeView';
import { LeaderboardModal } from './components/LeaderboardModal';
import { GameOverModal } from './components/GameOverModal';
import { PauseModal } from './components/PauseModal';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';

interface DragState {
  piece: TrayPiece;
  slotIndex: number;
  clientX: number;
  clientY: number;
  startX: number;
  startY: number;
  isTouch: boolean;
  hasMoved: boolean;
  anchor: CellCoord | null;
}

interface ClearingCell {
  r: number;
  c: number;
  color: string;
}

interface CelebrationState {
  bonus: number;
  id: number;
}

const TOUCH_LIFT_MIN = 64;
const BOARD_PADDING = 8;
const BOARD_GAP = 3;

export default function App() {
  const initialAutoStart = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('autostart') === '1';
  }, []);

  const [phase, setPhase] = useState<GamePhase>(initialAutoStart ? 'playing' : 'title');
  const [board, setBoard] = useState<BoardGrid>(() => createEmptyBoard());
  const [tray, setTray] = useState<(TrayPiece | null)[]>(() =>
    generateTrayBlocks(createEmptyBoard(), 0, 0)
  );
  const [trayKey, setTrayKey] = useState(0);
  const [score, setScore] = useState(0);
  const [bestScore, setBestScore] = useState<number>(() => loadBestScore());
  const [scoreBumpKey, setScoreBumpKey] = useState(0);
  const [linesClearedTotal, setLinesClearedTotal] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [allClears, setAllClears] = useState(0);
  const [morphCharges, setMorphCharges] = useState(INITIAL_MORPH_CHARGES);
  const [muted, setMuted] = useState<boolean>(() => soundEngine.isMuted());

  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>(() => loadLeaderboard());
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [lastSavedEntryId, setLastSavedEntryId] = useState<string | null>(null);
  const [playerName, setPlayerName] = useState<string>(() => loadSavedPlayerName());
  const [isNewRecord, setIsNewRecord] = useState(false);
  const [gameOverSnapshot, setGameOverSnapshot] = useState<{
    score: number;
    best: number;
    lines: number;
    maxCombo: number;
    allClears: number;
  } | null>(null);

  const [selectedSlot, setSelectedSlot] = useState<number | null>(null);
  const [hoverAnchor, setHoverAnchor] = useState<CellCoord | null>(null);
  const [dragState, setDragState] = useState<DragState | null>(null);
  const [clearingCells, setClearingCells] = useState<ClearingCell[]>([]);
  const [recentPlacedKeys, setRecentPlacedKeys] = useState<Set<string>>(() => new Set());
  const [floatingScores, setFloatingScores] = useState<FloatingScore[]>([]);
  const [shakeMode, setShakeMode] = useState<'none' | 'light' | 'heavy'>('none');
  const [celebration, setCelebration] = useState<CelebrationState | null>(null);
  const [boardPx, setBoardPx] = useState(340);

  const boardRef = useRef<HTMLDivElement | null>(null);
  const boardContainerRef = useRef<HTMLDivElement | null>(null);
  const particleRef = useRef<ParticleBurstHandle | null>(null);
  const clearTimerRef = useRef<number | null>(null);
  const shakeTimerRef = useRef<number | null>(null);
  const celebrateTimerRef = useRef<number | null>(null);
  const nextChargeThresholdRef = useRef<number>(POINTS_PER_MORPH_CHARGE);
  const dragRef = useRef<DragState | null>(null);
  const phaseRef = useRef<GamePhase>(phase);
  phaseRef.current = phase;
  dragRef.current = dragState;

  const cellSize = useMemo(() => {
    const inner = boardPx - BOARD_PADDING * 2 - BOARD_GAP * (BOARD_SIZE - 1);
    return Math.max(20, inner / BOARD_SIZE);
  }, [boardPx]);

  const activeCycle = THEME_CYCLES[getCycleIndex(score, allClears)];
  const nextChargeProgress = Math.min(
    100,
    Math.round(((score % POINTS_PER_MORPH_CHARGE) / POINTS_PER_MORPH_CHARGE) * 100)
  );

  // Sync game state to body[data-state] for clean shell & testability
  useEffect(() => {
    document.body.dataset.state = phase;
  }, [phase]);

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      if (clearTimerRef.current) window.clearTimeout(clearTimerRef.current);
      if (shakeTimerRef.current) window.clearTimeout(shakeTimerRef.current);
      if (celebrateTimerRef.current) window.clearTimeout(celebrateTimerRef.current);
    };
  }, []);

  // Measure available board space dynamically for mobile & desktop
  useEffect(() => {
    const updateSize = () => {
      const container = boardContainerRef.current;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      const maxSquare = Math.min(rect.width, rect.height, 520);
      if (maxSquare >= 180) {
        setBoardPx(Math.floor(maxSquare));
      }
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    if (boardContainerRef.current) {
      ro.observe(boardContainerRef.current);
    }
    window.addEventListener('resize', updateSize);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', updateSize);
    };
  }, [phase]);

  const resetAndStart = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playClick();
    if (clearTimerRef.current) window.clearTimeout(clearTimerRef.current);
    if (shakeTimerRef.current) window.clearTimeout(shakeTimerRef.current);
    if (celebrateTimerRef.current) window.clearTimeout(celebrateTimerRef.current);

    const fresh = createEmptyBoard();
    setBoard(fresh);
    setTray(generateTrayBlocks(fresh, 0, 0));
    setTrayKey((k) => k + 1);
    setScore(0);
    setLinesClearedTotal(0);
    setCombo(0);
    setMaxCombo(0);
    setAllClears(0);
    setMorphCharges(INITIAL_MORPH_CHARGES);
    nextChargeThresholdRef.current = POINTS_PER_MORPH_CHARGE;
    setSelectedSlot(null);
    setHoverAnchor(null);
    setDragState(null);
    setClearingCells([]);
    setRecentPlacedKeys(new Set());
    setFloatingScores([]);
    setShakeMode('none');
    setCelebration(null);
    setIsNewRecord(false);
    setLastSavedEntryId(null);
    setGameOverSnapshot(null);
    setShowLeaderboard(false);
    setPhase('playing');
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  }, []);

  const triggerGameOver = useCallback(
    (finalScore: number, finalLines: number, finalMaxCombo: number, finalAllClears: number) => {
      soundEngine.playGameOver();
      const prevBest = loadBestScore();
      const newBest = Math.max(prevBest, finalScore);
      const brokeRecord = finalScore > prevBest && finalScore > 0;
      if (finalScore > prevBest) {
        saveBestScore(finalScore);
        setBestScore(newBest);
      }
      setIsNewRecord(brokeRecord);
      setGameOverSnapshot({
        score: finalScore,
        best: newBest,
        lines: finalLines,
        maxCombo: finalMaxCombo,
        allClears: finalAllClears,
      });

      if (finalScore > 0) {
        const result = saveLeaderboardEntry(loadLeaderboard(), {
          name: loadSavedPlayerName(),
          score: finalScore,
          lines: finalLines,
          maxCombo: finalMaxCombo,
          allClears: finalAllClears,
        });
        setLeaderboard(result.entries);
        setLastSavedEntryId(result.saved.id);
      }

      setDragState(null);
      setSelectedSlot(null);
      setHoverAnchor(null);
      setPhase('gameover');
    },
    []
  );

  const addFloatingScore = useCallback((item: Omit<FloatingScore, 'id'>) => {
    const id = `fs-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setFloatingScores((prev) => [...prev.slice(-4), { ...item, id }]);
    window.setTimeout(() => {
      setFloatingScores((prev) => prev.filter((x) => x.id !== id));
    }, 980);
  }, []);

  const getAnchorFromPointer = useCallback(
    (clientX: number, clientY: number, piece: TrayPiece, isTouch: boolean): CellCoord | null => {
      const boardEl = boardRef.current;
      if (!boardEl) return null;
      const rect = boardEl.getBoundingClientRect();
      const step = (rect.width - BOARD_PADDING * 2 + BOARD_GAP) / BOARD_SIZE;

      const liftY = isTouch ? Math.max(TOUCH_LIFT_MIN, piece.rows * step * 0.52) : 0;
      const adjustedY = clientY - liftY;
      const ghostWidth = piece.cols * step - BOARD_GAP;
      const ghostHeight = piece.rows * step - BOARD_GAP;

      const topLeftX = clientX - ghostWidth / 2;
      const topLeftY = adjustedY - ghostHeight / 2;

      const rawCol = (topLeftX - (rect.left + BOARD_PADDING)) / step;
      const rawRow = (topLeftY - (rect.top + BOARD_PADDING)) / step;

      if (rawRow < -1.2 || rawCol < -1.2 || rawRow > BOARD_SIZE + 0.5 || rawCol > BOARD_SIZE + 0.5) {
        return null;
      }

      return getBestSnapAnchor(board, piece, rawRow, rawCol);
    },
    [board]
  );

  const commitPlacement = useCallback(
    (slotIndex: number, piece: TrayPiece, anchor: CellCoord) => {
      const result = placeBlock(board, piece, anchor.r, anchor.c, combo);
      if (!result) {
        soundEngine.playInvalid();
        return false;
      }

      const nextScore = score + result.pointsEarned;
      const nextLines = linesClearedTotal + result.linesCleared;
      const nextMaxCombo = Math.max(maxCombo, result.nextCombo);
      const nextAllClears = allClears + (result.isAllClear ? 1 : 0);

      // Earn extra morph charges as score climbs and on All-Clear
      let earnedCharges = 0;
      while (nextScore >= nextChargeThresholdRef.current) {
        earnedCharges += 1;
        nextChargeThresholdRef.current += POINTS_PER_MORPH_CHARGE;
      }
      if (result.isAllClear) {
        earnedCharges += 2;
      }
      const nextCharges = Math.min(MAX_MORPH_CHARGES, morphCharges + earnedCharges);

      // Mark freshly placed cells for pop animation
      const freshKeys = new Set<string>();
      for (const offset of piece.cells) {
        freshKeys.add(`${anchor.r + offset.r},${anchor.c + offset.c}`);
      }
      setRecentPlacedKeys(freshKeys);

      // Emit burst particles on cleared cells before updating board
      const boardEl = boardRef.current;
      if (result.clearedCells.length > 0 && boardEl && particleRef.current) {
        const rect = boardEl.getBoundingClientRect();
        const step = (rect.width - BOARD_PADDING * 2 + BOARD_GAP) / BOARD_SIZE;

        if (result.isAllClear) {
          particleRef.current.emitAllClearCelebration(
            rect.left + rect.width / 2,
            rect.top + rect.height / 2
          );
        } else {
          for (const cc of result.clearedCells) {
            const oldColor = board[cc.r][cc.c]?.color ?? piece.color;
            const px = rect.left + BOARD_PADDING + cc.c * step + (step - BOARD_GAP) / 2;
            const py = rect.top + BOARD_PADDING + cc.r * step + (step - BOARD_GAP) / 2;
            particleRef.current.emitCellBurst(px, py, BLOCK_PALETTE[oldColor].fill, 5);
          }
        }
      }

      // Flash clearing cells briefly
      if (result.clearedCells.length > 0) {
        const animCells: ClearingCell[] = result.clearedCells.map((cc) => ({
          r: cc.r,
          c: cc.c,
          color: BLOCK_PALETTE[board[cc.r][cc.c]?.color ?? piece.color].fill,
        }));
        setClearingCells(animCells);
        if (clearTimerRef.current) window.clearTimeout(clearTimerRef.current);
        clearTimerRef.current = window.setTimeout(() => {
          setClearingCells([]);
        }, 350);
      }

      // Sounds & screen shake
      if (result.isAllClear) {
        soundEngine.playAllClear();
        setShakeMode('heavy');
        setCelebration({ bonus: result.allClearBonus, id: Date.now() });
        if (celebrateTimerRef.current) window.clearTimeout(celebrateTimerRef.current);
        celebrateTimerRef.current = window.setTimeout(() => setCelebration(null), 2250);
      } else if (result.linesCleared > 0) {
        soundEngine.playLineClear(result.linesCleared, result.nextCombo);
        setShakeMode('light');
      } else {
        soundEngine.playPlace();
      }

      if (result.linesCleared > 0) {
        if (shakeTimerRef.current) window.clearTimeout(shakeTimerRef.current);
        shakeTimerRef.current = window.setTimeout(
          () => setShakeMode('none'),
          result.isAllClear ? 500 : 280
        );
      }

      // Floating score popup
      const centerR = anchor.r + piece.rows / 2 - 0.5;
      const centerC = anchor.c + piece.cols / 2 - 0.5;
      if (result.isAllClear) {
        addFloatingScore({
          text: `+${result.pointsEarned}`,
          subtext: `Tüm Tahta Temiz!`,
          row: 4.5,
          col: 4.5,
          tone: 'allclear',
        });
      } else if (result.linesCleared > 0) {
        addFloatingScore({
          text: `+${result.pointsEarned}`,
          subtext:
            result.nextCombo > 1
              ? `${result.nextCombo}x Kombo!`
              : result.linesCleared > 1
              ? `${result.linesCleared} Satır!`
              : undefined,
          row: centerR,
          col: centerC,
          tone: 'combo',
        });
      } else {
        addFloatingScore({
          text: `+${result.pointsEarned}`,
          row: centerR,
          col: centerC,
          tone: 'normal',
        });
      }

      // Update game metrics
      setBoard(result.board);
      setScore(nextScore);
      setScoreBumpKey((k) => k + 1);
      if (nextScore > bestScore) {
        setBestScore(nextScore);
        saveBestScore(nextScore);
      }
      setLinesClearedTotal(nextLines);
      setCombo(result.nextCombo);
      setMaxCombo(nextMaxCombo);
      setAllClears(nextAllClears);
      setMorphCharges(nextCharges);
      setSelectedSlot(null);
      setHoverAnchor(null);

      // Update tray; regenerate all 3 if empty
      const nextTray = tray.map((p, idx) => (idx === slotIndex ? null : p));
      const allUsed = nextTray.every((p) => p === null);
      const finalTray = allUsed ? generateTrayBlocks(result.board, nextScore, nextAllClears) : nextTray;
      if (allUsed) {
        setTrayKey((k) => k + 1);
      }
      setTray(finalTray);

      // Check game over
      if (!hasAnyValidMove(result.board, finalTray)) {
        window.setTimeout(() => {
          triggerGameOver(nextScore, nextLines, nextMaxCombo, nextAllClears);
        }, result.linesCleared > 0 ? 480 : 280);
      }

      return true;
    },
    [
      addFloatingScore,
      allClears,
      bestScore,
      board,
      combo,
      linesClearedTotal,
      maxCombo,
      morphCharges,
      score,
      tray,
      triggerGameOver,
    ]
  );

  const handleMorphShapes = useCallback(() => {
    if (morphCharges <= 0 || phase !== 'playing') return;
    soundEngine.unlock();
    soundEngine.playMorph();
    const activeIds = tray.filter((p): p is TrayPiece => p !== null).map((p) => p.shapeId);
    const freshCount = tray.filter((p) => p !== null).length || 3;
    const replacements = generateTrayBlocks(board, score, allClears, {
      count: freshCount,
      excludeShapeIds: activeIds,
      allowHigherTiers: true,
    });
    let repIdx = 0;
    const nextTray = tray.map((p) => (p !== null ? replacements[repIdx++] : null));
    setTray(nextTray);
    setTrayKey((k) => k + 1);
    setMorphCharges((c) => c - 1);
    setSelectedSlot(null);
    setHoverAnchor(null);

    if (!hasAnyValidMove(board, nextTray)) {
      window.setTimeout(() => {
        triggerGameOver(score, linesClearedTotal, maxCombo, allClears);
      }, 320);
    }
  }, [allClears, board, linesClearedTotal, maxCombo, morphCharges, phase, score, tray, triggerGameOver]);

  const handleRotateSelected = useCallback(() => {
    if (selectedSlot === null || phase !== 'playing') return;
    const target = tray[selectedSlot];
    if (!target || !isRotatable(target)) return;
    soundEngine.playRotate();
    const rotated = rotatePiece(target);
    setTray((prev) => prev.map((p, idx) => (idx === selectedSlot ? rotated : p)));
    setHoverAnchor(null);
  }, [phase, selectedSlot, tray]);

  const handleRotateSlot = useCallback(
    (slotIndex: number) => {
      const target = tray[slotIndex];
      if (!target || !isRotatable(target)) return;
      soundEngine.playRotate();
      const rotated = rotatePiece(target);
      setTray((prev) => prev.map((p, idx) => (idx === slotIndex ? rotated : p)));
      setSelectedSlot(slotIndex);
      setHoverAnchor(null);
    },
    [tray]
  );

  // Global pointer listeners while dragging
  useEffect(() => {
    if (!dragState) return;

    const handleMove = (e: PointerEvent) => {
      const current = dragRef.current;
      if (!current) return;
      const moved =
        current.hasMoved || Math.hypot(e.clientX - current.startX, e.clientY - current.startY) > 6;
      const anchor = moved
        ? getAnchorFromPointer(e.clientX, e.clientY, current.piece, current.isTouch)
        : null;
      setDragState({
        ...current,
        clientX: e.clientX,
        clientY: e.clientY,
        hasMoved: moved,
        anchor,
      });
    };

    const handleUp = (e: PointerEvent) => {
      const current = dragRef.current;
      if (!current) return;

      if (!current.hasMoved) {
        // Quick tap: toggle selection (or rotate if already selected!)
        if (selectedSlot === current.slotIndex && isRotatable(current.piece)) {
          handleRotateSlot(current.slotIndex);
        } else {
          setSelectedSlot((prev) => (prev === current.slotIndex ? null : current.slotIndex));
        }
        setDragState(null);
        return;
      }

      const dropAnchor = getAnchorFromPointer(
        e.clientX,
        e.clientY,
        current.piece,
        current.isTouch
      );
      setDragState(null);
      if (dropAnchor) {
        commitPlacement(current.slotIndex, current.piece, dropAnchor);
      } else {
        soundEngine.playInvalid();
      }
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
    };
  }, [commitPlacement, dragState, getAnchorFromPointer, handleRotateSlot, selectedSlot]);

  // Clear stuck drag on window blur
  useEffect(() => {
    const clearDrag = () => setDragState(null);
    window.addEventListener('blur', clearDrag);
    return () => window.removeEventListener('blur', clearDrag);
  }, []);

  // Keyboard shortcuts (Enter/Space on Title, P/Esc Pause, M Mute, R Rotate, S Morph)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      if (phaseRef.current === 'title' && !showLeaderboard && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        resetAndStart();
        return;
      }

      if (e.key === 'Escape') {
        if (showLeaderboard) {
          setShowLeaderboard(false);
          return;
        }
        if (selectedSlot !== null) {
          setSelectedSlot(null);
          setHoverAnchor(null);
          return;
        }
        if (phaseRef.current === 'playing') {
          setPhase('paused');
        } else if (phaseRef.current === 'paused') {
          setPhase('playing');
        }
        return;
      }

      if (e.key === 'p' || e.key === 'P') {
        if (phaseRef.current === 'playing') setPhase('paused');
        else if (phaseRef.current === 'paused') setPhase('playing');
      } else if (e.key === 'm' || e.key === 'M') {
        const nextMuted = soundEngine.toggleMute();
        setMuted(nextMuted);
      } else if ((e.key === 'r' || e.key === 'R') && phaseRef.current === 'playing') {
        handleRotateSelected();
      } else if ((e.key === 's' || e.key === 'S') && phaseRef.current === 'playing') {
        handleMorphShapes();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleMorphShapes, handleRotateSelected, resetAndStart, selectedSlot, showLeaderboard]);

  const handleToggleMute = () => {
    const nextMuted = soundEngine.toggleMute();
    setMuted(nextMuted);
  };

  const handleSaveName = (name: string) => {
    setPlayerName(name.trim() || 'Oyuncu');
    if (lastSavedEntryId) {
      const updated = updateEntryName(leaderboard, lastSavedEntryId, name);
      setLeaderboard(updated);
    }
  };

  const handleClearLeaderboard = () => {
    setLeaderboard(clearLeaderboard());
    setLastSavedEntryId(null);
  };

  // Compute active preview piece & anchor for ghost + line-clear shimmer
  const activePiece = dragState?.hasMoved
    ? dragState.piece
    : selectedSlot !== null
    ? tray[selectedSlot]
    : null;
  const activeAnchor = dragState?.hasMoved ? dragState.anchor : hoverAnchor;

  const ghostSet = useMemo(() => {
    const set = new Set<string>();
    if (!activePiece || !activeAnchor) return set;
    for (const off of activePiece.cells) {
      set.add(`${activeAnchor.r + off.r},${activeAnchor.c + off.c}`);
    }
    return set;
  }, [activeAnchor, activePiece]);

  const linePreview = useMemo(() => {
    if (!activePiece || !activeAnchor) return { rows: new Set<number>(), cols: new Set<number>() };
    const res = previewLineClears(board, activePiece, activeAnchor.r, activeAnchor.c);
    return {
      rows: new Set(res.rows),
      cols: new Set(res.cols),
    };
  }, [activeAnchor, activePiece, board]);

  const clearingMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const cc of clearingCells) {
      map.set(`${cc.r},${cc.c}`, cc.color);
    }
    return map;
  }, [clearingCells]);

  const selectedPiece = selectedSlot !== null ? tray[selectedSlot] : null;
  const trayPreviewCell = Math.max(15, Math.min(26, Math.floor(boardPx / 15)));

  const handleBoardCellHover = (r: number, c: number) => {
    if (!selectedPiece || dragState?.hasMoved) return;
    const anchor = getBestSnapAnchor(board, selectedPiece, r - selectedPiece.rows / 2 + 0.5, c - selectedPiece.cols / 2 + 0.5);
    setHoverAnchor(anchor ?? (canPlaceBlock(board, selectedPiece, r, c) ? { r, c } : null));
  };

  const handleBoardCellClick = (r: number, c: number) => {
    if (selectedSlot === null || !selectedPiece) return;
    const anchor =
      hoverAnchor && canPlaceBlock(board, selectedPiece, hoverAnchor.r, hoverAnchor.c)
        ? hoverAnchor
        : getBestSnapAnchor(
            board,
            selectedPiece,
            r - selectedPiece.rows / 2 + 0.5,
            c - selectedPiece.cols / 2 + 0.5
          ) ?? (canPlaceBlock(board, selectedPiece, r, c) ? { r, c } : null);

    if (anchor) {
      commitPlacement(selectedSlot, selectedPiece, anchor);
    } else {
      soundEngine.playInvalid();
    }
  };

  const handleTrayPointerDown = (e: React.PointerEvent, slotIndex: number, piece: TrayPiece) => {
    if (phase !== 'playing') return;
    e.preventDefault();
    soundEngine.unlock();
    soundEngine.playPickup();
    const isTouch = e.pointerType === 'touch';
    setDragState({
      piece,
      slotIndex,
      clientX: e.clientX,
      clientY: e.clientY,
      startX: e.clientX,
      startY: e.clientY,
      isTouch,
      hasMoved: false,
      anchor: null,
    });
  };

  return (
    <div className="relative h-full w-full overflow-hidden">
      <ParticleCanvas ref={particleRef} />
      <OfflineIndicator />

      {phase === 'title' ? (
        <TitleScreen
          bestScore={bestScore}
          muted={muted}
          onStart={resetAndStart}
          onOpenLeaderboard={() => setShowLeaderboard(true)}
          onToggleMute={handleToggleMute}
        />
      ) : (
        <div className="h-full w-full flex flex-col max-w-2xl mx-auto px-3 sm:px-6 pt-safe pb-safe">
          {/* Compact world-matched HUD header */}
          <header className="flex items-center justify-between gap-2 py-2.5 sm:py-3.5 shrink-0">
            <div className="flex items-start gap-5 min-w-0">
              <div>
                <p className="text-[11px] font-medium text-[#7E88A0] leading-none mb-1">Skor</p>
                <p
                  key={scoreBumpKey}
                  data-testid="score-value"
                  className="font-mono-nums text-2xl sm:text-3xl font-bold text-[#F2F4F8] leading-none animate-score-bump"
                >
                  {score.toLocaleString('tr-TR')}
                </p>
              </div>
              <div className="hidden sm:block">
                <p className="text-[11px] font-medium text-[#7E88A0] leading-none mb-1">En İyi</p>
                <p
                  data-testid="best-score-value"
                  className="font-mono-nums text-2xl sm:text-3xl font-semibold text-[#F0B44C] leading-none"
                >
                  {bestScore.toLocaleString('tr-TR')}
                </p>
              </div>
              {combo > 1 && (
                <span className="self-center font-display text-sm font-bold text-[#F0B44C] whitespace-nowrap shrink-0">
                  {combo}× Kombo
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <PWAInstallButton variant="icon" />
              <button
                type="button"
                onClick={handleToggleMute}
                tabIndex={-1}
                aria-label={muted ? 'Sesi aç' : 'Sesi kapat'}
                title={muted ? 'Sesi Aç (M)' : 'Sesi Kapat (M)'}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-[#161B28] border border-[#252D42] text-[#B0B9CE] hover:text-[#F2F4F8] hover:border-[#394563] transition-colors cursor-pointer"
              >
                {muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
              </button>
              <button
                type="button"
                onClick={() => setShowLeaderboard(true)}
                tabIndex={-1}
                aria-label="Skor tablosunu aç"
                title="Yüksek Skorlar"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-[#161B28] border border-[#252D42] text-[#F0B44C] hover:bg-[#1E2537] hover:border-[#394563] transition-colors cursor-pointer"
              >
                <Trophy className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => setPhase('paused')}
                tabIndex={-1}
                aria-label="Oyunu duraklat"
                title="Duraklat (P)"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-[#161B28] border border-[#252D42] text-[#B0B9CE] hover:text-[#F2F4F8] hover:border-[#394563] transition-colors cursor-pointer"
              >
                <Pause className="w-5 h-5" />
              </button>
            </div>
          </header>

          {/* Quiet status strip: shape series & lines */}
          <div className="flex items-center justify-between text-xs text-[#7E88A0] px-1 pb-2 shrink-0">
            <span className="truncate">
              {activeCycle.name}
              <span aria-hidden="true" className="mx-1.5">·</span>
              <span data-testid="lines-count" className="font-mono-nums">{linesClearedTotal}</span> satır
              {allClears > 0 && (
                <>
                  <span aria-hidden="true" className="mx-1.5">·</span>
                  <span className="text-[#F0B44C] font-mono-nums">{allClears} tam temiz</span>
                </>
              )}
            </span>
            <span className="sm:hidden font-mono-nums text-[#F0B44C] shrink-0">
              En İyi: {bestScore.toLocaleString('tr-TR')}
            </span>
          </div>

          {/* 10x10 Board Region */}
          <main
            ref={boardContainerRef}
            className="flex-1 min-h-0 flex items-center justify-center relative"
          >
            <div
              ref={boardRef}
              data-testid="game-board"
              onPointerLeave={() => setHoverAnchor(null)}
              className={`relative rounded-2xl bg-[#141822] border border-[#262E43] shadow-[0_20px_50px_rgba(0,0,0,0.45)] touch-none ${
                shakeMode === 'heavy'
                  ? 'animate-board-shake-heavy'
                  : shakeMode === 'light'
                  ? 'animate-board-shake'
                  : ''
              }`}
              style={{
                width: `${boardPx}px`,
                height: `${boardPx}px`,
                padding: `${BOARD_PADDING}px`,
              }}
            >
              <div
                className="grid grid-cols-10 grid-rows-10 w-full h-full"
                style={{ gap: `${BOARD_GAP}px` }}
              >
                {board.flatMap((row, r) =>
                  row.map((cell, c) => {
                    const key = `${r},${c}`;
                    const isGhost = ghostSet.has(key);
                    const isLineReady = linePreview.rows.has(r) || linePreview.cols.has(c);
                    const clearColor = clearingMap.get(key);
                    const isPop = recentPlacedKeys.has(key);

                    if (clearColor) {
                      return (
                        <div
                          key={key}
                          className="block-tile animate-tile-clear"
                          style={{
                            backgroundColor: clearColor,
                            border: '1px solid rgba(255,255,255,0.45)',
                          }}
                        />
                      );
                    }

                    if (cell) {
                      const swatch = BLOCK_PALETTE[cell.color];
                      return (
                        <button
                          key={key}
                          type="button"
                          tabIndex={-1}
                          data-row={r}
                          data-col={c}
                          data-filled="true"
                          aria-label={`Hücre ${r + 1},${c + 1} dolu`}
                          onPointerEnter={() => handleBoardCellHover(r, c)}
                          onClick={() => handleBoardCellClick(r, c)}
                          className={`block-tile w-full h-full p-0 ${
                            isLineReady ? 'animate-line-ready' : isPop ? 'animate-tile-pop' : ''
                          }`}
                          style={{
                            backgroundColor: isLineReady ? '#F0B44C' : swatch.fill,
                            border: `1px solid ${isLineReady ? '#FFE59C' : swatch.border}`,
                          }}
                        />
                      );
                    }

                    if (isGhost && activePiece) {
                      const swatch = BLOCK_PALETTE[activePiece.color];
                      return (
                        <button
                          key={key}
                          type="button"
                          tabIndex={-1}
                          data-row={r}
                          data-col={c}
                          data-filled="false"
                          aria-label={`Hücre ${r + 1},${c + 1} önizleme`}
                          onPointerEnter={() => handleBoardCellHover(r, c)}
                          onClick={() => handleBoardCellClick(r, c)}
                          className={`w-full h-full p-0 rounded-[22%] transition-transform duration-100 cursor-pointer ${
                            isLineReady ? 'animate-line-ready' : ''
                          }`}
                          style={{
                            backgroundColor: swatch.fill,
                            opacity: isLineReady ? 0.85 : 0.42,
                            border: `1px solid ${swatch.border}`,
                          }}
                        />
                      );
                    }

                    return (
                      <button
                        key={key}
                        type="button"
                        tabIndex={-1}
                        data-row={r}
                        data-col={c}
                        data-filled="false"
                        aria-label={`Hücre ${r + 1},${c + 1} boş`}
                        onPointerEnter={() => handleBoardCellHover(r, c)}
                        onClick={() => handleBoardCellClick(r, c)}
                        className="w-full h-full p-0 rounded-[22%] bg-[#1B202E] border border-[#232A3C] hover:border-[#323C56] transition-colors cursor-pointer"
                      />
                    );
                  })
                )}
              </div>

              {/* All-Clear golden shockwave ring */}
              {celebration && (
                <>
                  <div
                    key={`ring-${celebration.id}`}
                    className="pointer-events-none absolute top-1/2 left-1/2 w-44 h-44 rounded-full border-4 border-[#F0B44C] animate-shockwave"
                    aria-hidden="true"
                  />
                  <div
                    key={`banner-${celebration.id}`}
                    role="status"
                    data-testid="all-clear-banner"
                    className="pointer-events-none absolute top-1/2 left-1/2 z-30 rounded-2xl bg-[#141925]/95 border border-[#F0B44C] px-6 py-4 text-center shadow-[0_12px_40px_rgba(240,180,76,0.35)] animate-banner-celebrate whitespace-nowrap"
                  >
                    <p className="font-display text-xl sm:text-2xl font-extrabold text-[#F0B44C]">
                      Mükemmel! Tüm Tahta Temiz!
                    </p>
                    <p className="font-mono-nums mt-1 text-sm font-semibold text-[#F2F4F8]">
                      +{celebration.bonus.toLocaleString('tr-TR')} Bonus · +2 Şekil Değiştir
                    </p>
                  </div>
                </>
              )}

              {/* Floating score callouts */}
              {floatingScores.map((fs) => {
                const pctLeft = ((fs.col + 0.5) / BOARD_SIZE) * 100;
                const pctTop = ((fs.row + 0.5) / BOARD_SIZE) * 100;
                return (
                  <div
                    key={fs.id}
                    className="pointer-events-none absolute z-20 text-center animate-score-float whitespace-nowrap"
                    style={{ left: `${pctLeft}%`, top: `${pctTop}%` }}
                  >
                    <span
                      className={`font-mono-nums font-extrabold drop-shadow-[0_2px_8px_rgba(0,0,0,0.85)] ${
                        fs.tone === 'allclear'
                          ? 'text-2xl sm:text-3xl text-[#F7D277]'
                          : fs.tone === 'combo'
                          ? 'text-xl sm:text-2xl text-[#F0B44C]'
                          : 'text-base sm:text-lg text-[#F2F4F8]'
                      }`}
                    >
                      {fs.text}
                    </span>
                    {fs.subtext && (
                      <p className="font-display text-xs font-bold text-[#FFE59C] drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]">
                        {fs.subtext}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </main>

          {/* Bottom tray & shape-changing toolbar */}
          <section className="shrink-0 pt-2.5 sm:pt-3.5 pb-3 sm:pb-4">
            <div className="flex items-center justify-between gap-2 mb-2 px-0.5">
              <button
                type="button"
                onClick={handleMorphShapes}
                disabled={morphCharges <= 0}
                data-testid="morph-button"
                className="min-h-[44px] flex-1 max-w-[230px] px-4 rounded-xl bg-[#171C29] border border-[#283148] inline-flex items-center justify-between gap-2 text-xs sm:text-sm font-semibold text-[#E8ECF4] hover:border-[#F0B44C]/60 hover:bg-[#1E2537] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <span className="inline-flex items-center gap-2 whitespace-nowrap">
                  <Shuffle className="w-4 h-4 text-[#F0B44C] shrink-0" />
                  Şekilleri Değiştir
                </span>
                <span className="font-mono-nums text-[#F0B44C] shrink-0">
                  {morphCharges}
                </span>
              </button>

              {selectedPiece && isRotatable(selectedPiece) ? (
                <button
                  type="button"
                  onClick={handleRotateSelected}
                  data-testid="rotate-button"
                  className="min-h-[44px] px-4 rounded-xl bg-[#222B40] border border-[#3B4A6B] inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#F2F4F8] hover:bg-[#2A354E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RotateCw className="w-4 h-4 text-[#F0B44C]" />
                  Döndür
                </button>
              ) : (
                <div className="flex items-center gap-2 text-[11px] text-[#737D96]">
                  <span className="hidden sm:inline">Sonraki hak</span>
                  <div className="w-16 sm:w-20 h-1.5 rounded-full bg-[#1B202E] overflow-hidden">
                    <div
                      className="h-full bg-[#F0B44C] transition-all duration-300"
                      style={{ width: `${nextChargeProgress}%` }}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* 3-piece tray */}
            <div
              key={trayKey}
              className="grid grid-cols-3 gap-2 sm:gap-3 rounded-2xl bg-[#131722] border border-[#22293D] p-2 sm:p-3 min-h-[112px] sm:min-h-[132px]"
            >
              {tray.map((piece, idx) => {
                if (!piece) {
                  return (
                    <div
                      key={`empty-${idx}`}
                      className="flex items-center justify-center rounded-xl bg-[#10131D]/50"
                      aria-hidden="true"
                    />
                  );
                }

                const isDraggingThis = dragState?.slotIndex === idx && dragState.hasMoved;
                const isSelected = selectedSlot === idx;
                const canFit = canPlaceAnywhere(board, piece);
                const maxSpan = Math.max(piece.rows, piece.cols);
                const fitCellSize = Math.min(
                  trayPreviewCell,
                  maxSpan >= 5 ? 16 : maxSpan === 4 ? 19 : trayPreviewCell
                );

                return (
                  <button
                    key={piece.instanceId}
                    type="button"
                    data-testid={`tray-slot-${idx}`}
                    aria-label={`Blok ${idx + 1}: ${piece.cells.length} kare${
                      isSelected ? ' (seçili)' : ''
                    }${!canFit ? ' (sığmıyor)' : ''}`}
                    onPointerDown={(e) => handleTrayPointerDown(e, idx, piece)}
                    onDoubleClick={() => handleRotateSlot(idx)}
                    className={`relative flex items-center justify-center rounded-xl min-h-[94px] sm:min-h-[108px] touch-none animate-tray-in transition-all duration-150 overflow-hidden cursor-grab active:cursor-grabbing ${
                      isSelected
                        ? 'bg-[#20273B] ring-2 ring-[#F0B44C]'
                        : 'bg-[#171C2A] hover:bg-[#1C2334]'
                    }`}
                    style={{ animationDelay: `${idx * 45}ms` }}
                  >
                    <BlockShapeView
                      piece={piece}
                      cellSize={fitCellSize}
                      gap={2}
                      dimmed={isDraggingThis || !canFit}
                    />
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* Floating drag ghost matching board cell scale */}
      {dragState && dragState.hasMoved && (
        <div
          className="fixed z-50 pointer-events-none"
          style={{
            left: `${dragState.clientX}px`,
            top: `${
              dragState.clientY -
              (dragState.isTouch
                ? Math.max(TOUCH_LIFT_MIN, dragState.piece.rows * (cellSize + BOARD_GAP) * 0.52)
                : 0)
            }px`,
            transform: 'translate(-50%, -50%) scale(1.04)',
          }}
          aria-hidden="true"
        >
          <BlockShapeView piece={dragState.piece} cellSize={cellSize} gap={BOARD_GAP} />
        </div>
      )}

      {/* Modals */}
      {phase === 'paused' && (
        <PauseModal
          onResume={() => setPhase('playing')}
          onRestart={resetAndStart}
          onTitle={() => {
            setDragState(null);
            setSelectedSlot(null);
            setPhase('title');
          }}
        />
      )}

      {phase === 'gameover' && gameOverSnapshot && (
        <GameOverModal
          score={gameOverSnapshot.score}
          bestScore={gameOverSnapshot.best}
          isNewRecord={isNewRecord}
          lines={gameOverSnapshot.lines}
          maxCombo={gameOverSnapshot.maxCombo}
          allClears={gameOverSnapshot.allClears}
          initialPlayerName={playerName}
          onSaveName={handleSaveName}
          onRestart={resetAndStart}
          onOpenLeaderboard={() => setShowLeaderboard(true)}
        />
      )}

      {showLeaderboard && (
        <LeaderboardModal
          entries={leaderboard}
          highlightId={lastSavedEntryId}
          onClose={() => setShowLeaderboard(false)}
          onClear={handleClearLeaderboard}
        />
      )}
    </div>
  );
}
