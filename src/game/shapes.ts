import { BlockColorId, BlockShapeDef, CellCoord, PaletteSwatch, ThemeCycle, TrayPiece } from './types';

export const BLOCK_PALETTE: Record<BlockColorId, PaletteSwatch> = {
  amber: {
    id: 'amber',
    fill: '#E6923D',
    border: '#F2B26B',
    glow: 'rgba(230, 146, 61, 0.45)',
  },
  gold: {
    id: 'gold',
    fill: '#EAB949',
    border: '#F7D277',
    glow: 'rgba(234, 185, 73, 0.48)',
  },
  cobalt: {
    id: 'cobalt',
    fill: '#4B84D8',
    border: '#7BA8EB',
    glow: 'rgba(75, 132, 216, 0.45)',
  },
  jade: {
    id: 'jade',
    fill: '#2A9D8F',
    border: '#5CC4B7',
    glow: 'rgba(42, 157, 143, 0.45)',
  },
  coral: {
    id: 'coral',
    fill: '#D96B5E',
    border: '#EC958A',
    glow: 'rgba(217, 107, 94, 0.45)',
  },
  plum: {
    id: 'plum',
    fill: '#8E6BC4',
    border: '#B194DF',
    glow: 'rgba(142, 107, 196, 0.45)',
  },
  teal: {
    id: 'teal',
    fill: '#3BA3B8',
    border: '#6EC7D9',
    glow: 'rgba(59, 163, 184, 0.45)',
  },
  sage: {
    id: 'sage',
    fill: '#6DA668',
    border: '#92C78E',
    glow: 'rgba(109, 166, 104, 0.45)',
  },
};

export const THEME_CYCLES: ThemeCycle[] = [
  {
    index: 0,
    name: 'Klasik Şekiller',
    colors: ['amber', 'cobalt', 'jade', 'coral', 'gold'],
  },
  {
    index: 1,
    name: 'Geometrik Seri',
    colors: ['teal', 'plum', 'gold', 'coral', 'sage'],
  },
  {
    index: 2,
    name: 'Usta Koleksiyon',
    colors: ['plum', 'cobalt', 'amber', 'jade', 'teal', 'coral'],
  },
];

const c = (r: number, col: number): CellCoord => ({ r, c: col });

export const BLOCK_SHAPES: readonly BlockShapeDef[] = [
  // Tier 1: Classic foundational pieces
  { id: 'dot', name: 'Tekli', cells: [c(0, 0)], tier: 1, weight: 8 },
  { id: 'h2', name: 'Yatay 2', cells: [c(0, 0), c(0, 1)], tier: 1, weight: 10 },
  { id: 'v2', name: 'Dikey 2', cells: [c(0, 0), c(1, 0)], tier: 1, weight: 10 },
  { id: 'h3', name: 'Yatay 3', cells: [c(0, 0), c(0, 1), c(0, 2)], tier: 1, weight: 10 },
  { id: 'v3', name: 'Dikey 3', cells: [c(0, 0), c(1, 0), c(2, 0)], tier: 1, weight: 10 },
  { id: 'h4', name: 'Yatay 4', cells: [c(0, 0), c(0, 1), c(0, 2), c(0, 3)], tier: 1, weight: 7 },
  { id: 'v4', name: 'Dikey 4', cells: [c(0, 0), c(1, 0), c(2, 0), c(3, 0)], tier: 1, weight: 7 },
  { id: 'h5', name: 'Yatay 5', cells: [c(0, 0), c(0, 1), c(0, 2), c(0, 3), c(0, 4)], tier: 1, weight: 4 },
  { id: 'v5', name: 'Dikey 5', cells: [c(0, 0), c(1, 0), c(2, 0), c(3, 0), c(4, 0)], tier: 1, weight: 4 },
  { id: 'sq2', name: 'Kare 2x2', cells: [c(0, 0), c(0, 1), c(1, 0), c(1, 1)], tier: 1, weight: 11 },
  {
    id: 'sq3',
    name: 'Kare 3x3',
    cells: [
      c(0, 0), c(0, 1), c(0, 2),
      c(1, 0), c(1, 1), c(1, 2),
      c(2, 0), c(2, 1), c(2, 2),
    ],
    tier: 1,
    weight: 4,
  },
  { id: 'l2_a', name: 'Köşe A', cells: [c(0, 0), c(1, 0), c(1, 1)], tier: 1, weight: 8 },
  { id: 'l2_b', name: 'Köşe B', cells: [c(0, 0), c(0, 1), c(1, 0)], tier: 1, weight: 8 },
  { id: 'l2_c', name: 'Köşe C', cells: [c(0, 0), c(0, 1), c(1, 1)], tier: 1, weight: 8 },
  { id: 'l2_d', name: 'Köşe D', cells: [c(0, 1), c(1, 0), c(1, 1)], tier: 1, weight: 8 },

  // Tier 2: Geometric evolution (T, S, Z, Big L)
  { id: 'l3_a', name: 'Büyük L A', cells: [c(0, 0), c(1, 0), c(2, 0), c(2, 1), c(2, 2)], tier: 2, weight: 5 },
  { id: 'l3_b', name: 'Büyük L B', cells: [c(0, 0), c(0, 1), c(0, 2), c(1, 0), c(2, 0)], tier: 2, weight: 5 },
  { id: 'l3_c', name: 'Büyük L C', cells: [c(0, 0), c(0, 1), c(0, 2), c(1, 2), c(2, 2)], tier: 2, weight: 5 },
  { id: 'l3_d', name: 'Büyük L D', cells: [c(0, 2), c(1, 2), c(2, 0), c(2, 1), c(2, 2)], tier: 2, weight: 5 },
  { id: 't_up', name: 'T Şekli', cells: [c(0, 1), c(1, 0), c(1, 1), c(1, 2)], tier: 2, weight: 7 },
  { id: 't_down', name: 'Ters T', cells: [c(0, 0), c(0, 1), c(0, 2), c(1, 1)], tier: 2, weight: 7 },
  { id: 'z_h', name: 'Z Şekli', cells: [c(0, 0), c(0, 1), c(1, 1), c(1, 2)], tier: 2, weight: 6 },
  { id: 's_h', name: 'S Şekli', cells: [c(0, 1), c(0, 2), c(1, 0), c(1, 1)], tier: 2, weight: 6 },
  { id: 'rect_2x3', name: 'Dikdörtgen 2x3', cells: [c(0, 0), c(0, 1), c(0, 2), c(1, 0), c(1, 1), c(1, 2)], tier: 2, weight: 4 },
  { id: 'rect_3x2', name: 'Dikdörtgen 3x2', cells: [c(0, 0), c(0, 1), c(1, 0), c(1, 1), c(2, 0), c(2, 1)], tier: 2, weight: 4 },

  // Tier 3: Master shapes (Plus, U-cup, Diagonal, Short J/L)
  { id: 'plus', name: 'Artı', cells: [c(0, 1), c(1, 0), c(1, 1), c(1, 2), c(2, 1)], tier: 3, weight: 5 },
  { id: 'u_up', name: 'U Şekli', cells: [c(0, 0), c(0, 2), c(1, 0), c(1, 1), c(1, 2)], tier: 3, weight: 5 },
  { id: 'diag_2', name: 'Çapraz 2', cells: [c(0, 0), c(1, 1)], tier: 3, weight: 6 },
  { id: 'diag_2b', name: 'Ters Çapraz', cells: [c(0, 1), c(1, 0)], tier: 3, weight: 6 },
  { id: 'j_tall', name: 'J Kanca', cells: [c(0, 1), c(1, 1), c(2, 0), c(2, 1)], tier: 3, weight: 6 },
  { id: 'l_tall', name: 'L Kanca', cells: [c(0, 0), c(1, 0), c(2, 0), c(2, 1)], tier: 3, weight: 6 },
];

export function normalizeCells(cells: readonly CellCoord[]): {
  cells: CellCoord[];
  rows: number;
  cols: number;
} {
  let minR = Infinity;
  let minC = Infinity;
  for (const cell of cells) {
    if (cell.r < minR) minR = cell.r;
    if (cell.c < minC) minC = cell.c;
  }
  const shifted = cells.map((cell) => ({ r: cell.r - minR, c: cell.c - minC }));
  shifted.sort((a, b) => (a.r === b.r ? a.c - b.c : a.r - b.r));

  let maxR = 0;
  let maxC = 0;
  for (const cell of shifted) {
    if (cell.r > maxR) maxR = cell.r;
    if (cell.c > maxC) maxC = cell.c;
  }
  return {
    cells: shifted,
    rows: maxR + 1,
    cols: maxC + 1,
  };
}

export function rotateCellsCW(cells: readonly CellCoord[]): {
  cells: CellCoord[];
  rows: number;
  cols: number;
} {
  const rotated = cells.map((cell) => ({ r: cell.c, c: -cell.r }));
  return normalizeCells(rotated);
}

export function shapeSignature(cells: readonly CellCoord[]): string {
  const norm = normalizeCells(cells);
  return norm.cells.map((cell) => `${cell.r},${cell.c}`).join('|');
}

export function isRotatable(piece: TrayPiece): boolean {
  const rotated = rotateCellsCW(piece.cells);
  return shapeSignature(rotated.cells) !== shapeSignature(piece.cells);
}

export function rotatePiece(piece: TrayPiece): TrayPiece {
  const rotated = rotateCellsCW(piece.cells);
  return {
    ...piece,
    cells: rotated.cells,
    rows: rotated.rows,
    cols: rotated.cols,
  };
}
