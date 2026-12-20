export type GamePhase = 'title' | 'playing' | 'paused' | 'gameover';

export type BlockColorId =
  | 'amber'
  | 'gold'
  | 'cobalt'
  | 'jade'
  | 'coral'
  | 'plum'
  | 'teal'
  | 'sage';

export interface CellCoord {
  r: number;
  c: number;
}

export interface BlockShapeDef {
  id: string;
  name: string;
  cells: readonly CellCoord[];
  tier: 1 | 2 | 3;
  weight: number;
}

export interface TrayPiece {
  instanceId: string;
  shapeId: string;
  cells: CellCoord[];
  color: BlockColorId;
  rows: number;
  cols: number;
}

export interface BoardCell {
  color: BlockColorId;
  placedAt?: number;
}

export type BoardGrid = (BoardCell | null)[][];

export interface LineClearPreview {
  rows: number[];
  cols: number[];
}

export interface PlacementResult {
  board: BoardGrid;
  clearedRows: number[];
  clearedCols: number[];
  clearedCells: CellCoord[];
  isAllClear: boolean;
  placedCount: number;
  linesCleared: number;
  pointsEarned: number;
  basePoints: number;
  linePoints: number;
  comboBonus: number;
  allClearBonus: number;
  nextCombo: number;
}

export interface LeaderboardEntry {
  id: string;
  name: string;
  score: number;
  lines: number;
  maxCombo: number;
  allClears: number;
  date: string;
}

export interface FloatingScore {
  id: string;
  text: string;
  subtext?: string;
  row: number;
  col: number;
  tone: 'normal' | 'combo' | 'allclear';
}

export interface PaletteSwatch {
  id: BlockColorId;
  fill: string;
  border: string;
  glow: string;
}

export interface ThemeCycle {
  index: number;
  name: string;
  colors: BlockColorId[];
}

export const BOARD_SIZE = 10;
export const TRAY_SIZE = 3;
export const ALL_CLEAR_BONUS = 1000;
export const INITIAL_MORPH_CHARGES = 3;
export const MAX_MORPH_CHARGES = 5;
export const POINTS_PER_MORPH_CHARGE = 500;
export const POINTS_PER_CYCLE = 600;
