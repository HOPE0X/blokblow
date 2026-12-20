import { useState } from 'react';
import { Trophy, Trash2, X } from 'lucide-react';
import { LeaderboardEntry } from '../game/types';
import { formatEntryDate } from '../game/leaderboard';

interface LeaderboardModalProps {
  entries: LeaderboardEntry[];
  highlightId?: string | null;
  onClose: () => void;
  onClear: () => void;
}

export function LeaderboardModal({
  entries,
  highlightId,
  onClose,
  onClear,
}: LeaderboardModalProps) {
  const [confirmClear, setConfirmClear] = useState(false);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Yüksek Skor Tablosu"
    >
      <div
        className="animate-modal-in w-full max-w-md rounded-2xl bg-[#141925] border border-[#273046] shadow-2xl overflow-hidden flex flex-col max-h-[82vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#232B3F]">
          <div className="flex items-center gap-2.5">
            <Trophy className="w-5 h-5 text-[#F0B44C]" />
            <h2 className="font-display text-xl font-bold text-[#F2F4F8]">
              Yüksek Skor Tablosu
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Skor tablosunu kapat"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#98A2B8] hover:text-[#F2F4F8] hover:bg-[#1F273A] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {entries.length === 0 ? (
            <div className="py-12 text-center">
              <p className="font-display text-base font-medium text-[#C8D0E0]">
                Henüz kayıtlı skor yok
              </p>
              <p className="mt-1.5 text-sm text-[#7E88A0]">
                İlk oyununu tamamlayarak liderlik tablosunda yerini al.
              </p>
            </div>
          ) : (
            <ol className="divide-y divide-[#20273A]">
              {entries.map((entry, idx) => {
                const isHighlight = entry.id === highlightId;
                const rankColor =
                  idx === 0
                    ? 'text-[#F0B44C]'
                    : idx === 1
                    ? 'text-[#C8D3E5]'
                    : idx === 2
                    ? 'text-[#D48D5B]'
                    : 'text-[#6E7891]';

                return (
                  <li
                    key={entry.id}
                    className={`flex items-center gap-3 py-3 px-2 rounded-lg transition-colors ${
                      isHighlight ? 'bg-[#F0B44C]/10' : ''
                    }`}
                  >
                    <span
                      className={`font-mono-nums w-6 text-center text-sm font-bold shrink-0 ${rankColor}`}
                    >
                      {idx + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-[#F2F4F8] truncate">
                        {entry.name}
                      </p>
                      <p className="text-xs text-[#7E88A0] mt-0.5 truncate">
                        {entry.lines} satır
                        {entry.maxCombo > 1 ? ` · ${entry.maxCombo}x kombo` : ''}
                        {entry.allClears > 0 ? ` · ${entry.allClears} tam temiz` : ''}
                        {entry.date ? ` · ${formatEntryDate(entry.date)}` : ''}
                      </p>
                    </div>
                    <span className="font-mono-nums text-base font-bold text-[#F2F4F8] shrink-0">
                      {entry.score.toLocaleString('tr-TR')}
                    </span>
                  </li>
                );
              })}
            </ol>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-t border-[#232B3F] bg-[#111520]">
          {entries.length > 0 ? (
            confirmClear ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onClear();
                    setConfirmClear(false);
                  }}
                  className="min-h-[40px] px-3 rounded-lg bg-[#D96B5E] text-xs font-semibold text-white hover:bg-[#E27B6E] transition-colors cursor-pointer"
                >
                  Evet, sil
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="min-h-[40px] px-3 rounded-lg text-xs font-medium text-[#98A2B8] hover:text-[#F2F4F8] cursor-pointer"
                >
                  Vazgeç
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="min-h-[40px] inline-flex items-center gap-1.5 text-xs font-medium text-[#7E88A0] hover:text-[#EC958A] transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Listeyi Temizle
              </button>
            )
          ) : (
            <span className="text-xs text-[#667085]">Kayıtlar bu cihazda saklanır</span>
          )}

          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-5 rounded-xl bg-[#222A3E] text-sm font-medium text-[#F2F4F8] hover:bg-[#2B354E] transition-colors cursor-pointer"
          >
            Kapat
          </button>
        </div>
      </div>
    </div>
  );
}
