// ===== 实时时钟 =====
(function () {
  const dateEl = document.getElementById('clock-date');
  const timeEl = document.getElementById('clock-time');
  const weekdayEl = document.getElementById('clock-weekday');

  const weekdays = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];

  function pad(n) {
    return String(n).padStart(2, '0');
  }

  function update() {
    const now = new Date();
    const y = now.getFullYear();
    const m = pad(now.getMonth() + 1);
    const d = pad(now.getDate());
    const h = pad(now.getHours());
    const min = pad(now.getMinutes());
    const w = weekdays[now.getDay()];

    if (dateEl) dateEl.textContent = `${y}年${m}月${d}日`;
    if (timeEl) timeEl.textContent = `${h}:${min}`;
    if (weekdayEl) weekdayEl.textContent = w;
  }

  update();
  setInterval(update, 1000);
})();