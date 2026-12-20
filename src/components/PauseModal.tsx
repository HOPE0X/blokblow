import { Play, RotateCcw, Home } from 'lucide-react';

interface PauseModalProps {
  onResume: () => void;
  onRestart: () => void;
  onTitle: () => void;
}

export function PauseModal({ onResume, onRestart, onTitle }: PauseModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Oyun Duraklatıldı"
      onClick={onResume}
    >
      <div
        className="animate-modal-in w-full max-w-xs rounded-2xl bg-[#141925] border border-[#273046] p-6 text-center shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="font-display text-2xl font-bold text-[#F2F4F8]">Duraklatıldı</h2>
        <div className="mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#F0B44C] text-[#0E1015] font-display text-base font-bold hover:bg-[#F7C665] transition-colors cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            Devam Et
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#1D2436] border border-[#2B354D] text-sm font-medium text-[#E2E7F0] hover:bg-[#252E44] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Yeniden Başla
          </button>
          <button
            type="button"
            onClick={onTitle}
            className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl text-sm font-medium text-[#98A2B8] hover:text-[#F2F4F8] hover:bg-[#1A2030] transition-colors cursor-pointer"
          >
            <Home className="w-4 h-4" />
            Ana Ekran
          </button>
        </div>
      </div>
    </div>
  );
}
