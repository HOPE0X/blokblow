import { useState } from 'react';
import { Download, Share, PlusSquare, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton({ variant = 'button' }: { variant?: 'button' | 'icon' }) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    if (variant === 'icon') {
      return (
        <button
          type="button"
          onClick={() => void install()}
          aria-label="Uygulamayı telefona yükle"
          title="Uygulamayı Yükle"
          className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-[#1A2030] border border-[#2C354C] text-[#F0B44C] hover:bg-[#222A3E] transition-colors cursor-pointer"
        >
          <Download className="w-5 h-5" />
        </button>
      );
    }

    return (
      <button
        type="button"
        onClick={() => void install()}
        className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#1C2233] border border-[#2E3852] px-5 py-2.5 text-sm font-medium text-[#F2F4F8] hover:border-[#F0B44C]/60 hover:bg-[#222A3E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        <Download className="w-4 h-4 text-[#F0B44C]" />
        Uygulamayı Yükle
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        {variant === 'icon' ? (
          <button
            type="button"
            onClick={() => setShowIOSGuide(true)}
            aria-label="iPhone veya iPad için kurulum"
            title="Ana Ekrana Ekle"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-[#1A2030] border border-[#2C354C] text-[#F0B44C] hover:bg-[#222A3E] transition-colors cursor-pointer"
          >
            <Download className="w-5 h-5" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setShowIOSGuide(true)}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#1C2233] border border-[#2E3852] px-5 py-2.5 text-sm font-medium text-[#F2F4F8] hover:border-[#F0B44C]/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-4 h-4 text-[#F0B44C]" />
            Ana Ekrana Ekle
          </button>
        )}

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              className="animate-modal-in w-full max-w-sm rounded-2xl bg-[#151A26] border border-[#293247] p-6 text-[#F2F4F8] shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-display text-lg font-semibold">Ana Ekrana Ekle</h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Kapat"
                  className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-[#98A2B8] hover:text-[#F2F4F8] hover:bg-[#222A3E] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <ol className="space-y-3 text-sm text-[#C8D0E0]">
                <li className="flex items-start gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#232A3E] text-xs font-semibold text-[#F0B44C]">1</span>
                  <span>
                    Safari araç çubuğundaki{' '}
                    <Share className="inline w-4 h-4 text-[#4B84D8] -mt-0.5 mx-0.5" />{' '}
                    <strong>Paylaş</strong> simgesine dokun.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#232A3E] text-xs font-semibold text-[#F0B44C]">2</span>
                  <span>
                    Aşağı kaydırıp{' '}
                    <PlusSquare className="inline w-4 h-4 text-[#2A9D8F] -mt-0.5 mx-0.5" />{' '}
                    <strong>Ana Ekrana Ekle</strong> seçeneğini seç.
                  </span>
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full min-h-[44px] rounded-xl bg-[#F0B44C] text-sm font-semibold text-[#0E1015] hover:bg-[#F7C766] transition-colors cursor-pointer"
              >
                Anladım
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
