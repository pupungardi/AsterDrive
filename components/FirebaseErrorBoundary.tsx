'use client';

import React from 'react';
import { AlertCircle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class FirebaseErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'Terjadi kesalahan saat memuat layanan Firebase.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('AsterDrive ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      let friendlyText = 'Terjadi gangguan saat menyinkronkan data dengan Firebase.';
      try {
        const parsed = JSON.parse(this.state.errorMessage) as { error?: string };
        if (parsed.error?.includes('Missing or insufficient permissions')) {
          friendlyText =
            'Akses Firestore ditolak oleh aturan keamanan. Pastikan email akun Anda telah terverifikasi.';
        } else if (parsed.error?.includes('Quota exceeded')) {
          friendlyText =
            'Kuota harian Firestore telah tercapai dan akan direset besok (tengah malam waktu Pasifik).';
        }
      } catch {
        // Non-JSON error message
      }

      return (
        <div className="min-h-screen w-full bg-[#0c0e14] text-slate-100 flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#11141d] border border-[#1e2433] rounded-2xl p-6 space-y-4 text-center shadow-2xl">
            <div className="w-12 h-12 rounded-xl bg-rose-500/10 border border-rose-500/25 flex items-center justify-center mx-auto text-rose-400">
              <AlertCircle className="w-6 h-6" />
            </div>
            <h2 className="font-display text-lg font-bold text-white">
              Koneksi Layanan Terhenti
            </h2>
            <p className="text-xs text-slate-400 leading-relaxed">{friendlyText}</p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, errorMessage: '' });
                if (typeof window !== 'undefined') {
                  window.location.reload();
                }
              }}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold bg-orange-500 hover:bg-orange-600 text-white rounded-lg transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Muat Ulang Halaman</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
