import { Play, Trophy, Volume2, VolumeX } from 'lucide-react';
import { KaroBlokLogo } from './KaroBlokLogo';
import { PWAInstallButton } from './PWAInstallButton';
import { BLOCK_PALETTE } from '../game/shapes';
import { createDemoBoard } from '../game/rules';

interface TitleScreenProps {
  bestScore: number;
  muted: boolean;
  onStart: () => void;
  onOpenLeaderboard: () => void;
  onToggleMute: () => void;
}

const DEMO_BOARD = createDemoBoard();

export function TitleScreen({
  bestScore,
  muted,
  onStart,
  onOpenLeaderboard,
  onToggleMute,
}: TitleScreenProps) {
  return (
    <main className="relative h-full w-full flex flex-col justify-between px-5 sm:px-8 py-5 sm:py-7 overflow-hidden">
      {/* Minimal top-right mute control */}
      <div className="flex items-center justify-end">
        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? 'Sesi aç' : 'Sesi kapat'}
          className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-[#161B28] border border-[#252D42] text-[#B0B9CE] hover:text-[#F2F4F8] hover:border-[#394563] transition-colors cursor-pointer"
        >
          {muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
        </button>
      </div>

      {/* Main split centerpiece */}
      <section className="flex-1 flex flex-col lg:flex-row items-center justify-center gap-8 lg:gap-16 max-w-5xl w-full mx-auto">
        {/* Left: Emblem, copy & primary CTA */}
        <div className="flex flex-col items-center lg:items-start text-center lg:text-left max-w-md">
          <KaroBlokLogo />
          <h1 className="font-display mt-4 text-2xl sm:text-3xl font-semibold text-[#E8ECF4] leading-snug text-balance">
            10×10 tahtaya blokları yerleştir, satırları patlat, rekorunu kır.
          </h1>
          <p className="mt-2.5 text-sm sm:text-base text-[#8D97AE]">
            Değişen geometrik şekiller, kombo serileri ve tüm tahtayı temizlediğinde ekstra kutlama bonusu.
          </p>

          {bestScore > 0 && (
            <p className="mt-4 text-sm text-[#A5B0C7]">
              En İyi Skor:{' '}
              <span className="font-mono-nums font-bold text-[#F0B44C]">
                {bestScore.toLocaleString('tr-TR')}
              </span>
            </p>
          )}

          <div className="mt-6 flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto">
            <button
              type="button"
              data-start="true"
              onClick={onStart}
              className="min-h-[52px] px-9 inline-flex items-center justify-center gap-2.5 rounded-xl bg-[#F0B44C] text-[#0E1015] font-display text-lg font-bold shadow-[0_8px_24px_rgba(240,180,76,0.22)] hover:bg-[#F7C766] active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Play className="w-5 h-5 fill-current" />
              Oyna
            </button>

            <button
              type="button"
              onClick={onOpenLeaderboard}
              className="min-h-[52px] px-6 inline-flex items-center justify-center gap-2 rounded-xl bg-[#161B28] border border-[#283148] text-[#E6EBF5] text-sm font-semibold hover:bg-[#1E2537] hover:border-[#3A4665] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Trophy className="w-4 h-4 text-[#F0B44C]" />
              Skor Tablosu
            </button>
          </div>

          <div className="mt-3">
            <PWAInstallButton />
          </div>
        </div>

        {/* Right: Sleek 10x10 preview centerpiece */}
        <div
          aria-hidden="true"
          className="relative w-[220px] h-[220px] sm:w-[290px] sm:h-[290px] lg:w-[340px] lg:h-[340px] shrink-0 rounded-2xl bg-[#141822] border border-[#252D42] p-2.5 sm:p-3 shadow-[0_24px_60px_rgba(0,0,0,0.45)]"
        >
          <div className="grid grid-cols-10 grid-rows-10 gap-[2px] sm:gap-[3px] w-full h-full">
            {DEMO_BOARD.flatMap((row, r) =>
              row.map((cell, c) => {
                if (!cell) {
                  return (
                    <div
                      key={`${r}-${c}`}
                      className="rounded-[22%] bg-[#1B202E] border border-[#22283A]"
                    />
                  );
                }
                const swatch = BLOCK_PALETTE[cell.color];
                return (
                  <div
                    key={`${r}-${c}`}
                    className="block-tile animate-ambient-tile"
                    style={{
                      backgroundColor: swatch.fill,
                      border: `1px solid ${swatch.border}`,
                      animationDelay: `${((r + c) % 7) * 0.28}s`,
                    }}
                  />
                );
              })
            )}
          </div>
        </div>
      </section>

      {/* Flat borderless bottom control hint */}
      <footer className="text-center text-xs text-[#6E7891] pb-safe">
        Sürükle &amp; bırak · Seçip tahtaya dokun · Şekilleri değiştir · R döndür
      </footer>
    </main>
  );
}
