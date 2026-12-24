(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Season = api;
})(typeof globalThis !== 'undefined' ? globalThis : window, function () {
  'use strict';

  // Event akhir tahun: 24 Desember – 2 Januari (tanggal Asia/Jakarta),
  // supaya pemain di Indonesia melihatnya pada hari yang sama.
  // Di luar jendela ini game tampil seperti biasa, tanpa perubahan apa pun.
  const jakartaParts = date => {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Jakarta', month: '2-digit', day: '2-digit'
    }).formatToParts(date);
    const get = type => Number(parts.find(p => p.type === type).value);
    return { month: get('month'), day: get('day') };
  };

  const isYearEnd = (date) => {
    const d = date instanceof Date ? date : new Date(date);
    if (Number.isNaN(d.getTime())) return false;
    const { month, day } = jakartaParts(d);
    return (month === 12 && day >= 24) || (month === 1 && day <= 2);
  };

  // Lampu gantung: deretan bohlam mengikuti lengkung kabel (parabola
  // dangkal) selebar layar. Murni geometri supaya bisa dites di Node.
  const LIGHT_COLORS = ['#ffd166', '#ff8fa3', '#8ecae6', '#b8f1cc', '#f4a261'];
  const lightString = (left, width, count, sag) => {
    const bulbs = [];
    const n = Math.max(2, Math.floor(count) || 2);
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      bulbs.push({
        x: left + t * width,
        // Kabel melengkung turun di tengah, naik lagi di ujung.
        y: 26 + sag * 4 * t * (1 - t),
        color: LIGHT_COLORS[i % LIGHT_COLORS.length],
        phase: i * 0.7
      });
    }
    return bulbs;
  };

  return { isYearEnd, lightString, LIGHT_COLORS };
});
