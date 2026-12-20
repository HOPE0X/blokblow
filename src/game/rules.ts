import {
  ALL_CLEAR_BONUS,
  BOARD_SIZE,
  BoardGrid,
  CellCoord,
  LineClearPreview,
  POINTS_PER_CYCLE,
  PlacementResult,
  TRAY_SIZE,
  TrayPiece,
} from './types';
import { BLOCK_SHAPES, THEME_CYCLES, normalizeCells, shapeSignature } from './shapes';

export function createEmptyBoard(size: number = BOARD_SIZE): BoardGrid {
  return Array.from({ length: size }, () => Array.from({ length: size }, () => null));
}

export function cloneBoard(board: BoardGrid): BoardGrid {
  return board.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
}

export function getCycleIndex(score: number, allClears: number): number {
  return (Math.floor(score / POINTS_PER_CYCLE) + allClears) % THEME_CYCLES.length;
}

export function getMaxUnlockedTier(score: number, allClears: number): 1 | 2 | 3 {
  if (score >= 900 || allClears >= 1) return 3;
  if (score >= 300) return 2;
  return 1;
}

export function canPlaceBlock(
  board: BoardGrid,
  piece: { cells: readonly CellCoord[] },
  anchorRow: number,
  anchorCol: number
): boolean {
  const size = board.length;
  for (const offset of piece.cells) {
    const r = anchorRow + offset.r;
    const c = anchorCol + offset.c;
    if (r < 0 || c < 0 || r >= size || c >= size) return false;
    if (board[r][c] !== null) return false;
  }
  return true;
}

export function findCompletedLines(board: BoardGrid): LineClearPreview {
  const size = board.length;
  const rows: number[] = [];
  const cols: number[] = [];

  for (let r = 0; r < size; r++) {
    let full = true;
    for (let c = 0; c < size; c++) {
      if (board[r][c] === null) {
        full = false;
        break;
      }
    }
    if (full) rows.push(r);
  }

  for (let c = 0; c < size; c++) {
    let full = true;
    for (let r = 0; r < size; r++) {
      if (board[r][c] === null) {
        full = false;
        break;
      }
    }
    if (full) cols.push(c);
  }

  return { rows, cols };
}

export function previewLineClears(
  board: BoardGrid,
  piece: Pick<TrayPiece, 'cells' | 'color'>,
  anchorRow: number,
  anchorCol: number
): LineClearPreview {
  if (!canPlaceBlock(board, piece, anchorRow, anchorCol)) {
    return { rows: [], cols: [] };
  }
  const sim = cloneBoard(board);
  for (const offset of piece.cells) {
    sim[anchorRow + offset.r][anchorCol + offset.c] = { color: piece.color };
  }
  return findCompletedLines(sim);
}

export function isBoardEmpty(board: BoardGrid): boolean {
  for (let r = 0; r < board.length; r++) {
    for (let c = 0; c < board[r].length; c++) {
      if (board[r][c] !== null) return false;
    }
  }
  return true;
}

export function calculateScoreBreakdown(
  placedCount: number,
  linesCleared: number,
  prevCombo: number,
  isAllClear: boolean
): {
  basePoints: number;
  linePoints: number;
  comboBonus: number;
  allClearBonus: number;
  totalPoints: number;
  nextCombo: number;
} {
  const basePoints = placedCount;
  if (linesCleared === 0) {
    return {
      basePoints,
      linePoints: 0,
      comboBonus: 0,
      allClearBonus: 0,
      totalPoints: basePoints,
      nextCombo: 0,
    };
  }

  // Quadratic reward for simultaneous multi-line clears: 1->100, 2->250, 3->450, 4->700
  const linePoints = linesCleared * 100 + Math.max(0, linesCleared - 1) * linesCleared * 25;
  const nextCombo = prevCombo + 1;
  const comboBonus = nextCombo > 1 ? (nextCombo - 1) * 50 * linesCleared : 0;
  const allClearBonus = isAllClear ? ALL_CLEAR_BONUS + (nextCombo - 1) * 200 : 0;

  return {
    basePoints,
    linePoints,
    comboBonus,
    allClearBonus,
    totalPoints: basePoints + linePoints + comboBonus + allClearBonus,
    nextCombo,
  };
}

export function placeBlock(
  board: BoardGrid,
  piece: TrayPiece,
  anchorRow: number,
  anchorCol: number,
  prevCombo: number,
  timestamp: number = Date.now()
): PlacementResult | null {
  if (!canPlaceBlock(board, piece, anchorRow, anchorCol)) {
    return null;
  }

  const nextBoard = cloneBoard(board);
  for (const offset of piece.cells) {
    nextBoard[anchorRow + offset.r][anchorCol + offset.c] = {
      color: piece.color,
      placedAt: timestamp,
    };
  }

  const { rows: clearedRows, cols: clearedCols } = findCompletedLines(nextBoard);
  const clearedSet = new Set<string>();
  const clearedCells: CellCoord[] = [];

  for (const r of clearedRows) {
    for (let c = 0; c < nextBoard.length; c++) {
      const key = `${r},${c}`;
      if (!clearedSet.has(key)) {
        clearedSet.add(key);
        clearedCells.push({ r, c });
      }
      nextBoard[r][c] = null;
    }
  }
  for (const c of clearedCols) {
    for (let r = 0; r < nextBoard.length; r++) {
      const key = `${r},${c}`;
      if (!clearedSet.has(key)) {
        clearedSet.add(key);
        clearedCells.push({ r, c });
      }
      nextBoard[r][c] = null;
    }
  }

  const linesCleared = clearedRows.length + clearedCols.length;
  const allClear = linesCleared > 0 && isBoardEmpty(nextBoard);
  const breakdown = calculateScoreBreakdown(piece.cells.length, linesCleared, prevCombo, allClear);

  return {
    board: nextBoard,
    clearedRows,
    clearedCols,
    clearedCells,
    isAllClear: allClear,
    placedCount: piece.cells.length,
    linesCleared,
    pointsEarned: breakdown.totalPoints,
    basePoints: breakdown.basePoints,
    linePoints: breakdown.linePoints,
    comboBonus: breakdown.comboBonus,
    allClearBonus: breakdown.allClearBonus,
    nextCombo: breakdown.nextCombo,
  };
}

export function canPlaceAnywhere(board: BoardGrid, piece: { cells: readonly CellCoord[] }): boolean {
  const size = board.length;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (canPlaceBlock(board, piece, r, c)) {
        return true;
      }
    }
  }
  return false;
}

export function hasAnyValidMove(board: BoardGrid, tray: (TrayPiece | null)[]): boolean {
  for (const piece of tray) {
    if (piece && canPlaceAnywhere(board, piece)) {
      return true;
    }
  }
  return false;
}

let pieceSeq = 1;

function pickWeightedShape(
  pool: typeof BLOCK_SHAPES,
  rng: () => number,
  excludedSignatures: Set<string>
) {
  const filtered = pool.filter((s) => !excludedSignatures.has(shapeSignature(s.cells)));
  const candidates = filtered.length > 0 ? filtered : pool;
  const totalWeight = candidates.reduce((sum, item) => sum + item.weight, 0);
  let target = rng() * totalWeight;
  for (const item of candidates) {
    target -= item.weight;
    if (target <= 0) return item;
  }
  return candidates[candidates.length - 1];
}

export function generateTrayBlocks(
  board: BoardGrid,
  score: number,
  allClears: number,
  options?: {
    count?: number;
    excludeShapeIds?: string[];
    rng?: () => number;
    allowHigherTiers?: boolean;
  }
): TrayPiece[] {
  const count = options?.count ?? TRAY_SIZE;
  const rng = options?.rng ?? Math.random;
  const cycleIdx = getCycleIndex(score, allClears);
  const cycle = THEME_CYCLES[cycleIdx];
  const maxTier = options?.allowHigherTiers ? 3 : getMaxUnlockedTier(score, allClears);
  const pool = BLOCK_SHAPES.filter((s) => s.tier <= maxTier);

  const excludeIds = new Set(options?.excludeShapeIds ?? []);
  const usedSignatures = new Set<string>();
  const usedColors = new Set<string>();
  const pieces: TrayPiece[] = [];

  // Prefer not reusing excluded shapes so "Şekilleri Değiştir" always feels fresh
  const freshPool = pool.filter((s) => !excludeIds.has(s.id));
  const activePool = freshPool.length >= count ? freshPool : pool;

  for (let i = 0; i < count; i++) {
    const def = pickWeightedShape(activePool, rng, usedSignatures);
    const norm = normalizeCells(def.cells);
    usedSignatures.add(shapeSignature(norm.cells));

    const availableColors = cycle.colors.filter((col) => !usedColors.has(col));
    const colorPool = availableColors.length > 0 ? availableColors : cycle.colors;
    const color = colorPool[Math.floor(rng() * colorPool.length)];
    usedColors.add(color);

    pieces.push({
      instanceId: `p-${Date.now()}-${pieceSeq++}-${i}`,
      shapeId: def.id,
      cells: norm.cells,
      color,
      rows: norm.rows,
      cols: norm.cols,
    });
  }

  // Fair play guarantee: if at least one slot exists and none fit, swap first piece for a playable shape
  if (pieces.length > 0 && !pieces.some((p) => canPlaceAnywhere(board, p))) {
    const playable = BLOCK_SHAPES.filter((s) => canPlaceAnywhere(board, s));
    if (playable.length > 0) {
      const pick = playable[Math.floor(rng() * playable.length)];
      const norm = normalizeCells(pick.cells);
      pieces[0] = {
        ...pieces[0],
        shapeId: pick.id,
        cells: norm.cells,
        rows: norm.rows,
        cols: norm.cols,
      };
    }
  }

  return pieces;
}

export function getBestSnapAnchor(
  board: BoardGrid,
  piece: TrayPiece,
  rawRow: number,
  rawCol: number
): CellCoord | null {
  const roundedR = Math.round(rawRow);
  const roundedC = Math.round(rawCol);
  if (canPlaceBlock(board, piece, roundedR, roundedC)) {
    return { r: roundedR, c: roundedC };
  }
  // Small magnetic snap within 0.65 cells for forgiving touch drag
  const candidates: { r: number; c: number; dist: number }[] = [];
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      const r = roundedR + dr;
      const c = roundedC + dc;
      const dist = Math.hypot(r - rawRow, c - rawCol);
      if (dist <= 0.78 && canPlaceBlock(board, piece, r, c)) {
        candidates.push({ r, c, dist });
      }
    }
  }
  candidates.sort((a, b) => a.dist - b.dist);
  return candidates.length > 0 ? { r: candidates[0].r, c: candidates[0].c } : null;
}

export function createDemoBoard(): BoardGrid {
  const board = createEmptyBoard();
  const pattern: { r: number; c: number; color: TrayPiece['color'] }[] = [
    { r: 1, c: 2, color: 'amber' }, { r: 1, c: 3, color: 'amber' },
    { r: 2, c: 2, color: 'amber' }, { r: 2, c: 5, color: 'cobalt' },
    { r: 2, c: 6, color: 'cobalt' }, { r: 3, c: 5, color: 'cobalt' },
    { r: 3, c: 6, color: 'cobalt' }, { r: 4, c: 1, color: 'jade' },
    { r: 4, c: 2, color: 'jade' }, { r: 4, c: 3, color: 'jade' },
    { r: 5, c: 7, color: 'coral' }, { r: 6, c: 6, color: 'coral' },
    { r: 6, c: 7, color: 'coral' }, { r: 6, c: 8, color: 'coral' },
    { r: 7, c: 2, color: 'gold' }, { r: 7, c: 3, color: 'gold' },
    { r: 8, c: 2, color: 'gold' }, { r: 8, c: 3, color: 'gold' },
    { r: 8, c: 6, color: 'plum' }, { r: 8, c: 7, color: 'plum' },
  ];
  for (const p of pattern) {
    board[p.r][p.c] = { color: p.color };
  }
  return board;
}
