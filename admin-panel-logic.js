(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.AdminPanelLogic = api;
})(typeof globalThis !== 'undefined' ? globalThis : window, function () {
  'use strict';

  // Logika murni state panel admin (v94), tanpa DOM/Firebase supaya bisa
  // dites di Node. Bug yang diperbaiki: backend menjawab 401
  // ("Silakan login dulu.") padahal email admin tampil di panel, dan
  // banner macet di "Memeriksa koneksi backend…" karena jalur error
  // tidak pernah memperbarui mode/banner. Di sini setiap hasil fetch
  // dipetakan ke state akhir yang jelas — banner TIDAK PERNAH boleh
  // tertinggal di "checking" setelah fetch selesai/gagal.

  // Mode panel: 'checking' (sementara) | 'backend' | 'direct' |
  // 'error' | 'login-needed'. Selain checking, semuanya state akhir
  // dengan banner + tindakan berikutnya yang jelas.
  const MODES = ['checking', 'backend', 'direct', 'error', 'login-needed'];

  function isBackendOffError(err) {
    return !!err && (err.status === 503 || err.status === 0 ||
      err.code === 'backend_not_configured' || err.code === 'network_error' ||
      err.code === 'backend_unavailable' || err.code === 'timeout');
  }

  // Keputusan sebelum fetch daftar user, dari status auth hasil
  // pemulihan. input: { ready, isAdmin, email, uid }
  // - belum ready & belum ada identitas admin -> 'wait' (tunggu
  //   pemulihan, jangan simpulkan belum login)
  // - email admin ada (isAdmin) -> 'fetch' walau ready belum true:
  //   identitas admin yang sudah tampil di panel berarti sudah login
  // - ready tapi bukan admin/tidak ada email -> 'login-needed'
  function decidePanelLoad(input) {
    const o = input || {};
    if (o.isAdmin && o.email) return 'fetch';
    if (!o.ready) return 'wait';
    return 'login-needed';
  }

  // Petakan hasil fetch backend ke state panel akhir.
  // input: { ok:true } atau { ok:false, status, code, message }
  // -> { mode, banner, retry, directFallback }
  // - sukses                 -> backend
  // - 503/network/timeout    -> direct (fallback Firestore, alasan tampil)
  // - 401/403/lainnya        -> error dengan tombol coba lagi (+ opsi
  //                             mode langsung manual), banner menyebut
  //                             alasannya — bukan "Silakan login dulu"
  //                             mentah saat admin jelas sudah login.
  function panelStateForOutcome(input) {
    const o = input || {};
    if (o.ok) {
      return { mode: 'backend', banner: 'Terhubung ke backend ✓', retry: false, directFallback: false };
    }
    const err = { status: o.status, code: o.code };
    if (isBackendOffError(err)) {
      return {
        mode: 'direct',
        banner: 'Mode langsung (backend tidak terjangkau) — daftar & saldo lewat Firestore. Statistik, pengumuman, kode redeem, ban, dan reset save butuh backend.',
        retry: true, directFallback: true
      };
    }
    if (o.status === 401) {
      return {
        mode: 'error',
        banner: 'Backend menolak sesi login (401) walau kamu sudah login sebagai admin. Token sudah dicoba diperbarui otomatis — tap Muat ulang untuk coba lagi, atau pakai mode langsung.',
        retry: true, directFallback: true
      };
    }
    if (o.status === 403) {
      return {
        mode: 'error',
        banner: 'Backend menolak akses (403): akun ini tidak diakui sebagai admin oleh server. Tap Muat ulang untuk coba lagi, atau pakai mode langsung.',
        retry: true, directFallback: true
      };
    }
    return {
      mode: 'error',
      banner: 'Gagal memuat data admin' + (o.status ? ' (server menjawab ' + o.status + ')' : '') +
        '. Tap Muat ulang untuk coba lagi, atau pakai mode langsung.',
      retry: true, directFallback: true
    };
  }

  function loginNeededState() {
    return {
      mode: 'login-needed',
      banner: 'Silakan login Google sebagai admin dulu, lalu buka panel ini lagi.',
      retry: true, directFallback: false
    };
  }

  // Panel yang sedang terbuka harus memuat ulang sendiri bila identitas
  // auth berubah (login selesai / ganti akun) — tanpa perlu tutup-buka.
  // prev/next: { isAdmin, email, uid, ready }
  function shouldReloadOnAuthChange(prev, next, panelOpen) {
    if (!panelOpen || !next || !next.isAdmin || !next.email) return false;
    const p = prev || {};
    return p.uid !== next.uid || p.email !== next.email || !p.isAdmin;
  }

  // 401 dari backend layak dicoba sekali lagi dengan token yang
  // dipaksa refresh (token lama/kedaluwarsa di cache SDK).
  function shouldRetryWithFreshToken(err, alreadyRetried) {
    return !!err && err.status === 401 && !alreadyRetried;
  }

  return {
    MODES, isBackendOffError, decidePanelLoad, panelStateForOutcome,
    loginNeededState, shouldReloadOnAuthChange, shouldRetryWithFreshToken
  };
});
