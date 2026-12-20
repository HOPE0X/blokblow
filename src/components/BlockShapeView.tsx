import { TrayPiece } from '../game/types';
import { BLOCK_PALETTE } from '../game/shapes';

interface BlockShapeViewProps {
  piece: TrayPiece;
  cellSize: number;
  gap?: number;
  dimmed?: boolean;
}

export function BlockShapeView({ piece, cellSize, gap = 2, dimmed = false }: BlockShapeViewProps) {
  const swatch = BLOCK_PALETTE[piece.color];
  const width = piece.cols * cellSize + (piece.cols - 1) * gap;
  const height = piece.rows * cellSize + (piece.rows - 1) * gap;

  return (
    <div
      className="relative transition-opacity duration-150"
      style={{
        width: `${width}px`,
        height: `${height}px`,
        opacity: dimmed ? 0.35 : 1,
      }}
    >
      {piece.cells.map((cell) => (
        <div
          key={`${cell.r}-${cell.c}`}
          className="block-tile absolute"
          style={{
            top: `${cell.r * (cellSize + gap)}px`,
            left: `${cell.c * (cellSize + gap)}px`,
            width: `${cellSize}px`,
            height: `${cellSize}px`,
            backgroundColor: swatch.fill,
            border: `1px solid ${swatch.border}`,
          }}
        />
      ))}
    </div>
  );
}
