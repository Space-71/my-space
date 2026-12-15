// ===== App 导航和页面切换 =====
(function () {
  'use strict';

  const pages = {
    home: document.getElementById('page-home'),
    music: document.getElementById('page-music'),
  };

  let currentPage = 'home';

  function navigateTo(pageName) {
    if (currentPage === pageName) return;
    if (!pages[pageName]) return;

    // 隐藏所有页面
    Object.values(pages).forEach(p => p?.classList.remove('active'));

    // 显示目标页面
    pages[pageName]?.classList.add('active');
    currentPage = pageName;

    // 滚动到顶部
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function goBack() {
    navigateTo('home');
  }

  // 首页 App 图标点击
  document.querySelector('.app-grid')?.addEventListener('click', (e) => {
    const icon = e.target.closest('.app-icon');
    if (!icon) return;
    const app = icon.dataset.app;

    switch (app) {
      case 'music':
        navigateTo('music');
        // 刷新音乐播放器 UI
        if (window.musicPlayer) window.musicPlayer.updateAllUI();
        break;
      case 'report':
        // 使用报备 App 的打开方法
        if (window.reportApp) {
          window.reportApp.openReport();
        }
        break;
      case 'chat':
        if (window.chatApp) {
          window.chatApp.openChat();
        } else {
          showToast('聊天模块加载中，请刷新页面后重试');
        }
        break;
      case 'moments':
        showToast('朋友圈功能即将上线');
        break;
      case 'mail':
        showToast('来信功能即将上线');
        break;
      case 'calendar':
        showToast('日历功能即将上线');
        break;
      case 'game':
        showToast('游戏功能即将上线');
        break;
      case 'settings':
        showToast('设置功能即将上线');
        break;
      case 'more':
        showToast('更多功能即将上线');
        break;
    }
  });

  // 音乐页面返回按钮
  document.getElementById('music-back')?.addEventListener('click', goBack);

  // Toast 辅助
  function showToast(msg) {
    const toast = document.getElementById('toast');
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toast._timeout);
    toast._timeout = setTimeout(() => toast.classList.remove('show'), 1800);
  }

  // 暴露导航 API
  window.appNav = {
    navigateTo,
    goBack,
    getCurrentPage: () => currentPage,
    showToast
  };
})();