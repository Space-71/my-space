// ===== 音乐播放器引擎 =====
(function () {
  'use strict';

  // ---- 数据存储 ----
  const STORAGE_KEY = 'myspace_music_data';

  function loadData() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) { /* ignore */ }
    return null;
  }

  function saveData(data) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) { /* ignore */ }
  }

  function getDefaultData() {
    return {
      songs: [],
      playlists: [{ id: 'default', name: '默认歌单' }],
      currentPlaylistId: 'default',
      favorites: [],
      playMode: 'list', // 'list' | 'single' | 'shuffle'
      currentIndex: -1,
      volume: 0.8,
      currentTime: 0
    };
  }

  let data = loadData() || getDefaultData();
  const audio = new Audio();
  let shuffleOrder = [];
  let isUserSeeking = false;

  // 网易云临时歌单源（内存，不写入本地存储，避免过期URL残留）
  // 结构: { [key]: { name, songs: [] } }
  const neteaseSources = {};

  function isNeteasePlaylist(pid) {
    return typeof pid === 'string' && pid.indexOf('ne:') === 0;
  }

  // ---- 工具函数 ----
  function getCurrentPlaylistSongs() {
    if (isNeteasePlaylist(data.currentPlaylistId)) {
      const key = data.currentPlaylistId.slice(3);
      return neteaseSources[key] ? neteaseSources[key].songs : [];
    }
    if (data.currentPlaylistId === 'favorites') {
      return data.songs.filter(s => data.favorites.includes(s.id));
    }
    if (data.currentPlaylistId === 'all') {
      return [...data.songs];
    }
    return data.songs.filter(s => s.playlistId === data.currentPlaylistId);
  }

  function getCurrentSong() {
    const songs = getCurrentPlaylistSongs();
    if (data.playMode === 'shuffle') {
      if (shuffleOrder.length === 0 && songs.length > 0) {
        shuffleOrder = songs.map((_, i) => i);
        // Fisher-Yates shuffle
        for (let i = shuffleOrder.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [shuffleOrder[i], shuffleOrder[j]] = [shuffleOrder[j], shuffleOrder[i]];
        }
      }
      if (data.currentIndex >= 0 && data.currentIndex < shuffleOrder.length) {
        const idx = shuffleOrder[data.currentIndex];
        return songs[idx] || null;
      }
      return null;
    }
    if (data.currentIndex >= 0 && data.currentIndex < songs.length) {
      return songs[data.currentIndex];
    }
    return null;
  }

  function generateId() {
    return 'song_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8);
  }

  function formatTime(seconds) {
    if (isNaN(seconds) || seconds < 0) return '00:00';
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
  }

  // ---- Toast ----
  function showToast(msg) {
    const toast = document.getElementById('toast');
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toast._timeout);
    toast._timeout = setTimeout(() => toast.classList.remove('show'), 1800);
  }

  // ---- 核心播放逻辑 ----
  function playSong(index) {
    const songs = getCurrentPlaylistSongs();
    if (songs.length === 0) {
      data.currentIndex = -1;
      audio.pause();
      audio.src = '';
      updateAllUI();
      return;
    }
    if (index < 0) index = 0;
    if (index >= songs.length) index = songs.length - 1;
    data.currentIndex = index;

    // 切换歌单时重新生成随机顺序
    if (data.playMode === 'shuffle' && shuffleOrder.length === 0) {
      shuffleOrder = songs.map((_, i) => i);
      for (let i = shuffleOrder.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffleOrder[i], shuffleOrder[j]] = [shuffleOrder[j], shuffleOrder[i]];
      }
    }

    const song = getCurrentSong();
    if (!song) return;

    // 网易云歌曲：按需解析播放地址（URL 有时效）
    if (song.neteaseId) {
      const needResolve = !song.url || !song.urlTs || (Date.now() - song.urlTs > 4 * 60 * 1000);
      if (needResolve) {
        showToast('正在获取播放地址...');
        updateAllUI();
        getNeteaseSongUrl(song.neteaseId).then((url) => {
          if (getCurrentSong() && getCurrentSong().id !== song.id) return; // 已切歌
          if (!url) {
            showToast('暂时无法获取播放地址（网易云风控/版权限制，请稍后重试）');
            return;
          }
          song.url = url;
          song.urlTs = Date.now();
          audio.src = url;
          audio.play().catch(() => showToast('无法播放该歌曲'));
          updateAllUI();
        });
        return;
      }
    }

    audio.src = song.url;
    audio.play().catch(() => {
      showToast('无法播放该音频链接');
    });
    updateAllUI();
  }

  function togglePlay() {
    const songs = getCurrentPlaylistSongs();
    if (songs.length === 0) {
      showToast('请先添加歌曲');
      return;
    }
    if (data.currentIndex < 0) {
      playSong(0);
      return;
    }
    if (audio.paused) {
      audio.play().catch(() => showToast('无法播放该音频链接'));
    } else {
      audio.pause();
    }
    updateAllUI();
  }

  function playNext() {
    const songs = getCurrentPlaylistSongs();
    if (songs.length === 0) return;
    let next = data.currentIndex + 1;
    if (next >= songs.length) next = 0;
    playSong(next);
  }

  function playPrev() {
    const songs = getCurrentPlaylistSongs();
    if (songs.length === 0) return;
    let prev = data.currentIndex - 1;
    if (prev < 0) prev = songs.length - 1;
    playSong(prev);
  }

  function setPlayMode(mode) {
    data.playMode = mode;
    shuffleOrder = [];
    saveData(data);
    updateAllUI();
  }

  function setVolume(vol) {
    data.volume = Math.max(0, Math.min(1, vol));
    audio.volume = data.volume;
    saveData(data);
    updateAllUI();
  }

  function seekTo(percent) {
    if (isNaN(audio.duration)) return;
    audio.currentTime = (percent / 100) * audio.duration;
  }

  // ---- 歌单操作 ----
  function switchPlaylist(playlistId) {
    data.currentPlaylistId = playlistId;
    data.currentIndex = -1;
    shuffleOrder = [];
    audio.pause();
    audio.src = '';
    saveData(data);
    updateAllUI();
  }

  function createPlaylist(name) {
    if (!name || !name.trim()) return;
    const id = 'pl_' + Date.now();
    data.playlists.push({ id, name: name.trim() });
    saveData(data);
    updateAllUI();
    showToast('歌单已创建');
  }

  function addSong(name, note, url, playlistId, coverUrl, neteaseId) {
    if (!name) return;
    if (!url && !neteaseId) return;
    const song = {
      id: generateId(),
      name: name.trim(),
      note: note ? note.trim() : '',
      url: url ? url.trim() : '',
      playlistId: playlistId || 'default',
      coverUrl: coverUrl || '',
      neteaseId: neteaseId || null,
      createdAt: Date.now()
    };
    data.songs.push(song);
    saveData(data);
    updateAllUI();
    showToast('歌曲已添加');
  }

  function deleteSong(songId) {
    data.songs = data.songs.filter(s => s.id !== songId);
    data.favorites = data.favorites.filter(id => id !== songId);
    if (data.currentIndex >= 0) {
      const songs = getCurrentPlaylistSongs();
      if (getCurrentSong()?.id === songId) {
        audio.pause();
        audio.src = '';
      }
      if (data.currentIndex >= songs.length) {
        data.currentIndex = songs.length - 1;
      }
    }
    saveData(data);
    updateAllUI();
  }

  function toggleFavorite(songId) {
    const idx = data.favorites.indexOf(songId);
    if (idx >= 0) {
      data.favorites.splice(idx, 1);
    } else {
      data.favorites.push(songId);
    }
    saveData(data);
    updateAllUI();
  }

  function isFavorite(songId) {
    return data.favorites.includes(songId);
  }

  // ---- UI 更新 ----
  const dom = {};
  function cacheDom() {
    // Mini player
    dom.miniTitle = document.getElementById('mini-title');
    dom.miniNote = document.getElementById('mini-note');
    dom.miniPlay = document.getElementById('mini-play');
    dom.miniPlayIcon = document.getElementById('mini-play-icon');
    dom.miniPrev = document.getElementById('mini-prev');
    dom.miniNext = document.getElementById('mini-next');
    dom.miniProgress = document.getElementById('mini-progress-bar');
    dom.miniAlbum = document.getElementById('mini-album');

    // Music page
    dom.musicSongTitle = document.getElementById('music-song-title');
    dom.musicSongNote = document.getElementById('music-song-note');
    dom.musicPlay = document.getElementById('music-play');
    dom.musicPlayIcon = document.getElementById('music-play-icon');
    dom.musicPrev = document.getElementById('music-prev');
    dom.musicNext = document.getElementById('music-next');
    dom.musicMode = document.getElementById('music-mode');
    dom.musicModeIcon = document.getElementById('music-mode-icon');
    dom.musicFav = document.getElementById('music-fav');
    dom.musicFavIcon = document.getElementById('music-fav-icon');
    dom.musicDisc = document.getElementById('music-disc');
    dom.musicCurrentTime = document.getElementById('music-current-time');
    dom.musicDuration = document.getElementById('music-duration');
    dom.musicProgressTrack = document.getElementById('music-progress-track');
    dom.musicProgressFill = document.getElementById('music-progress-fill');
    dom.musicProgressThumb = document.getElementById('music-progress-thumb');
    dom.musicVolumeTrack = document.getElementById('music-volume-track');
    dom.musicVolumeFill = document.getElementById('music-volume-fill');
    dom.musicVolumeThumb = document.getElementById('music-volume-thumb');
    dom.songList = document.getElementById('song-list');
    dom.playlistTabs = document.getElementById('playlist-tabs');
    dom.playModeButtons = document.querySelectorAll('.play-mode-bar .neu-btn-sm');
  }

  function updateMiniPlayer() {
    const song = getCurrentSong();
    const isPlaying = !audio.paused;

    if (dom.miniTitle) {
      dom.miniTitle.textContent = song ? song.name : '未在播放';
    }
    if (dom.miniNote) {
      dom.miniNote.textContent = song ? (song.note || '未知') : '点击音乐App添加歌曲';
    }
    if (dom.miniAlbum) {
      dom.miniAlbum.classList.toggle('playing', isPlaying);
      // 更新封面
      if (song && song.coverUrl) {
        let img = dom.miniAlbum.querySelector('img');
        if (!img) {
          img = document.createElement('img');
          dom.miniAlbum.appendChild(img);
        }
        img.src = song.coverUrl;
        dom.miniAlbum.classList.add('has-cover');
      } else {
        const img = dom.miniAlbum.querySelector('img');
        if (img) img.remove();
        dom.miniAlbum.classList.remove('has-cover');
      }
    }

    // Play/Pause icon
    const playPath = isPlaying ? 'M6 4h4v16H6V4zm8 0h4v16h-4V4z' : 'M8 5v14l11-7z';
    if (dom.miniPlayIcon) {
      dom.miniPlayIcon.setAttribute('d', playPath);
    }

    // Progress
    if (dom.miniProgress && audio.duration && !isNaN(audio.duration)) {
      dom.miniProgress.style.width = (audio.currentTime / audio.duration * 100) + '%';
    } else if (dom.miniProgress) {
      dom.miniProgress.style.width = '0%';
    }
  }

  function updateMusicPage() {
    const song = getCurrentSong();
    const isPlaying = !audio.paused;
    const songs = getCurrentPlaylistSongs();

    // Song info
    if (dom.musicSongTitle) {
      dom.musicSongTitle.textContent = song ? song.name : '未选择歌曲';
    }
    if (dom.musicSongNote) {
      dom.musicSongNote.textContent = song ? (song.note || '') : '';
    }

    // Play/Pause icon
    const playPath = isPlaying ? 'M6 4h4v16H6V4zm8 0h4v16h-4V4z' : 'M8 5v14l11-7z';
    if (dom.musicPlayIcon) {
      dom.musicPlayIcon.setAttribute('d', playPath);
    }

    // Disc animation
    if (dom.musicDisc) {
      dom.musicDisc.classList.toggle('playing', isPlaying);
      // 更新封面
      if (song && song.coverUrl) {
        let img = dom.musicDisc.querySelector('img');
        if (!img) {
          img = document.createElement('img');
          dom.musicDisc.appendChild(img);
        }
        img.src = song.coverUrl;
        dom.musicDisc.classList.add('has-cover');
      } else {
        const img = dom.musicDisc.querySelector('img');
        if (img) img.remove();
        dom.musicDisc.classList.remove('has-cover');
      }
    }

    // Time display
    if (dom.musicCurrentTime) {
      dom.musicCurrentTime.textContent = formatTime(audio.currentTime || 0);
    }
    if (dom.musicDuration) {
      dom.musicDuration.textContent = formatTime(audio.duration || 0);
    }

    // Progress bar
    if (audio.duration && !isNaN(audio.duration) && !isUserSeeking) {
      const pct = (audio.currentTime / audio.duration) * 100;
      if (dom.musicProgressFill) dom.musicProgressFill.style.width = pct + '%';
      if (dom.musicProgressThumb) dom.musicProgressThumb.style.left = pct + '%';
    } else if (!audio.duration || isNaN(audio.duration)) {
      if (dom.musicProgressFill) dom.musicProgressFill.style.width = '0%';
      if (dom.musicProgressThumb) dom.musicProgressThumb.style.left = '0%';
    }

    // Volume bar
    if (dom.musicVolumeFill) dom.musicVolumeFill.style.width = (data.volume * 100) + '%';
    if (dom.musicVolumeThumb) dom.musicVolumeThumb.style.left = (data.volume * 100) + '%';

    // Favorite button
    if (song && dom.musicFav) {
      dom.musicFav.classList.toggle('favorited', isFavorite(song.id));
    }

    // Play mode icon
    if (dom.musicMode) {
      dom.musicMode.classList.toggle('active', data.playMode !== 'list');
    }
    if (dom.musicModeIcon) {
      let path;
      switch (data.playMode) {
        case 'single':
          path = 'M7 7h10v2H7zm0 8h10v2H7zm4-6v4l4-2z';
          break;
        case 'shuffle':
          path = 'M4 6h16v2H4zm0 8h12v2H4zm0-4h8v2H4zm14-2v4l3-2z';
          break;
        default:
          path = 'M7 7h10v2H7zm0 8h10v2H7zm2-4l4 3-4 3V11z';
      }
      dom.musicModeIcon.setAttribute('d', path);
    }

    // Play mode buttons
    if (dom.playModeButtons) {
      dom.playModeButtons.forEach(btn => {
        btn.classList.toggle('active', btn.dataset.mode === data.playMode);
      });
    }

    // Song list
    renderSongList(songs);

    // Playlist tabs
    renderPlaylistTabs();
  }

  function renderSongList(songs) {
    if (!dom.songList) return;
    const currentSong = getCurrentSong();

    if (songs.length === 0) {
      dom.songList.innerHTML = '<div class="song-list-empty">暂无歌曲，点击右上角 + 添加</div>';
      return;
    }

    dom.songList.innerHTML = songs.map((song, idx) => {
      const isCurrent = currentSong && currentSong.id === song.id;
      const fav = isFavorite(song.id);
      const hasCover = song.coverUrl ? ' has-cover' : '';
      const coverContent = song.coverUrl
        ? `<img src="${escapeHtml(song.coverUrl)}" alt="">`
        : `<svg viewBox="0 0 24 24">${isCurrent ? '<path d="M3 9v6h4l5 5V4L7 9H3z" fill="currentColor"/>' : '<path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z" fill="currentColor"/>'}</svg>`;
      return `
        <div class="song-item ${isCurrent ? 'playing' : ''}" data-song-id="${song.id}" data-index="${idx}">
          <div class="song-item-icon${hasCover}">
            ${coverContent}
          </div>
          <div class="song-item-info">
            <div class="song-item-title">${escapeHtml(song.name)}</div>
            <div class="song-item-note">${escapeHtml(song.note || '无备注')}</div>
          </div>
          <div class="song-item-actions">
            <button class="neu-btn-icon fav-toggle" data-song-id="${song.id}" title="${fav ? '取消收藏' : '收藏'}">
              <svg viewBox="0 0 24 24"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" fill="${fav ? '#d48484' : 'none'}" stroke="${fav ? '#d48484' : 'currentColor'}" stroke-width="2"/></svg>
            </button>
            <button class="neu-btn-icon song-delete" data-song-id="${song.id}" title="删除">
              <svg viewBox="0 0 24 24"><line x1="5" y1="12" x2="19" y2="12" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg>
            </button>
          </div>
        </div>`;
    }).join('');
  }

  function renderPlaylistTabs() {
    if (!dom.playlistTabs) return;
    const tabs = [
      { id: 'all', name: '全部' },
      { id: 'favorites', name: '我的收藏' },
      ...data.playlists
    ];
    // 追加网易云临时歌单源
    Object.keys(neteaseSources).forEach((key) => {
      tabs.push({ id: 'ne:' + key, name: neteaseSources[key].name });
    });
    dom.playlistTabs.innerHTML = tabs.map(t => {
      const active = data.currentPlaylistId === t.id ? ' active' : '';
      return `<button class="neu-tab${active}" data-tab="${t.id}">${escapeHtml(t.name)}</button>`;
    }).join('');

    // Add "新建歌单" button
    dom.playlistTabs.innerHTML += '<button class="neu-tab" id="btn-new-playlist">+ 新建</button>';
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  function updateAllUI() {
    updateMiniPlayer();
    updateMusicPage();
  }

  // ---- 事件绑定 ----
  function bindEvents() {
    // Mini player
    dom.miniPlay?.addEventListener('click', togglePlay);
    dom.miniPrev?.addEventListener('click', playPrev);
    dom.miniNext?.addEventListener('click', playNext);

    // Music page controls
    dom.musicPlay?.addEventListener('click', togglePlay);
    dom.musicPrev?.addEventListener('click', playPrev);
    dom.musicNext?.addEventListener('click', playNext);

    // Play mode
    dom.musicMode?.addEventListener('click', () => {
      const modes = ['list', 'single', 'shuffle'];
      const idx = modes.indexOf(data.playMode);
      const next = modes[(idx + 1) % modes.length];
      setPlayMode(next);
      showToast({ list: '列表播放', single: '单曲循环', shuffle: '随机播放' }[next]);
    });

    // Play mode buttons
    document.querySelector('.play-mode-bar')?.addEventListener('click', (e) => {
      const btn = e.target.closest('.neu-btn-sm');
      if (!btn) return;
      setPlayMode(btn.dataset.mode);
    });

    // Favorite
    dom.musicFav?.addEventListener('click', () => {
      const song = getCurrentSong();
      if (!song) return;
      toggleFavorite(song.id);
      showToast(isFavorite(song.id) ? '已收藏' : '已取消收藏');
    });

    // Progress bar seeking
    dom.musicProgressTrack?.addEventListener('mousedown', (e) => {
      isUserSeeking = true;
      const rect = dom.musicProgressTrack.getBoundingClientRect();
      const pct = ((e.clientX - rect.left) / rect.width) * 100;
      if (dom.musicProgressFill) dom.musicProgressFill.style.width = pct + '%';
      if (dom.musicProgressThumb) dom.musicProgressThumb.style.left = pct + '%';
      seekTo(pct);
    });

    document.addEventListener('mouseup', () => {
      if (isUserSeeking) {
        isUserSeeking = false;
      }
    });

    dom.musicProgressTrack?.addEventListener('touchstart', (e) => {
      isUserSeeking = true;
      const rect = dom.musicProgressTrack.getBoundingClientRect();
      const pct = ((e.touches[0].clientX - rect.left) / rect.width) * 100;
      if (dom.musicProgressFill) dom.musicProgressFill.style.width = pct + '%';
      if (dom.musicProgressThumb) dom.musicProgressThumb.style.left = pct + '%';
      seekTo(pct);
    }, { passive: true });

    document.addEventListener('touchend', () => {
      if (isUserSeeking) {
        isUserSeeking = false;
      }
    });

    // Volume seeking
    dom.musicVolumeTrack?.addEventListener('mousedown', (e) => {
      const rect = dom.musicVolumeTrack.getBoundingClientRect();
      const vol = (e.clientX - rect.left) / rect.width;
      setVolume(vol);
    });

    dom.musicVolumeTrack?.addEventListener('touchstart', (e) => {
      const rect = dom.musicVolumeTrack.getBoundingClientRect();
      const vol = (e.touches[0].clientX - rect.left) / rect.width;
      setVolume(vol);
    }, { passive: true });

    // Song list interactions
    dom.songList?.addEventListener('click', (e) => {
      const songItem = e.target.closest('.song-item');
      const favBtn = e.target.closest('.fav-toggle');
      const delBtn = e.target.closest('.song-delete');

      if (favBtn) {
        e.stopPropagation();
        toggleFavorite(favBtn.dataset.songId);
        return;
      }

      if (delBtn) {
        e.stopPropagation();
        if (confirm('确定删除这首歌吗？')) {
          deleteSong(delBtn.dataset.songId);
        }
        return;
      }

      if (songItem) {
        const idx = parseInt(songItem.dataset.index);
        if (!isNaN(idx)) {
          playSong(idx);
        }
      }
    });

    // Playlist tabs
    dom.playlistTabs?.addEventListener('click', (e) => {
      const tab = e.target.closest('.neu-tab');
      if (!tab) return;
      if (tab.id === 'btn-new-playlist') {
        document.getElementById('playlist-modal-overlay').classList.add('active');
        return;
      }
      switchPlaylist(tab.dataset.tab);
    });

    // Audio events
    audio.addEventListener('timeupdate', () => {
      if (!isUserSeeking) {
        updateAllUI();
      }
    });

    audio.addEventListener('loadedmetadata', updateAllUI);
    audio.addEventListener('ended', () => {
      if (data.playMode === 'single') {
        audio.currentTime = 0;
        audio.play().catch(() => {});
      } else {
        playNext();
      }
    });

    audio.addEventListener('error', () => {
      showToast('音频加载失败，请检查链接');
      updateAllUI();
    });

    audio.addEventListener('play', updateAllUI);
    audio.addEventListener('pause', updateAllUI);
    audio.volume = data.volume;
  }

  // ---- 弹窗事件绑定 ----
  function bindModalEvents() {
    const modalOverlay = document.getElementById('modal-overlay');
    const modalCancel = document.getElementById('modal-cancel');
    const modalConfirm = document.getElementById('modal-confirm');
    const musicAddBtn = document.getElementById('music-add-btn');
    const inputPlaylist = document.getElementById('input-song-playlist');

    // 封面相关
    let coverDataUrl = '';
    const btnCoverFile = document.getElementById('btn-cover-file');
    const inputCoverFile = document.getElementById('input-cover-file');
    const inputCoverUrl = document.getElementById('input-cover-url');
    const coverFileName = document.getElementById('cover-file-name');
    const coverPreviewImg = document.getElementById('cover-preview-img');
    const coverPreviewPlaceholder = document.getElementById('cover-preview-placeholder');

    function updateCoverPreview(url) {
      if (url) {
        coverPreviewImg.src = url;
        coverPreviewImg.style.display = 'block';
        if (coverPreviewPlaceholder) coverPreviewPlaceholder.style.display = 'none';
      } else {
        coverPreviewImg.src = '';
        coverPreviewImg.style.display = 'none';
        if (coverPreviewPlaceholder) coverPreviewPlaceholder.style.display = '';
      }
    }

    function clearCoverFields() {
      coverDataUrl = '';
      if (inputCoverFile) inputCoverFile.value = '';
      if (inputCoverUrl) inputCoverUrl.value = '';
      if (coverFileName) coverFileName.textContent = '未选择文件';
      updateCoverPreview('');
    }

    // 选择文件按钮
    btnCoverFile?.addEventListener('click', () => {
      inputCoverFile?.click();
    });

    // 文件选择
    inputCoverFile?.addEventListener('change', () => {
      const file = inputCoverFile.files[0];
      if (!file) return;
      if (coverFileName) coverFileName.textContent = file.name;
      if (inputCoverUrl) inputCoverUrl.value = '';
      const reader = new FileReader();
      reader.onload = (e) => {
        coverDataUrl = e.target.result;
        updateCoverPreview(coverDataUrl);
      };
      reader.readAsDataURL(file);
    });

    // URL 输入预览
    inputCoverUrl?.addEventListener('input', () => {
      const url = inputCoverUrl.value.trim();
      if (url) {
        coverDataUrl = '';
        if (inputCoverFile) inputCoverFile.value = '';
        if (coverFileName) coverFileName.textContent = '未选择文件';
        updateCoverPreview(url);
      } else {
        updateCoverPreview('');
      }
    });

    // 打开添加歌曲弹窗
    musicAddBtn?.addEventListener('click', () => {
      // 更新歌单选项
      if (inputPlaylist) {
        inputPlaylist.innerHTML = data.playlists.map(p =>
          `<option value="${p.id}">${escapeHtml(p.name)}</option>`
        ).join('');
      }
      modalOverlay.classList.add('active');
      document.getElementById('input-song-name').value = '';
      document.getElementById('input-song-note').value = '';
      document.getElementById('input-song-url').value = '';
      clearCoverFields();
    });

    modalCancel?.addEventListener('click', () => {
      modalOverlay.classList.remove('active');
    });

    modalOverlay?.addEventListener('click', (e) => {
      if (e.target === modalOverlay) {
        modalOverlay.classList.remove('active');
      }
    });

    modalConfirm?.addEventListener('click', () => {
      const name = document.getElementById('input-song-name').value.trim();
      const note = document.getElementById('input-song-note').value.trim();
      const url = document.getElementById('input-song-url').value.trim();
      const plId = inputPlaylist?.value || 'default';

      // 优先使用本地文件 base64，其次使用 URL
      const finalCoverUrl = coverDataUrl || (inputCoverUrl ? inputCoverUrl.value.trim() : '');

      if (!name) { showToast('请输入歌名'); return; }
      if (!url) { showToast('请输入MP3链接'); return; }

      addSong(name, note, url, plId, finalCoverUrl);
      modalOverlay.classList.remove('active');
    });

    // 新建歌单弹窗
    const plModalOverlay = document.getElementById('playlist-modal-overlay');
    const plModalCancel = document.getElementById('playlist-modal-cancel');
    const plModalConfirm = document.getElementById('playlist-modal-confirm');

    plModalCancel?.addEventListener('click', () => {
      plModalOverlay.classList.remove('active');
    });

    plModalOverlay?.addEventListener('click', (e) => {
      if (e.target === plModalOverlay) {
        plModalOverlay.classList.remove('active');
      }
    });

    plModalConfirm?.addEventListener('click', () => {
      const name = document.getElementById('input-playlist-name').value.trim();
      if (!name) { showToast('请输入歌单名称'); return; }
      createPlaylist(name);
      plModalOverlay.classList.remove('active');
      document.getElementById('input-playlist-name').value = '';
    });
  }

  // ===== 网易云音乐 API 集成 =====
  const NETEASE_API = '/netease-api';
  const NETEASE_STORAGE = 'myspace_netease';
  
  function loadNeteaseState() {
    try {
      const raw = localStorage.getItem(NETEASE_STORAGE);
      return raw ? JSON.parse(raw) : { cookie: '', user: null };
    } catch (e) { return { cookie: '', user: null }; }
  }
  
  function saveNeteaseState(state) {
    localStorage.setItem(NETEASE_STORAGE, JSON.stringify(state));
  }
  
  let neteaseState = loadNeteaseState();

  function updateMusicSourceUI() {
    const hint = document.getElementById('music-source-hint');
    const status = document.getElementById('netease-status');
    const cloudBtn = document.getElementById('music-cloud-btn');
    const sourceText = document.querySelector('.music-source-text');
    
    if (neteaseState.user) {
      if (hint) { hint.textContent = '已登录'; hint.classList.add('logged-in'); }
      if (status) status.textContent = '已登录';
      if (cloudBtn) cloudBtn.style.display = '';
      if (sourceText) sourceText.textContent = neteaseState.user.nickname || '网易云音乐';
    } else {
      if (hint) { hint.textContent = '点击登录'; hint.classList.remove('logged-in'); }
      if (status) status.textContent = '未登录';
      if (cloudBtn) cloudBtn.style.display = 'none';
      if (sourceText) sourceText.textContent = '网易云音乐';
    }
  }

  // 打开音乐源选择
  function openMusicSource() {
    updateMusicSourceUI();
    if (neteaseState.user) {
      // 已登录 → 直接打开我的音乐库
      openNeteaseLibrary();
      return;
    }
    document.getElementById('music-source-overlay').classList.add('active');
  }

  // 打开网易云扫码登录
  async function openNeteaseLogin() {
    document.getElementById('music-source-overlay').classList.remove('active');
    const overlay = document.getElementById('qr-login-overlay');
    overlay.classList.add('active');
    document.getElementById('qr-loading').style.display = 'block';
    document.getElementById('qr-code-img').style.display = 'none';
    document.getElementById('qr-expired').style.display = 'none';
    document.getElementById('qr-success').style.display = 'none';
    await generateQRCode();
  }

  let qrKey = '';
  let qrTimer = null;

  async function generateQRCode() {
    try {
      const keyRes = await fetch(NETEASE_API + '/login/qr/key?timestamp=' + Date.now());
      const keyData = await keyRes.json();
      if (!keyData.data || !keyData.data.unikey) throw new Error('获取key失败');
      qrKey = keyData.data.unikey;

      const qrRes = await fetch(NETEASE_API + '/login/qr/create?key=' + qrKey + '&qrimg=true&timestamp=' + Date.now());
      const qrData = await qrRes.json();
      if (!qrData.data || !qrData.data.qrimg) throw new Error('获取二维码失败');

      document.getElementById('qr-loading').style.display = 'none';
      document.getElementById('qr-code-img').style.display = 'block';
      document.getElementById('qr-code-img').src = qrData.data.qrimg;
      
      // 轮询扫码状态
      if (qrTimer) clearInterval(qrTimer);
      qrTimer = setInterval(checkQRStatus, 3000);
    } catch (e) {
      document.getElementById('qr-loading').textContent = '加载失败: ' + e.message;
    }
  }

  function setQrStatus(text) {
    const el = document.getElementById('qr-status');
    if (el) el.textContent = text;
  }

  async function checkQRStatus() {
    try {
      const res = await fetch(NETEASE_API + '/login/qr/check?key=' + encodeURIComponent(qrKey) + '&timestamp=' + Date.now());
      const data = await res.json();

      if (data.code === 800) {
        // 二维码过期
        clearInterval(qrTimer);
        document.getElementById('qr-code-img').style.display = 'none';
        document.getElementById('qr-expired').style.display = 'block';
        setQrStatus('二维码已过期，请刷新');
      } else if (data.code === 801) {
        setQrStatus('等待扫码...');
      } else if (data.code === 802) {
        setQrStatus('已扫码，请在手机端点击确认登录');
      } else if (data.code === 803) {
        // 登录成功：Set-Cookie 已被浏览器 cookie 罐自动保存，直接校验账号
        clearInterval(qrTimer);
        document.getElementById('qr-code-img').style.display = 'none';
        document.getElementById('qr-success').style.display = 'block';
        setQrStatus('登录成功，正在同步你的音乐...');

        let ok = await fetchNeteaseUser(true);
        // 偶发时 cookie 尚未生效，重试一次
        if (!ok) {
          await new Promise(r => setTimeout(r, 800));
          ok = await fetchNeteaseUser(true);
        }
        if (!ok) {
          setQrStatus('登录校验失败，请刷新二维码重试');
          return;
        }
        updateMusicSourceUI();
        // 自动打开我的音乐库
        setTimeout(() => {
          document.getElementById('qr-login-overlay').classList.remove('active');
          showToast('网易云音乐登录成功');
          openNeteaseLibrary();
        }, 900);
      }
    } catch (e) {
      console.error('QR check error:', e);
    }
  }

  async function fetchNeteaseUser(silent) {
    try {
      const res = await fetch(NETEASE_API + '/user/account?timestamp=' + Date.now(), { credentials: 'same-origin' });
      const data = await res.json();
      if (data && data.profile) {
        neteaseState.user = {
          id: data.profile.userId,
          nickname: data.profile.nickname,
          avatar: data.profile.avatarUrl
        };
        saveNeteaseState(neteaseState);
        return true;
      }
      if (!silent) showToast('登录状态已失效');
      return false;
    } catch (e) {
      console.error('fetch user error:', e);
      return false;
    }
  }

  // 网易云搜索
  async function searchNetease(keyword) {
    const res = await fetch(NETEASE_API + '/search?keywords=' + encodeURIComponent(keyword) + '&limit=20&realIP=116.25.146.177&timestamp=' + Date.now(), { credentials: 'same-origin' });
    const data = await res.json();
    if (data.code === -462) throw new Error('网易云触发风控验证，请稍后重试');
    return data.result ? data.result.songs || [] : [];
  }

  // 获取歌曲播放URL（旧接口 + 中国realIP，规避 /song/url/v1 的风控验证与地区版权限制）
  async function getNeteaseSongUrl(songId) {
    const fetchOnce = () => fetch(
      NETEASE_API + '/song/url?id=' + songId + '&br=320000&realIP=116.25.146.177&timestamp=' + Date.now(),
      { credentials: 'same-origin' }
    ).then(r => r.json()).catch(() => null);

    let data = await fetchOnce();
    // 命中风控验证(-462)时，稍等重试一次（真实使用逐首播放，远低于批量频率）
    if (data && data.code === -462) {
      await new Promise(r => setTimeout(r, 1200));
      data = await fetchOnce();
    }
    if (data && data.data && data.data[0] && data.data[0].url) {
      return data.data[0].url;
    }
    return null;
  }

  // ---- 网易云歌曲统一转换 ----
  function toNeSong(s) {
    const artists = (s.ar || s.artists || []).map(a => a.name).join('/');
    const cover = (s.al && s.al.picUrl) || (s.album && s.album.picUrl) || '';
    return {
      id: 'ne_' + s.id,
      neteaseId: s.id,
      name: s.name,
      note: artists || (s.reason || '网易云音乐'),
      coverUrl: cover,
      url: '',
      urlTs: 0
    };
  }

  function neFetch(path) {
    const sep = path.indexOf('?') >= 0 ? '&' : '?';
    const url = NETEASE_API + path + sep + 'timestamp=' + Date.now();
    // 依赖浏览器同源 cookie 罐，自动携带网易云登录 cookie(含设备cookie)，更完整
    return fetch(url, { credentials: 'same-origin' }).then(r => r.json());
  }

  // ---- 我的音乐库 ----
  async function openNeteaseLibrary() {
    if (!neteaseState.user) {
      openNeteaseLogin();
      return;
    }
    const overlay = document.getElementById('netease-library-overlay');
    if (!overlay) return;
    overlay.classList.add('active');
    renderNeteaseProfile();
    const listEl = document.getElementById('netease-playlist-list');
    if (listEl) listEl.innerHTML = '<div class="song-list-empty">加载歌单中...</div>';
    await loadNeteasePlaylists();
  }

  function renderNeteaseProfile() {
    const el = document.getElementById('netease-profile');
    if (!el) return;
    const u = neteaseState.user || {};
    el.innerHTML =
      (u.avatar ? '<img class="netease-profile-avatar" src="' + escapeHtml(u.avatar) + '?param=80y80" alt="">' : '<div class="netease-profile-avatar"></div>') +
      '<div class="netease-profile-name">' + escapeHtml(u.nickname || '网易云用户') + '</div>' +
      '<button class="neu-btn-sm" id="netease-logout-btn">退出</button>';
    document.getElementById('netease-logout-btn')?.addEventListener('click', neteaseLogout);
  }

  async function neteaseLogout() {
    // 通知服务端清除登录 cookie
    try { await fetch(NETEASE_API + '/logout?timestamp=' + Date.now(), { credentials: 'same-origin' }); } catch (e) { /* ignore */ }
    neteaseState = { cookie: '', user: null };
    saveNeteaseState(neteaseState);
    // 清理临时歌单源
    Object.keys(neteaseSources).forEach(k => delete neteaseSources[k]);
    if (isNeteasePlaylist(data.currentPlaylistId)) {
      data.currentPlaylistId = 'all';
      saveData(data);
    }
    updateMusicSourceUI();
    updateAllUI();
    document.getElementById('netease-library-overlay')?.classList.remove('active');
    showToast('已退出网易云登录');
  }

  async function loadNeteasePlaylists() {
    const listEl = document.getElementById('netease-playlist-list');
    if (!listEl || !neteaseState.user) return;
    try {
      const res = await neFetch('/user/playlist?uid=' + neteaseState.user.id + '&limit=100');
      const playlists = (res.playlist || []);
      if (playlists.length === 0) {
        listEl.innerHTML = '<div class="song-list-empty">没有找到歌单</div>';
        return;
      }
      listEl.innerHTML = playlists.map(pl => {
        const cover = pl.coverImgUrl || '';
        const count = pl.trackCount || 0;
        return '<div class="netease-playlist-item" data-pid="' + pl.id + '" data-name="' + escapeHtml(pl.name) + '">' +
          (cover ? '<img class="netease-playlist-cover" src="' + escapeHtml(cover) + '?param=80y80" alt="">' : '<div class="netease-playlist-cover"></div>') +
          '<div class="netease-playlist-info"><div class="netease-playlist-name">' + escapeHtml(pl.name) + '</div><div class="netease-playlist-count">' + count + ' 首</div></div>' +
          '<span class="netease-playlist-arrow">›</span></div>';
      }).join('');
      listEl.querySelectorAll('.netease-playlist-item').forEach(item => {
        item.addEventListener('click', () => {
          playNeteasePlaylist(item.dataset.pid, item.dataset.name);
        });
      });
    } catch (e) {
      listEl.innerHTML = '<div class="song-list-empty">歌单加载失败：' + escapeHtml(e.message) + '</div>';
    }
  }

  // 播放指定歌单
  async function playNeteasePlaylist(pid, name) {
    showToast('加载歌单：' + name);
    try {
      const res = await neFetch('/playlist/track/all?id=' + pid + '&limit=500');
      const songs = (res.songs || []).map(toNeSong);
      if (songs.length === 0) { showToast('该歌单暂无歌曲'); return; }
      switchToNeteaseSource('pl_' + pid, name || '网易云歌单', songs);
    } catch (e) {
      showToast('歌单加载失败：' + e.message);
    }
  }

  // 私人漫游
  async function playPersonalFm() {
    showToast('正在开启私人漫游...');
    try {
      const res = await neFetch('/personal_fm');
      const songs = (res.data || []).map(toNeSong);
      if (songs.length === 0) { showToast('私人漫游暂无可播放歌曲'); return; }
      switchToNeteaseSource('fm_' + Date.now(), '私人漫游', songs);
    } catch (e) {
      showToast('私人漫游加载失败：' + e.message);
    }
  }

  // 我喜欢的音乐
  async function playLikedSongs() {
    try {
      const res = await neFetch('/user/playlist?uid=' + neteaseState.user.id + '&limit=100');
      const liked = (res.playlist || []).find(pl => pl.specialType === 5);
      if (!liked) { showToast('未找到“我喜欢的音乐”歌单'); return; }
      playNeteasePlaylist(liked.id, '我喜欢的音乐');
    } catch (e) {
      showToast('加载失败：' + e.message);
    }
  }

  // 切换到一个网易云临时歌单源并开始播放
  function switchToNeteaseSource(key, name, songs) {
    neteaseSources[key] = { name, songs };
    data.currentPlaylistId = 'ne:' + key;
    data.currentIndex = -1;
    shuffleOrder = [];
    saveData(data);
    document.getElementById('netease-library-overlay')?.classList.remove('active');
    updateAllUI();
    playSong(0);
    showToast('正在播放：' + name + '（' + songs.length + '首）');
  }

  // 把一首网易云歌曲加入本地歌单（按需解析地址，neteaseId 保留以便重新解析）
  function addNeteaseToLocal(songData, playlistId) {
    const artist = songData.artist || '';
    addSong(songData.name, artist, '', playlistId || 'default', songData.cover || '', songData.id);
    showToast('已添加到歌单');
  }

  // ---- 添加到歌单弹层 ----
  let pendingAddSong = null;

  function openAddToPlaylist(songData) {
    pendingAddSong = songData;
    const overlay = document.getElementById('netease-add-overlay');
    if (!overlay) return;
    document.getElementById('netease-add-song-name').textContent = '歌曲：' + (songData.name || '') + (songData.artist ? ' - ' + songData.artist : '');
    const listEl = document.getElementById('netease-add-list');
    listEl.innerHTML = data.playlists.map(pl =>
      '<div class="netease-playlist-item" data-plid="' + pl.id + '">' +
      '<div class="netease-playlist-info"><div class="netease-playlist-name">' + escapeHtml(pl.name) + '</div></div>' +
      '<span class="netease-playlist-arrow">›</span></div>'
    ).join('');
    listEl.querySelectorAll('.netease-playlist-item').forEach(item => {
      item.addEventListener('click', () => {
        if (!pendingAddSong) return;
        addNeteaseToLocal(pendingAddSong, item.dataset.plid);
        overlay.classList.remove('active');
        pendingAddSong = null;
      });
    });
    document.getElementById('netease-new-pl-name').value = '';
    overlay.classList.add('active');
  }

  function createPlaylistAndAdd() {
    const input = document.getElementById('netease-new-pl-name');
    const name = input.value.trim();
    if (!name) { showToast('请输入歌单名称'); return; }
    const id = 'pl_' + Date.now();
    data.playlists.push({ id, name });
    saveData(data);
    if (pendingAddSong) addNeteaseToLocal(pendingAddSong, id);
    document.getElementById('netease-add-overlay').classList.remove('active');
    pendingAddSong = null;
    updateAllUI();
    showToast('已创建歌单并添加');
  }

  // 显示网易云搜索弹窗
  function openNeteaseSearch() {
    const overlay = document.getElementById('netease-search-overlay');
    overlay.classList.add('active');
    document.getElementById('netease-search-results').innerHTML = '<div class="song-list-empty">输入关键词搜索网易云歌曲</div>';
    document.getElementById('netease-search-input').value = '';
    setTimeout(() => document.getElementById('netease-search-input').focus(), 100);
  }

  // 执行搜索
  async function doNeteaseSearch() {
    const keyword = document.getElementById('netease-search-input').value.trim();
    if (!keyword) return;
    const container = document.getElementById('netease-search-results');
    container.innerHTML = '<div class="song-list-empty">搜索中...</div>';

    let songs = [];
    try {
      songs = await searchNetease(keyword);
    } catch (e) {
      container.innerHTML = '<div class="song-list-empty">搜索失败：' + escapeHtml(e.message) + '</div>';
      return;
    }
    if (songs.length === 0) {
      container.innerHTML = '<div class="song-list-empty">未找到相关歌曲</div>';
      return;
    }

    const songPayloads = songs.map(s => ({
      id: s.id,
      name: s.name,
      artist: (s.ar || s.artists || []).map(a => a.name).join('/'),
      cover: (s.al && s.al.picUrl) || ''
    }));

    container.innerHTML = songPayloads.map(sp => {
      const cover = sp.cover;
      const dataAttr = escapeHtml(JSON.stringify(sp));
      return '<div class="netease-search-result-item" data-song="' + dataAttr + '">' +
        (cover ? '<img class="netease-search-result-cover" src="' + escapeHtml(cover) + '?param=80y80" onerror="this.style.display=\'none\'">' : '') +
        '<div class="netease-search-result-info"><div class="netease-search-result-name">' + escapeHtml(sp.name) + '</div><div class="netease-search-result-artist">' + escapeHtml(sp.artist) + '</div></div>' +
        '<button class="netease-search-result-add" title="添加到歌单">＋</button></div>';
    }).join('');

    // 点击整行 → 播放；点击 ＋ → 添加到歌单
    container.querySelectorAll('.netease-search-result-item').forEach(item => {
      const songData = JSON.parse(item.dataset.song);
      item.addEventListener('click', () => {
        // 用当前搜索结果构造临时“搜索结果”歌单并播放该首
        const idx = songPayloads.findIndex(x => x.id === songData.id);
        const all = songPayloads.map(sp => toNeSong({ id: sp.id, name: sp.name, ar: [{ name: sp.artist }], al: { picUrl: sp.cover } }));
        switchToNeteaseSourceKeepOpen('search', '搜索结果', all, idx);
      });
    });
    container.querySelectorAll('.netease-search-result-add').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const item = btn.closest('.netease-search-result-item');
        openAddToPlaylist(JSON.parse(item.dataset.song));
      });
    });
  }

  // 播放来源但保留搜索弹窗（用于搜索结果即点即播）
  function switchToNeteaseSourceKeepOpen(key, name, songs, startIndex) {
    neteaseSources[key] = { name, songs };
    data.currentPlaylistId = 'ne:' + key;
    data.currentIndex = -1;
    shuffleOrder = [];
    saveData(data);
    updateAllUI();
    playSong(startIndex >= 0 ? startIndex : 0);
    showToast('正在播放：' + (songs[startIndex] ? songs[startIndex].name : name));
  }

  // ---- 初始化 ----
  function init() {
    // 清理上次残留的网易云临时歌单选中态
    if (isNeteasePlaylist(data.currentPlaylistId)) {
      data.currentPlaylistId = 'all';
      saveData(data);
    }
    cacheDom();
    bindEvents();
    bindModalEvents();
    bindMusicSourceEvents();
    updateAllUI();
    updateMusicSourceUI();
    // 始终用 cookie 罐校验登录态（登录 cookie 存于浏览器）
    fetchNeteaseUser(true).then(ok => {
      if (!ok) {
        neteaseState = { cookie: '', user: null };
        saveNeteaseState(neteaseState);
      }
      updateMusicSourceUI();
    });
  }

  // 绑定音乐源事件
  function bindMusicSourceEvents() {
    // 音源入口点击
    document.getElementById('music-source-bar')?.addEventListener('click', openMusicSource);
    
    // 关闭音源选择
    document.getElementById('music-source-close')?.addEventListener('click', () => {
      document.getElementById('music-source-overlay').classList.remove('active');
    });
    document.getElementById('music-source-overlay')?.addEventListener('click', (e) => {
      if (e.target === e.currentTarget) e.currentTarget.classList.remove('active');
    });

    // 网易云入口
    document.getElementById('source-netease')?.addEventListener('click', openNeteaseLogin);
    
    // QQ音乐入口
    document.getElementById('source-qq')?.addEventListener('click', () => {
      document.getElementById('music-source-overlay').classList.remove('active');
      window.open('https://y.qq.com/', '_blank');
    });

    // 扫码登录弹窗关闭
    document.getElementById('qr-login-close')?.addEventListener('click', () => {
      if (qrTimer) clearInterval(qrTimer);
      document.getElementById('qr-login-overlay').classList.remove('active');
    });
    document.getElementById('qr-login-overlay')?.addEventListener('click', (e) => {
      if (e.target === e.currentTarget) {
        if (qrTimer) clearInterval(qrTimer);
        e.currentTarget.classList.remove('active');
      }
    });

    // 刷新二维码
    document.getElementById('qr-refresh-btn')?.addEventListener('click', () => {
      document.getElementById('qr-loading').style.display = 'block';
      document.getElementById('qr-expired').style.display = 'none';
      generateQRCode();
    });

    // 网易云搜索按钮
    document.getElementById('music-cloud-btn')?.addEventListener('click', openNeteaseSearch);

    // 搜索弹窗关闭
    document.getElementById('netease-search-close')?.addEventListener('click', () => {
      document.getElementById('netease-search-overlay').classList.remove('active');
    });
    document.getElementById('netease-search-overlay')?.addEventListener('click', (e) => {
      if (e.target === e.currentTarget) e.currentTarget.classList.remove('active');
    });

    // 搜索按钮
    document.getElementById('netease-search-btn')?.addEventListener('click', doNeteaseSearch);
    document.getElementById('netease-search-input')?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') doNeteaseSearch();
    });

    // ---- 我的音乐库 ----
    document.getElementById('netease-library-close')?.addEventListener('click', () => {
      document.getElementById('netease-library-overlay').classList.remove('active');
    });
    document.getElementById('netease-library-overlay')?.addEventListener('click', (e) => {
      if (e.target === e.currentTarget) e.currentTarget.classList.remove('active');
    });
    document.getElementById('ne-fm-btn')?.addEventListener('click', playPersonalFm);
    document.getElementById('ne-like-btn')?.addEventListener('click', playLikedSongs);

    // ---- 添加到歌单弹层 ----
    document.getElementById('netease-add-close')?.addEventListener('click', () => {
      document.getElementById('netease-add-overlay').classList.remove('active');
      pendingAddSong = null;
    });
    document.getElementById('netease-add-overlay')?.addEventListener('click', (e) => {
      if (e.target === e.currentTarget) {
        e.currentTarget.classList.remove('active');
        pendingAddSong = null;
      }
    });
    document.getElementById('netease-new-pl-btn')?.addEventListener('click', createPlaylistAndAdd);
  }

  // 确保 DOM 加载完成后再初始化
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  // 暴露 API 给 app.js
  window.musicPlayer = {
    getData: () => data,
    togglePlay,
    playNext,
    playPrev,
    updateAllUI
  };
})();