// ===== 报备 App =====
(function () {
  'use strict';

  // ===== 存储 Key =====
  const STORAGE_KEY = 'myspace_report_data';
  const BG_STORAGE_KEY = 'myspace_report_bg';
  const THEME_STORAGE_KEY = 'myspace_report_theme';
  const ACTIVE_BG_KEY = 'myspace_report_active_bg';
  const ACTIVE_THEME_KEY = 'myspace_report_active_theme';

  // ===== 内置美化方案 =====
  const BUILTIN_THEMES = [
    {
      name: '简约报纸风',
      css: '--theme-card-bg: rgba(248,245,240,0.95);\n--theme-card-blur: blur(0px);\n--theme-card-radius: 6px;\n--theme-card-border: 1.5px solid #c0b8a8;\n--theme-card-shadow: 3px 3px 0 rgba(0,0,0,0.15);\n--theme-font: Georgia, "Times New Roman", "Noto Serif SC", serif;\n--theme-title-font: Georgia, serif;\n--theme-loc-size: 0.72rem;\n--theme-loc-color: #4a4a4a;\n--theme-act-size: 1.05rem;\n--theme-act-color: #2a2a2a;\n--theme-st-size: 0.7rem;\n--theme-st-color: #666;\n--theme-we-size: 0.68rem;\n--theme-we-color: #777;\n--theme-mo-size: 0.78rem;\n--theme-mo-color: #555;\n--theme-time-size: 0.65rem;\n--theme-time-color: #999;\n--theme-btn-bg: #3a3a3a;\n--theme-btn-border: 1px solid #3a3a3a;\n--theme-btn-color: #f8f5f0;\n--theme-btn-size: 0.75rem;\n--theme-btn-radius: 3px;\n--theme-like-bg: #3a3a3a;\n--theme-like-border: 1px solid #3a3a3a;\n--theme-like-color: #f8f5f0;'
    },
    {
      name: '软萌小猫',
      css: '--theme-card-bg: rgba(255,245,250,0.88);\n--theme-card-blur: blur(18px) saturate(1.2);\n--theme-card-radius: 24px;\n--theme-card-border: 1.5px solid rgba(255,182,193,0.45);\n--theme-card-shadow: 0 4px 24px rgba(255,105,180,0.12), 0 1px 4px rgba(0,0,0,0.04);\n--theme-font: "Comic Sans MS", "Chalkboard SE", cursive, sans-serif;\n--theme-title-font: "Brush Script MT", cursive;\n--theme-loc-size: 0.75rem;\n--theme-loc-color: #ff69b4;\n--theme-act-size: 1.1rem;\n--theme-act-color: #ff1493;\n--theme-st-size: 0.72rem;\n--theme-st-color: #db7093;\n--theme-we-size: 0.7rem;\n--theme-we-color: #ffb6c1;\n--theme-mo-size: 0.8rem;\n--theme-mo-color: #c71585;\n--theme-time-size: 0.68rem;\n--theme-time-color: #ff69b4;\n--theme-btn-bg: rgba(255,182,193,0.5);\n--theme-btn-border: 1px solid rgba(255,105,180,0.35);\n--theme-btn-color: #fff;\n--theme-btn-size: 0.8rem;\n--theme-btn-radius: 20px;\n--theme-like-bg: rgba(255,105,180,0.35);\n--theme-like-border: 1px solid rgba(255,105,180,0.4);\n--theme-like-color: #fff;'
    }
  ];

  // ===== 默认数据 =====
  function getDefaultData() {
    return {
      replyLibrary: {
        location: [], activity: [], status: [], mood: [],
        weather: [], comments: [], images: []
      },
      history: [],
      favorites: []
    };
  }

  // ===== 状态 =====
  let data = loadData();
  let backgrounds = loadBackgrounds();
  let activeBg = loadActiveBg();
  let themes = loadThemes();
  let activeThemeName = loadActiveThemeName();
  let currentReport = null;
  const pageStack = [];

  // ========== 数据持久化 ==========

  function loadData() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const d = JSON.parse(raw);
        const def = getDefaultData();
        for (const key of Object.keys(def)) {
          if (d[key] === undefined) d[key] = def[key];
        }
        if (!d.replyLibrary) d.replyLibrary = def.replyLibrary;
        for (const key of Object.keys(def.replyLibrary)) {
          if (!d.replyLibrary[key]) d.replyLibrary[key] = [];
        }
        return d;
      }
    } catch (e) { /* ignore */ }
    return getDefaultData();
  }

  function saveData() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch (e) { /* ignore */ }
  }

  function loadBackgrounds() {
    try {
      const raw = localStorage.getItem(BG_STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (e) { return []; }
  }

  function saveBackgrounds() {
    try { localStorage.setItem(BG_STORAGE_KEY, JSON.stringify(backgrounds)); } catch (e) { /* ignore */ }
  }

  function loadActiveBg() {
    try { return localStorage.getItem(ACTIVE_BG_KEY) || null; } catch (e) { return null; }
  }

  function saveActiveBg() {
    try {
      if (activeBg) localStorage.setItem(ACTIVE_BG_KEY, activeBg);
      else localStorage.removeItem(ACTIVE_BG_KEY);
    } catch (e) { /* ignore */ }
  }

  function loadThemes() {
    try {
      const raw = localStorage.getItem(THEME_STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (e) { return []; }
  }

  function saveThemes() {
    try { localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(themes)); } catch (e) { /* ignore */ }
  }

  function loadActiveThemeName() {
    try { return localStorage.getItem(ACTIVE_THEME_KEY) || null; } catch (e) { return null; }
  }

  function saveActiveThemeName() {
    try {
      if (activeThemeName) localStorage.setItem(ACTIVE_THEME_KEY, activeThemeName);
      else localStorage.removeItem(ACTIVE_THEME_KEY);
    } catch (e) { /* ignore */ }
  }

  // ========== 工具函数 ==========

  function showToast(msg) {
    const toast = document.getElementById('toast');
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toast._timeout);
    toast._timeout = setTimeout(function () { toast.classList.remove('show'); }, 1800);
  }

  function randomPick(arr) {
    if (!arr || arr.length === 0) return '';
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function escapeHtml(str) {
    var div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  function setText(id, text) {
    var el = document.getElementById(id);
    if (el) el.textContent = text;
  }

  function formatDuration(minutes) {
    if (minutes < 60) return '预计持续' + minutes + '分钟';
    var h = Math.floor(minutes / 60);
    var m = minutes % 60;
    if (m === 0) return '预计持续' + h + '小时';
    return '预计持续' + h + '小时' + m + '分钟';
  }

  function formatEndTime(startTime, durationMinutes) {
    var parts = startTime.split(':');
    var h = parseInt(parts[0]) || 0;
    var m = parseInt(parts[1]) || 0;
    var total = h * 60 + m + durationMinutes;
    var eh = Math.floor(total / 60) % 24;
    var em = total % 60;
    return String(eh).padStart(2, '0') + ':' + String(em).padStart(2, '0');
  }

  function getNowTimeStr() {
    var now = new Date();
    return String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
  }

  // ========== 回复库操作 ==========

  function addReplyItem(category, text) {
    if (!text || !text.trim()) return;
    var lines = text.split('\n').filter(function (l) { return l.trim(); });
    if (lines.length === 0) return;
    for (var i = 0; i < lines.length; i++) {
      var line = lines[i].trim();
      if (data.replyLibrary[category].indexOf(line) === -1) {
        data.replyLibrary[category].push(line);
      }
    }
    saveData();
    updateCategoryCounts();
    showToast('已添加 ' + lines.length + ' 条');
  }

  function deleteReplyItem(category, index) {
    data.replyLibrary[category].splice(index, 1);
    saveData();
    updateCategoryCounts();
  }

  function addImageToLibrary(file) {
    var reader = new FileReader();
    reader.onload = function (e) {
      data.replyLibrary.images.push(e.target.result);
      saveData();
      updateCategoryCounts();
      renderImageGallery();
    };
    reader.readAsDataURL(file);
  }

  function deleteImageFromLibrary(index) {
    data.replyLibrary.images.splice(index, 1);
    saveData();
    updateCategoryCounts();
    renderImageGallery();
  }

  function updateCategoryCounts() {
    var cats = { location: '地点', activity: '活动', status: '状态', mood: '心声', weather: '天气', comments: '留言', images: '图片' };
    for (var key in cats) {
      var count = (data.replyLibrary[key] || []).length;
      var el = document.getElementById('reply-count-' + key);
      if (el) el.textContent = count + ' 条';
    }
  }

  // ========== 报备生成 ==========

  function makeReport() {
    var lib = data.replyLibrary;
    var now = new Date();
    var startH = String(now.getHours()).padStart(2, '0');
    var startM = String(now.getMinutes()).padStart(2, '0');
    var startTime = startH + ':' + startM;
    var durationMinutes = 30 + Math.floor(Math.random() * 450); // 30~480分钟
    var endTime = formatEndTime(startTime, durationMinutes);

    return {
      id: 'rpt_' + Date.now(),
      timestamp: now.getTime(),
      image: randomPick(lib.images) || '',
      location: randomPick(lib.location) || '未知地点',
      activity: randomPick(lib.activity) || '未知活动',
      status: randomPick(lib.status) || '',
      mood: randomPick(lib.mood) || '',
      weather: randomPick(lib.weather) || '未知天气',
      startTime: startTime,
      endTime: endTime,
      durationMinutes: durationMinutes,
      durationText: formatDuration(durationMinutes),
      earlyEndTime: null,
      favorited: false,
      comments: []
    };
  }

  function generateComments(report) {
    var lib = data.replyLibrary.comments;
    if (lib.length === 0) return [];
    var count = 1 + Math.floor(Math.random() * 5); // 1~5条
    count = Math.min(count, lib.length);
    var picked = [];
    var used = {};
    var startParts = report.startTime.split(':');
    var startMin = parseInt(startParts[0]) * 60 + parseInt(startParts[1]);
    var endMin = startMin + report.durationMinutes;

    while (picked.length < count) {
      var idx = Math.floor(Math.random() * lib.length);
      if (used[idx]) continue;
      used[idx] = true;
      var commentMin = startMin + Math.floor(Math.random() * (endMin - startMin));
      var ch = Math.floor(commentMin / 60) % 24;
      var cm = commentMin % 60;
      picked.push({
        text: lib[idx],
        time: String(ch).padStart(2, '0') + ':' + String(cm).padStart(2, '0')
      });
    }
    picked.sort(function (a, b) {
      return a.time.localeCompare(b.time);
    });
    return picked;
  }

  // ========== 主页面渲染 ==========

  function updateReportMain() {
    currentReport = makeReport();

    // 背景
    var bg = document.querySelector('.report-bg');
    if (bg) {
      var bgImg = activeBg || currentReport.image;
      if (bgImg) {
        bg.style.backgroundImage = 'url(' + bgImg + ')';
      } else {
        bg.style.backgroundImage = '';
        bg.style.background = 'linear-gradient(135deg, #667eea 0%, #764ba2 50%, #f093fb 100%)';
      }
    }

    // 预览图
    var previewImg = document.getElementById('report-preview-img');
    if (previewImg) {
      previewImg.src = currentReport.image || '';
      previewImg.style.display = currentReport.image ? 'block' : 'none';
    }

    // 卡片信息
    setText('report-location', currentReport.location);
    setText('report-activity', currentReport.activity);
    setText('report-status', currentReport.status);
    setText('report-weather', currentReport.weather);
    setText('report-mood', currentReport.mood);
    setText('report-starttime', currentReport.startTime);
    setText('report-duration', currentReport.durationText);

    // 点赞按钮状态
    var likeBtn = document.getElementById('glass-like-btn');
    if (likeBtn) {
      if (currentReport.favorited) {
        likeBtn.classList.add('liked');
      } else {
        likeBtn.classList.remove('liked');
      }
    }
  }

  function openReport() {
    var page = document.getElementById('page-report');
    if (page) page.classList.add('active');
    updateReportMain();
    applyActiveTheme();
  }

  function closeAllSubpages() {
    while (pageStack.length > 0) {
      popPage();
    }
    var page = document.getElementById('page-report');
    if (page) page.classList.remove('active');
  }

  // ========== 页面栈导航 ==========

  function pushPage(pageName) {
    pageStack.push(pageName);
    var el = document.getElementById(pageName);
    if (el) el.classList.add('active');
  }

  function popPage() {
    if (pageStack.length === 0) return;
    var pageName = pageStack.pop();
    var el = document.getElementById(pageName);
    if (el) el.classList.remove('active');
  }

  // ========== 历史/收藏渲染 ==========

  function renderTimelineCard(report) {
    return '<div class="timeline-card" data-report-id="' + report.id + '">' +
      (report.image
        ? '<img class="timeline-card-bg" src="' + report.image + '" alt="">'
        : '<div class="timeline-card-bg" style="background:linear-gradient(135deg,#4a5568,#2d3748)"></div>') +
      '<div class="timeline-card-overlay"></div>' +
      '<div class="timeline-card-content">' +
        '<div class="timeline-card-left">' +
          '<div class="timeline-card-location">' + escapeHtml(report.location) + '</div>' +
          '<div class="timeline-card-activity">' + escapeHtml(report.activity) + '</div>' +
          '<div class="timeline-card-endtime">' + escapeHtml(report.endTime) + ' 结束</div>' +
          (report.earlyEndTime ? '<div class="timeline-card-early">提前结束: ' + escapeHtml(report.earlyEndTime) + '</div>' : '') +
        '</div>' +
        '<div class="timeline-card-right">' +
          '<div class="timeline-card-starttime">' + escapeHtml(report.startTime) + '</div>' +
          '<button class="timeline-card-expand" data-action="expand">v</button>' +
        '</div>' +
      '</div>' +
      '<div class="timeline-card-detail">' +
        '<div class="detail-row">状态: ' + escapeHtml(report.status || '无') + '</div>' +
        '<div class="detail-row">天气: ' + escapeHtml(report.weather) + '</div>' +
        '<div class="detail-mood">心声: ' + escapeHtml(report.mood || '无') + '</div>' +
        '<div class="detail-row">持续时间: ' + escapeHtml(report.durationText) + '</div>' +
        '<button class="timeline-card-comment-btn" data-action="comments">查看留言 (' + (report.comments ? report.comments.length : 0) + ')</button>' +
      '</div>' +
    '</div>';
  }

  function renderHistory() {
    var body = document.getElementById('history-body');
    if (!body) return;
    if (data.history.length === 0) {
      body.innerHTML = '<div class="timeline-empty">暂无报备记录</div>';
      return;
    }
    var html = '';
    var lastDate = '';
    for (var i = 0; i < data.history.length; i++) {
      var r = data.history[i];
      var d = new Date(r.timestamp);
      var dateStr = d.getFullYear() + '.' + (d.getMonth() + 1) + '.' + d.getDate();
      if (dateStr !== lastDate) {
        html += '<div class="timeline-date">' + dateStr + '</div>';
        lastDate = dateStr;
      }
      html += renderTimelineCard(r);
    }
    body.innerHTML = html;
  }

  function renderFavorites() {
    var body = document.getElementById('favorites-body');
    if (!body) return;
    var favReports = data.history.filter(function (r) { return data.favorites.indexOf(r.id) !== -1; });
    if (favReports.length === 0) {
      body.innerHTML = '<div class="timeline-empty">暂无收藏</div>';
      return;
    }
    var html = '';
    var lastDate = '';
    for (var i = 0; i < favReports.length; i++) {
      var r = favReports[i];
      var d = new Date(r.timestamp);
      var dateStr = d.getFullYear() + '.' + (d.getMonth() + 1) + '.' + d.getDate();
      if (dateStr !== lastDate) {
        html += '<div class="timeline-date">' + dateStr + '</div>';
        lastDate = dateStr;
      }
      html += renderTimelineCard(r);
    }
    body.innerHTML = html;
  }

  // ========== 留言查看 ==========

  function viewComments(reportId) {
    var report = data.history.find(function (r) { return r.id === reportId; });
    if (!report) return;
    var list = document.getElementById('comments-list');
    if (!list) return;
    setText('comments-view-title', '留言 - ' + report.location);
    if (!report.comments || report.comments.length === 0) {
      list.innerHTML = '<div class="timeline-empty">暂无留言</div>';
    } else {
      list.innerHTML = report.comments.map(function (c) {
        return '<div class="comment-item"><div class="comment-text">' + escapeHtml(c.text) + '</div><div class="comment-time">' + escapeHtml(c.time) + '</div></div>';
      }).join('');
    }
    pushPage('report-comments-view');
  }

  // ========== 图片库渲染 ==========

  function renderImageGallery() {
    var gallery = document.getElementById('images-gallery');
    if (!gallery) return;
    var images = data.replyLibrary.images;
    if (images.length === 0) {
      gallery.innerHTML = '<div class="timeline-empty" style="grid-column:1/-1;">暂无图片，点击"添加"上传</div>';
      return;
    }
    gallery.innerHTML = images.map(function (img, i) {
      return '<div class="reply-image-item" data-img-index="' + i + '"><img src="' + img + '" alt=""></div>';
    }).join('');
  }

  // ========== 回复库字卡渲染 ==========

  function renderReplyCardsList(category) {
    var body = document.getElementById('reply-cards-list-body');
    var title = document.getElementById('reply-cards-list-title');
    if (!body) return;
    var catNames = { location: '地点', activity: '活动', status: '状态', mood: '心声', weather: '天气', comments: '留言' };
    if (title) title.textContent = catNames[category] || category;
    var items = data.replyLibrary[category] || [];
    if (items.length === 0) {
      body.innerHTML = '<div class="timeline-empty">暂无字卡</div>';
      return;
    }
    body.innerHTML = items.map(function (item, i) {
      return '<div class="reply-card-item"><div class="reply-card-text">' + escapeHtml(item) + '</div><button class="reply-card-delete" data-category="' + category + '" data-index="' + i + '" title="删除">⚝</button></div>';
    }).join('');
  }

  function openReplyCategory(category) {
    var catNames = { location: '地点', activity: '活动', status: '状态', mood: '心声', weather: '天气', comments: '留言' };
    var page = document.getElementById('reply-detail-page');
    if (page) page.setAttribute('data-category', category);
    setText('reply-detail-title', catNames[category] || category);
    var ta = document.getElementById('reply-detail-textarea');
    if (ta) ta.value = '';
    pushPage('reply-detail-page');
  }

  // ========== 背景管理 ==========

  function renderBackgroundGallery() {
    var gallery = document.getElementById('bg-gallery');
    if (!gallery) return;
    if (backgrounds.length === 0) {
      gallery.innerHTML = '<div class="timeline-empty">暂无背景，点击"添加"上传</div>';
      return;
    }
    gallery.innerHTML = backgrounds.map(function (bg, i) {
      return '<div class="bg-item">' +
        '<img src="' + bg.dataUrl + '" alt="">' +
        '<div class="bg-item-actions">' +
          '<button class="apply" data-bg-index="' + i + '">' + (bg.dataUrl === activeBg ? '已应用' : '应用') + '</button>' +
          '<button data-bg-index="' + i + '" data-action="delete-bg">删除</button>' +
        '</div>' +
      '</div>';
    }).join('');
  }

  function applyBackground(dataUrl) {
    activeBg = dataUrl;
    saveActiveBg();
    renderBackgroundGallery();
    updateReportMain();
    showToast('背景已应用');
  }

  function deleteBackground(index) {
    var bg = backgrounds[index];
    if (bg && bg.dataUrl === activeBg) {
      activeBg = null;
      saveActiveBg();
    }
    backgrounds.splice(index, 1);
    saveBackgrounds();
    renderBackgroundGallery();
    updateReportMain();
  }

  function resetBackground() {
    activeBg = null;
    saveActiveBg();
    renderBackgroundGallery();
    updateReportMain();
    showToast('背景已重置');
  }

  // ========== 美化方案管理 ==========

  function applyThemeCSS(css) {
    var card = document.getElementById('glass-card');
    if (!card) return;
    // 移除旧方案
    card.classList.remove('beautified');
    card.style.cssText = '';
    // 解析 CSS 变量
    var lines = css.split('\n');
    var vars = {};
    for (var i = 0; i < lines.length; i++) {
      var line = lines[i].trim();
      if (line.indexOf('--theme-') === 0) {
        var colonIdx = line.indexOf(':');
        if (colonIdx > 0) {
          var key = line.substring(0, colonIdx).trim();
          var value = line.substring(colonIdx + 1).trim().replace(/;$/, '');
          vars[key] = value;
        }
      }
    }
    // 应用到卡片
    for (var k in vars) {
      card.style.setProperty(k, vars[k]);
    }
    card.classList.add('beautified');
  }

  function applyActiveTheme() {
    if (activeThemeName) {
      // 查找方案
      var allThemes = themes.concat(BUILTIN_THEMES);
      var theme = allThemes.find(function (t) { return t.name === activeThemeName; });
      if (theme) {
        applyThemeCSS(theme.css);
      } else {
        resetThemeStyle();
      }
    } else {
      resetThemeStyle();
    }
  }

  function resetThemeStyle() {
    var card = document.getElementById('glass-card');
    if (!card) return;
    card.classList.remove('beautified');
    card.style.cssText = '';
  }

  function saveTheme(css, name) {
    if (!css || !css.trim()) return;
    if (!name) name = '方案 ' + (themes.length + 1);
    // 检查是否已存在同名
    var existing = themes.find(function (t) { return t.name === name; });
    if (existing) {
      existing.css = css.trim();
    } else {
      themes.push({ name: name, css: css.trim() });
    }
    saveThemes();
    showToast('方案已保存');
  }

  function renderThemeSchemes() {
    var list = document.getElementById('theme-schemes-list');
    if (!list) return;
    var allThemes = themes.concat(BUILTIN_THEMES);
    if (allThemes.length === 0) {
      list.innerHTML = '<div class="timeline-empty">暂无方案</div>';
      return;
    }
    list.innerHTML = allThemes.map(function (t) {
      var isActive = t.name === activeThemeName;
      return '<div class="theme-scheme-item">' +
        '<div class="theme-scheme-name">' + escapeHtml(t.name) + (isActive ? ' (当前)' : '') + '</div>' +
        '<div class="theme-scheme-actions">' +
          '<button class="apply" data-theme-name="' + escapeHtml(t.name) + '">' + (isActive ? '已应用' : '应用') + '</button>' +
          (themes.indexOf(t) !== -1 ? '<button data-theme-name="' + escapeHtml(t.name) + '" data-action="delete-theme">删除</button>' : '') +
        '</div>' +
      '</div>';
    }).join('');
  }

  function applyThemeByName(name) {
    activeThemeName = name;
    saveActiveThemeName();
    applyActiveTheme();
    renderThemeSchemes();
    showToast('方案已应用');
  }

  function deleteTheme(name) {
    themes = themes.filter(function (t) { return t.name !== name; });
    saveThemes();
    if (activeThemeName === name) {
      activeThemeName = null;
      saveActiveThemeName();
      resetThemeStyle();
    }
    renderThemeSchemes();
    showToast('方案已删除');
  }

  // ========== 事件绑定 ==========

  function bindEvents() {
    // ---- 报备主页 ----
    // 返回按钮
    var reportBack = document.getElementById('report-back');
    if (reportBack) {
      reportBack.addEventListener('click', function () {
        closeAllSubpages();
      });
    }

    // 设置按钮
    var settingsBtn = document.getElementById('report-settings-btn');
    if (settingsBtn) {
      settingsBtn.addEventListener('click', function () {
        pushPage('report-settings');
      });
    }

    // 𝓚𝓪𝓮𝓵𝓲𝓼 按钮
    var kaelisBtn = document.getElementById('glass-kaelis-btn');
    if (kaelisBtn) {
      kaelisBtn.addEventListener('click', function () {
        // 无实际意义，仅装饰
      });
    }

    // 点赞按钮
    var likeBtn = document.getElementById('glass-like-btn');
    if (likeBtn) {
      likeBtn.addEventListener('click', function () {
        if (!currentReport) return;
        // 检查是否已收藏
        var isFav = data.favorites.indexOf(currentReport.id) !== -1;
        if (isFav) {
          // 取消收藏
          data.favorites = data.favorites.filter(function (id) { return id !== currentReport.id; });
          // 更新历史中的 favorited
          var hr = data.history.find(function (r) { return r.id === currentReport.id; });
          if (hr) hr.favorited = false;
          saveData();
          likeBtn.classList.remove('liked');
          showToast('已取消收藏');
        } else {
          // 收藏：保存到历史
          currentReport.favorited = true;
          currentReport.comments = generateComments(currentReport);
          data.history.unshift(currentReport);
          data.favorites.push(currentReport.id);
          saveData();
          likeBtn.classList.add('liked');
          showToast('已收藏');
        }
      });
    }

    // ---- 设置页面 ----
    var settingsBack = document.getElementById('settings-back');
    if (settingsBack) {
      settingsBack.addEventListener('click', function () { popPage(); });
    }

    var settingsReply = document.getElementById('settings-reply');
    if (settingsReply) {
      settingsReply.addEventListener('click', function () {
        updateCategoryCounts();
        pushPage('report-reply-library');
      });
    }

    var settingsHistory = document.getElementById('settings-history');
    if (settingsHistory) {
      settingsHistory.addEventListener('click', function () {
        renderHistory();
        pushPage('report-history');
      });
    }

    var settingsFavorites = document.getElementById('settings-favorites');
    if (settingsFavorites) {
      settingsFavorites.addEventListener('click', function () {
        renderFavorites();
        pushPage('report-favorites');
      });
    }

    var settingsBg = document.getElementById('settings-bg');
    if (settingsBg) {
      settingsBg.addEventListener('click', function () {
        renderBackgroundGallery();
        pushPage('report-bg-settings');
      });
    }

    var settingsTheme = document.getElementById('settings-theme');
    if (settingsTheme) {
      settingsTheme.addEventListener('click', function () {
        var ta = document.getElementById('theme-textarea');
        if (ta) ta.value = '';
        pushPage('report-theme-settings');
      });
    }

    // ---- 回复库页面 ----
    var replyLibraryBack = document.getElementById('reply-library-back');
    if (replyLibraryBack) {
      replyLibraryBack.addEventListener('click', function () { popPage(); });
    }

    var replyCategories = ['location', 'activity', 'status', 'mood', 'weather', 'comments'];
    for (var c = 0; c < replyCategories.length; c++) {
      (function (cat) {
        var el = document.getElementById('reply-cat-' + cat);
        if (el) {
          el.addEventListener('click', function () {
            openReplyCategory(cat);
          });
        }
      })(replyCategories[c]);
    }

    // 图片分类
    var replyCatImages = document.getElementById('reply-cat-images');
    if (replyCatImages) {
      replyCatImages.addEventListener('click', function () {
        renderImageGallery();
        pushPage('reply-images-page');
      });
    }

    // ---- 回复库详情页 ----
    var replyDetailBack = document.getElementById('reply-detail-back');
    if (replyDetailBack) {
      replyDetailBack.addEventListener('click', function () { popPage(); });
    }

    var replyDetailAdd = document.getElementById('reply-detail-add');
    if (replyDetailAdd) {
      replyDetailAdd.addEventListener('click', function () {
        var page = document.getElementById('reply-detail-page');
        var cat = page ? page.getAttribute('data-category') : null;
        var text = document.getElementById('reply-detail-textarea');
        if (cat && text && text.value) {
          addReplyItem(cat, text.value);
          text.value = '';
        }
      });
    }

    var replyDetailView = document.getElementById('reply-detail-view');
    if (replyDetailView) {
      replyDetailView.addEventListener('click', function () {
        var page = document.getElementById('reply-detail-page');
        var cat = page ? page.getAttribute('data-category') : null;
        if (cat) {
          var listPage = document.getElementById('reply-cards-list');
          if (listPage) listPage.setAttribute('data-category', cat);
          renderReplyCardsList(cat);
          pushPage('reply-cards-list');
        }
      });
    }

    // ---- 字卡列表 ----
    var replyCardsListBack = document.getElementById('reply-cards-list-back');
    if (replyCardsListBack) {
      replyCardsListBack.addEventListener('click', function () { popPage(); });
    }

    var replyCardsListBody = document.getElementById('reply-cards-list-body');
    if (replyCardsListBody) {
      replyCardsListBody.addEventListener('click', function (e) {
        var btn = e.target.closest('.reply-card-delete');
        if (!btn) return;
        var cat = btn.dataset.category;
        var idx = parseInt(btn.dataset.index);
        if (cat && !isNaN(idx)) {
          deleteReplyItem(cat, idx);
          renderReplyCardsList(cat);
        }
      });
    }

    // ---- 图片管理页 ----
    var replyImagesBack = document.getElementById('reply-images-back');
    if (replyImagesBack) {
      replyImagesBack.addEventListener('click', function () { popPage(); });
    }

    var replyImagesAdd = document.getElementById('reply-images-add');
    if (replyImagesAdd) {
      replyImagesAdd.addEventListener('click', function () {
        var input = document.getElementById('reply-images-input');
        if (input) input.click();
      });
    }

    var replyImagesInput = document.getElementById('reply-images-input');
    if (replyImagesInput) {
      replyImagesInput.addEventListener('change', function (e) {
        var files = e.target.files;
        if (!files || files.length === 0) return;
        for (var i = 0; i < files.length; i++) {
          addImageToLibrary(files[i]);
        }
        e.target.value = '';
        showToast('已添加 ' + files.length + ' 张图片');
      });
    }

    var replyImagesGalleryBtn = document.getElementById('reply-images-gallery-btn');
    if (replyImagesGalleryBtn) {
      replyImagesGalleryBtn.addEventListener('click', function () {
        renderImageGallery();
      });
    }

    // 长按删除图片
    var longPressTimer = null;
    var pendingDeleteIndex = -1;

    function bindImageLongPress(container) {
      if (!container) return;
      container.addEventListener('touchstart', function (e) {
        var item = e.target.closest('.reply-image-item');
        if (!item) return;
        var idx = parseInt(item.dataset.imgIndex);
        longPressTimer = setTimeout(function () {
          pendingDeleteIndex = idx;
          var confirm = document.getElementById('img-delete-confirm');
          if (confirm) confirm.classList.add('active');
        }, 600);
      }, { passive: true });

      container.addEventListener('touchend', function () { clearTimeout(longPressTimer); });
      container.addEventListener('touchmove', function () { clearTimeout(longPressTimer); });

      container.addEventListener('mousedown', function (e) {
        var item = e.target.closest('.reply-image-item');
        if (!item) return;
        var idx = parseInt(item.dataset.imgIndex);
        longPressTimer = setTimeout(function () {
          pendingDeleteIndex = idx;
          var confirm = document.getElementById('img-delete-confirm');
          if (confirm) confirm.classList.add('active');
        }, 600);
      });
      container.addEventListener('mouseup', function () { clearTimeout(longPressTimer); });
      container.addEventListener('mouseleave', function () { clearTimeout(longPressTimer); });
    }

    bindImageLongPress(document.getElementById('images-gallery'));

    var imgDeleteYes = document.getElementById('img-delete-yes');
    if (imgDeleteYes) {
      imgDeleteYes.addEventListener('click', function () {
        if (pendingDeleteIndex >= 0) {
          deleteImageFromLibrary(pendingDeleteIndex);
          pendingDeleteIndex = -1;
        }
        var confirm = document.getElementById('img-delete-confirm');
        if (confirm) confirm.classList.remove('active');
      });
    }

    var imgDeleteNo = document.getElementById('img-delete-no');
    if (imgDeleteNo) {
      imgDeleteNo.addEventListener('click', function () {
        pendingDeleteIndex = -1;
        var confirm = document.getElementById('img-delete-confirm');
        if (confirm) confirm.classList.remove('active');
      });
    }

    // ---- 历史页面 ----
    var historyBack = document.getElementById('history-back');
    if (historyBack) {
      historyBack.addEventListener('click', function () { popPage(); });
    }

    var historyBody = document.getElementById('history-body');
    if (historyBody) {
      historyBody.addEventListener('click', function (e) {
        // 展开/收起
        var expandBtn = e.target.closest('[data-action="expand"]');
        if (expandBtn) {
          var card = expandBtn.closest('.timeline-card');
          if (card) card.classList.toggle('expanded');
          return;
        }
        // 查看留言
        var commentBtn = e.target.closest('[data-action="comments"]');
        if (commentBtn) {
          e.stopPropagation();
          var card = commentBtn.closest('.timeline-card');
          if (card) {
            viewComments(card.dataset.reportId);
          }
          return;
        }
      });
    }

    // ---- 收藏页面 ----
    var favoritesBack = document.getElementById('favorites-back');
    if (favoritesBack) {
      favoritesBack.addEventListener('click', function () { popPage(); });
    }

    var favoritesBody = document.getElementById('favorites-body');
    if (favoritesBody) {
      favoritesBody.addEventListener('click', function (e) {
        var expandBtn = e.target.closest('[data-action="expand"]');
        if (expandBtn) {
          var card = expandBtn.closest('.timeline-card');
          if (card) card.classList.toggle('expanded');
          return;
        }
        var commentBtn = e.target.closest('[data-action="comments"]');
        if (commentBtn) {
          e.stopPropagation();
          var card = commentBtn.closest('.timeline-card');
          if (card) {
            viewComments(card.dataset.reportId);
          }
          return;
        }
      });
    }

    // ---- 留言查看页 ----
    var commentsViewBack = document.getElementById('comments-view-back');
    if (commentsViewBack) {
      commentsViewBack.addEventListener('click', function () { popPage(); });
    }

    // ---- 背景设置页 ----
    var bgSettingsBack = document.getElementById('bg-settings-back');
    if (bgSettingsBack) {
      bgSettingsBack.addEventListener('click', function () { popPage(); });
    }

    var bgAddBtn = document.getElementById('bg-add-btn');
    if (bgAddBtn) {
      bgAddBtn.addEventListener('click', function () {
        var input = document.getElementById('bg-input');
        if (input) input.click();
      });
    }

    var bgInput = document.getElementById('bg-input');
    if (bgInput) {
      bgInput.addEventListener('change', function (e) {
        var files = e.target.files;
        if (!files || files.length === 0) return;
        var processed = 0;
        for (var i = 0; i < files.length; i++) {
          (function (file) {
            var reader = new FileReader();
            reader.onload = function (ev) {
              backgrounds.push({ dataUrl: ev.target.result });
              processed++;
              if (processed === files.length) {
                saveBackgrounds();
                renderBackgroundGallery();
                showToast('已添加 ' + files.length + ' 张背景');
              }
            };
            reader.readAsDataURL(file);
          })(files[i]);
        }
        e.target.value = '';
      });
    }

    var bgResetBtn = document.getElementById('bg-reset-btn');
    if (bgResetBtn) {
      bgResetBtn.addEventListener('click', function () {
        resetBackground();
      });
    }

    var bgGallery = document.getElementById('bg-gallery');
    if (bgGallery) {
      bgGallery.addEventListener('click', function (e) {
        var applyBtn = e.target.closest('.apply');
        if (applyBtn) {
          var idx = parseInt(applyBtn.dataset.bgIndex);
          if (!isNaN(idx) && backgrounds[idx]) {
            applyBackground(backgrounds[idx].dataUrl);
          }
          return;
        }
        var deleteBtn = e.target.closest('[data-action="delete-bg"]');
        if (deleteBtn) {
          var idx = parseInt(deleteBtn.dataset.bgIndex);
          if (!isNaN(idx)) {
            deleteBackground(idx);
          }
          return;
        }
      });
    }

    // ---- 美化设置页 ----
    var themeSettingsBack = document.getElementById('theme-settings-back');
    if (themeSettingsBack) {
      themeSettingsBack.addEventListener('click', function () { popPage(); });
    }

    var themeAddBtn = document.getElementById('theme-add-btn');
    if (themeAddBtn) {
      themeAddBtn.addEventListener('click', function () {
        var css = document.getElementById('theme-textarea');
        if (css && css.value.trim()) {
          saveTheme(css.value, '方案 ' + (themes.length + 1));
          css.value = '';
          showToast('方案已保存到方案列表');
        }
      });
    }

    var themeSchemesBtn = document.getElementById('theme-schemes-btn');
    if (themeSchemesBtn) {
      themeSchemesBtn.addEventListener('click', function () {
        renderThemeSchemes();
        pushPage('report-theme-schemes');
      });
    }

    var themeResetBtn = document.getElementById('theme-reset-btn');
    if (themeResetBtn) {
      themeResetBtn.addEventListener('click', function () {
        activeThemeName = null;
        saveActiveThemeName();
        resetThemeStyle();
        showToast('已重置为初始样式');
      });
    }

    var themeSaveBtn = document.getElementById('theme-save-btn');
    if (themeSaveBtn) {
      themeSaveBtn.addEventListener('click', function () {
        var css = document.getElementById('theme-textarea');
        if (css && css.value.trim()) {
          var name = '方案 ' + (themes.length + 1);
          saveTheme(css.value, name);
          activeThemeName = name;
          saveActiveThemeName();
          applyActiveTheme();
          css.value = '';
          showToast('方案已保存并应用');
        }
      });
    }

    // ---- 美化方案页 ----
    var themeSchemesBack = document.getElementById('theme-schemes-back');
    if (themeSchemesBack) {
      themeSchemesBack.addEventListener('click', function () { popPage(); });
    }

    var themeSchemesList = document.getElementById('theme-schemes-list');
    if (themeSchemesList) {
      themeSchemesList.addEventListener('click', function (e) {
        var applyBtn = e.target.closest('.apply');
        if (applyBtn) {
          var name = applyBtn.dataset.themeName;
          if (name) applyThemeByName(name);
          return;
        }
        var deleteBtn = e.target.closest('[data-action="delete-theme"]');
        if (deleteBtn) {
          var name = deleteBtn.dataset.themeName;
          if (name) deleteTheme(name);
          return;
        }
      });
    }

    // ---- 大图详情 ----
    var detailClose = document.getElementById('report-detail-close');
    if (detailClose) {
      detailClose.addEventListener('click', function () {
        var overlay = document.getElementById('report-detail-overlay');
        if (overlay) overlay.classList.remove('active');
      });
    }

    var detailOverlay = document.getElementById('report-detail-overlay');
    if (detailOverlay) {
      detailOverlay.addEventListener('click', function (e) {
        if (e.target === e.currentTarget) {
          e.currentTarget.classList.remove('active');
        }
      });
    }

    var detailSave = document.getElementById('report-detail-save');
    if (detailSave) {
      detailSave.addEventListener('click', function () {
        var img = document.getElementById('report-detail-img');
        if (!img || !img.src) return;
        var a = document.createElement('a');
        a.href = img.src;
        a.download = 'report_image_' + Date.now() + '.jpg';
        a.click();
        showToast('已保存');
      });
    }
  }

  // ========== 初始化 ==========

  function init() {
    // 确保内置方案存在
    var needSave = false;
    for (var i = 0; i < BUILTIN_THEMES.length; i++) {
      var bt = BUILTIN_THEMES[i];
      var exists = themes.find(function (t) { return t.name === bt.name; });
      if (!exists) {
        themes.push({ name: bt.name, css: bt.css });
        needSave = true;
      }
    }
    if (needSave) saveThemes();

    bindEvents();
    updateCategoryCounts();
    applyActiveTheme();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  // 暴露 API
  window.reportApp = {
    openReport: openReport,
    closeAllSubpages: closeAllSubpages,
    updateReportMain: updateReportMain,
    getData: function () { return data; }
  };
})();