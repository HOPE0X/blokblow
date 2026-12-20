import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateScoreBreakdown,
  canPlaceBlock,
  createEmptyBoard,
  findCompletedLines,
  generateTrayBlocks,
  getCycleIndex,
  getMaxUnlockedTier,
  hasAnyValidMove,
  isBoardEmpty,
  placeBlock,
  previewLineClears,
} from './rules';
import { isRotatable, rotatePiece, shapeSignature } from './shapes';
import { ALL_CLEAR_BONUS, TrayPiece } from './types';

function makePiece(cells: { r: number; c: number }[], color: TrayPiece['color'] = 'amber'): TrayPiece {
  const maxR = Math.max(...cells.map((x) => x.r));
  const maxC = Math.max(...cells.map((x) => x.c));
  return {
    instanceId: 'test',
    shapeId: 'custom',
    cells,
    color,
    rows: maxR + 1,
    cols: maxC + 1,
  };
}

test('canPlaceBlock respects bounds and occupied cells', () => {
  const board = createEmptyBoard();
  const h3 = makePiece([{ r: 0, c: 0 }, { r: 0, c: 1 }, { r: 0, c: 2 }]);
  assert.equal(canPlaceBlock(board, h3, 0, 7), true);
  assert.equal(canPlaceBlock(board, h3, 0, 8), false);
  assert.equal(canPlaceBlock(board, h3, -1, 0), false);
  board[0][8] = { color: 'cobalt' };
  assert.equal(canPlaceBlock(board, h3, 0, 6), false);
});

test('placeBlock clears a completed row and awards combo points', () => {
  const board = createEmptyBoard();
  for (let c = 0; c < 9; c++) {
    board[4][c] = { color: 'cobalt' };
  }
  const dot = makePiece([{ r: 0, c: 0 }]);
  const preview = previewLineClears(board, dot, 4, 9);
  assert.deepEqual(preview.rows, [4]);
  assert.deepEqual(preview.cols, []);

  const res = placeBlock(board, dot, 4, 9, 1);
  assert.ok(res);
  assert.deepEqual(res.clearedRows, [4]);
  assert.equal(res.isAllClear, true);
  assert.equal(res.nextCombo, 2);
  // 1 base + 100 line + 50 combo + (1000 + 200) all-clear bonus = 1351
  assert.equal(res.allClearBonus, ALL_CLEAR_BONUS + 200);
  assert.equal(res.pointsEarned, 1351);
  assert.equal(isBoardEmpty(res.board), true);
});

test('simultaneous row and column clear scores quadratically and avoids duplicate cleared cells', () => {
  const board = createEmptyBoard();
  for (let i = 0; i < 10; i++) {
    if (i !== 3) {
      board[3][i] = { color: 'jade' };
      board[i][3] = { color: 'coral' };
    }
  }
  // Extra block so board is NOT empty after clearing
  board[0][0] = { color: 'amber' };

  const dot = makePiece([{ r: 0, c: 0 }]);
  const res = placeBlock(board, dot, 3, 3, 0);
  assert.ok(res);
  assert.deepEqual(res.clearedRows, [3]);
  assert.deepEqual(res.clearedCols, [3]);
  assert.equal(res.linesCleared, 2);
  assert.equal(res.clearedCells.length, 19);
  assert.equal(res.isAllClear, false);
  assert.equal(res.pointsEarned, 1 + 250);
  assert.deepEqual(findCompletedLines(res.board), { rows: [], cols: [] });
});

test('hasAnyValidMove detects game over accurately', () => {
  const board = createEmptyBoard();
  for (let r = 0; r < 10; r++) {
    for (let c = 0; c < 10; c++) {
      board[r][c] = { color: 'amber' };
    }
  }
  const sq2 = makePiece([{ r: 0, c: 0 }, { r: 0, c: 1 }, { r: 1, c: 0 }, { r: 1, c: 1 }]);
  assert.equal(hasAnyValidMove(board, [sq2, null, null]), false);
  board[5][5] = null;
  assert.equal(hasAnyValidMove(board, [sq2]), false);
  const dot = makePiece([{ r: 0, c: 0 }]);
  assert.equal(hasAnyValidMove(board, [sq2, dot]), true);
});

test('shape progression and morphing produce evolving distinct shapes', () => {
  const board = createEmptyBoard();
  assert.equal(getMaxUnlockedTier(0, 0), 1);
  assert.equal(getMaxUnlockedTier(350, 0), 2);
  assert.equal(getMaxUnlockedTier(950, 0), 3);
  assert.equal(getMaxUnlockedTier(50, 1), 3);

  assert.equal(getCycleIndex(0, 0), 0);
  assert.equal(getCycleIndex(600, 0), 1);
  assert.equal(getCycleIndex(1200, 0), 2);

  let seed = 42;
  const rng = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  const firstTray = generateTrayBlocks(board, 0, 0, { rng });
  assert.equal(firstTray.length, 3);
  const morphedTray = generateTrayBlocks(board, 1000, 1, {
    rng,
    excludeShapeIds: firstTray.map((p) => p.shapeId),
  });
  assert.equal(morphedTray.length, 3);
  for (const p of morphedTray) {
    assert.ok(!firstTray.some((prev) => prev.shapeId === p.shapeId));
  }
});

test('rotation preserves cell count and transforms asymmetric pieces', () => {
  const sq2 = makePiece([{ r: 0, c: 0 }, { r: 0, c: 1 }, { r: 1, c: 0 }, { r: 1, c: 1 }]);
  assert.equal(isRotatable(sq2), false);

  const lShape = makePiece([{ r: 0, c: 0 }, { r: 1, c: 0 }, { r: 1, c: 1 }]);
  assert.equal(isRotatable(lShape), true);
  const r1 = rotatePiece(lShape);
  assert.equal(r1.cells.length, 3);
  assert.notEqual(shapeSignature(r1.cells), shapeSignature(lShape.cells));
});

test('calculateScoreBreakdown resets combo when no line cleared', () => {
  const res = calculateScoreBreakdown(4, 0, 3, false);
  assert.equal(res.totalPoints, 4);
  assert.equal(res.nextCombo, 0);
});
