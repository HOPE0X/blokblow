import { useState } from 'react';
import { RotateCcw, Trophy, Award } from 'lucide-react';

interface GameOverModalProps {
  score: number;
  bestScore: number;
  isNewRecord: boolean;
  lines: number;
  maxCombo: number;
  allClears: number;
  initialPlayerName: string;
  onSaveName: (name: string) => void;
  onRestart: () => void;
  onOpenLeaderboard: () => void;
}

export function GameOverModal({
  score,
  bestScore,
  isNewRecord,
  lines,
  maxCombo,
  allClears,
  initialPlayerName,
  onSaveName,
  onRestart,
  onOpenLeaderboard,
}: GameOverModalProps) {
  const [name, setName] = useState(initialPlayerName);
  const [savedNotice, setSavedNotice] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveName(name);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1800);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/78 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Oyun Bitti"
    >
      <div className="animate-modal-in w-full max-w-sm rounded-2xl bg-[#141925] border border-[#273046] p-6 text-center shadow-2xl">
        {isNewRecord && (
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F0B44C] mb-2">
            <Award className="w-4 h-4" />
            <span>Yeni Rekor</span>
          </div>
        )}
        <h2 className="font-display text-2xl font-bold text-[#F2F4F8]">Oyun Bitti</h2>
        <p className="mt-1 text-sm text-[#8F99B0]">Yerleştirilebilecek başka blok kalmadı.</p>

        <div className="mt-5 py-4 rounded-xl bg-[#0F131D] border border-[#21283B]">
          <p className="text-xs font-medium text-[#7E88A0]">Toplam Puan</p>
          <p className="font-mono-nums mt-1 text-4xl font-bold text-[#F0B44C]">
            {score.toLocaleString('tr-TR')}
          </p>
          <p className="font-mono-nums mt-1 text-xs text-[#8F99B0]">
            En İyi: {bestScore.toLocaleString('tr-TR')}
          </p>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2 text-center">
          <div className="py-2.5 rounded-xl bg-[#181E2D]">
            <p className="font-mono-nums text-lg font-bold text-[#F2F4F8]">{lines}</p>
            <p className="text-[11px] text-[#7E88A0]">Satır</p>
          </div>
          <div className="py-2.5 rounded-xl bg-[#181E2D]">
            <p className="font-mono-nums text-lg font-bold text-[#F2F4F8]">
              {maxCombo > 0 ? `${maxCombo}x` : '—'}
            </p>
            <p className="text-[11px] text-[#7E88A0]">Kombo</p>
          </div>
          <div className="py-2.5 rounded-xl bg-[#181E2D]">
            <p className="font-mono-nums text-lg font-bold text-[#F2F4F8]">{allClears}</p>
            <p className="text-[11px] text-[#7E88A0]">Tam Temiz</p>
          </div>
        </div>

        {score > 0 && (
          <form onSubmit={handleSave} className="mt-4 flex gap-2">
            <label htmlFor="player-name-input" className="sr-only">
              Skor tablosu adı
            </label>
            <input
              id="player-name-input"
              type="text"
              maxLength={18}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Adınız"
              className="flex-1 min-h-[44px] rounded-xl bg-[#0F131D] border border-[#273046] px-3.5 text-sm text-[#F2F4F8] placeholder-[#667085] focus:outline-none focus:border-[#F0B44C]"
            />
            <button
              type="submit"
              className="min-h-[44px] px-4 rounded-xl bg-[#222A3E] text-sm font-medium text-[#F2F4F8] hover:bg-[#2B354E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {savedNotice ? 'Kaydedildi' : 'Kaydet'}
            </button>
          </form>
        )}

        <div className="mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            data-start="true"
            onClick={onRestart}
            className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#F0B44C] text-[#0E1015] font-display text-base font-bold hover:bg-[#F7C665] active:scale-[0.98] transition-all cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Tekrar Oyna
          </button>
          <button
            type="button"
            onClick={onOpenLeaderboard}
            className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#1C2233] border border-[#2A334B] text-sm font-medium text-[#E2E7F0] hover:bg-[#242C41] transition-colors cursor-pointer"
          >
            <Trophy className="w-4 h-4 text-[#F0B44C]" />
            Skor Tablosunu Gör
          </button>
        </div>
      </div>
    </div>
  );
}
