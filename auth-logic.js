(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.AuthLogic = api;
})(typeof globalThis !== 'undefined' ? globalThis : window, function () {
  'use strict';

  // Logika murni keputusan auth (tanpa DOM/Firebase) supaya bisa dites di
  // Node, sama seperti admin.js/train.js/vitals.js. firebase.js yang
  // menjalankan aksinya; modul ini hanya memutuskan.
  //
  // Aturan inti v93: sesi Google tidak boleh hilang karena refresh.
  // Login anonim HANYA boleh dibuat setelah pemulihan sesi awal benar-benar
  // selesai (persistence + hasil redirect + authStateReady) dan terbukti
  // tidak ada user. Sebelum itu statusnya "memulihkan", bukan "logout".

  const RESTORING_LABEL = 'Memulihkan sesi…';

  // 'google' = user permanen (login Google), 'anon' = tamu anonim,
  // 'none' = tidak ada user.
  function classifyUser(user) {
    if (!user) return 'none';
    return user.isAnonymous ? 'anon' : 'google';
  }

  // Keputusan boot dari status pemulihan + user hasil pemulihan.
  // input: { restored: boolean, user: object|null }
  // - belum restored        -> wait (tampilkan "Memulihkan sesi…",
  //                            JANGAN tampilkan ajakan login, JANGAN
  //                            buat sesi anonim yang bisa menimpa sesi
  //                            Google yang sedang dipulihkan)
  // - restored + google     -> keep-google (sesi dipertahankan, panel
  //                            admin langsung tersedia bila admin)
  // - restored + anon       -> keep-anon-guest (tamu tetap main, tombol
  //                            "Masuk Google" untuk upgrade akun)
  // - restored + none       -> sign-in-anonymous (fallback tamu, hanya
  //                            di titik ini anonim boleh dibuat)
  function decideAuthAction(input) {
    const restored = !!(input && input.restored);
    const kind = classifyUser(input && input.user);
    if (!restored) {
      return { action: 'wait', kind, showLoginPrompt: false, label: RESTORING_LABEL };
    }
    if (kind === 'google') {
      return { action: 'keep-google', kind, showLoginPrompt: false, label: '' };
    }
    if (kind === 'anon') {
      return { action: 'keep-anon-guest', kind, showLoginPrompt: true, label: 'Masuk Google' };
    }
    return { action: 'sign-in-anonymous', kind, showLoginPrompt: true, label: 'Masuk Google' };
  }

  // Cara login Google dari user saat ini:
  // - sudah Google -> already (tidak usah apa-apa)
  // - anonim       -> link (tautkan ke uid yang sama, save cloud tamu
  //                   tetap milik akun Google hasil tautan)
  // - tidak ada    -> sign-in
  function decideLoginMethod(user) {
    const kind = classifyUser(user);
    if (kind === 'google') return 'already';
    if (kind === 'anon') return 'link';
    return 'sign-in';
  }

  // Sinkronisasi save saat user (hasil pemulihan/login) terdeteksi.
  // Mempertahankan aturan merge yang sudah ada, ditambah forceCloud untuk
  // pindah dari tamu anonim ke akun Google yang SUDAH punya save cloud:
  // save cloud akun Google menang, save lokal tamu tidak menimpanya.
  // input: { hasRemote, remoteData, remoteAt, localData, localAt,
  //          alreadyRestored, forceCloud }
  // -> 'restore-cloud' | 'push-local' | 'noop'
  function decideSaveSync(input) {
    const o = input || {};
    const hasRemote = !!o.hasRemote && !!o.remoteData;
    if (hasRemote && o.remoteData !== o.localData) {
      if (o.forceCloud) return 'restore-cloud';
      if (!o.alreadyRestored && (Number(o.remoteAt) || 0) > (Number(o.localAt) || 0)) {
        return 'restore-cloud';
      }
    }
    if (o.localData) return 'push-local';
    return 'noop';
  }

  return {
    RESTORING_LABEL, classifyUser, decideAuthAction, decideLoginMethod,
    decideSaveSync
  };
});
