// ===== 聊天App =====
(function () {
  'use strict';

  // ===== 数据管理 =====
  const STORAGE_KEY = 'chat_data';
  const STORAGE_SETTINGS = 'chat_settings';
  const STORAGE_BEAUTY = 'chat_beauty';

  function getDefaultData() {
    return {
      messages: [],
      favorites: [],
      replyLibrary: {
        wordcards: { default: [] },
        status: [],
        poke: [],
        emoji: [],
        mp3: [],
        mp4: []
      },
      redpacket: {
        blessings: { default: [] },
        otherBalance: 10000,
        myBalance: 10000
      },
      bgImages: [],
      activeBg: null
    };
  }

  function getDefaultSettings() {
    return {
      myNickname: '我',
      otherNickname: '对方',
      myAvatar: '',
      otherAvatar: '',
      avatarGlobal: false,
      avatarRadius: 4,
      showAvatar: true,
      eachAvatar: true,
      avatarTransparent: false,
      avatarSize: 36,
      avatarAlign: 'top',
      avatarOffset: 0,
      replyMin: 3,
      replyMax: 60,
      readIgnore: false,
      activeSend: false,
      activeInterval: 7,
      combineCards: false,
      combineMin: 1,
      combineMax: 2,
      readStamp: false,
      readStampColor: '#b0b0b0',
      timestamp: true,
      timestampStyle: 'center',
      timestampFormat: '24h',
      timestampColor: '#b0b0b0',
      soundUrl: '',
      statusIntervalMin: 30,
      statusIntervalMax: 120,
      statusFormats: { 0: true, 1: false, 2: false, 3: false, 4: false, 5: false, random: false },
      statusColor: '#999999',
      statusDecorBefore: '',
      statusDecorAfter: '',
      pokeColor: '#999999',
      pokeDecorBefore: '',
      pokeDecorAfter: '',
      currentWordcardGroup: 'default'
    };
  }

  function getDefaultBeauty() {
    return {
      fontUrl: '',
      bubbleCss: '',
      chatCss: '',
      bgImages: [],
      activeBg: null
    };
  }

  function loadData() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : getDefaultData();
    } catch (e) { return getDefaultData(); }
  }

  function saveData(data) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }

  function loadSettings() {
    try {
      const raw = localStorage.getItem(STORAGE_SETTINGS);
      return raw ? JSON.parse(raw) : getDefaultSettings();
    } catch (e) { return getDefaultSettings(); }
  }

  function saveSettings(settings) {
    localStorage.setItem(STORAGE_SETTINGS, JSON.stringify(settings));
  }

  function loadBeauty() {
    try {
      const raw = localStorage.getItem(STORAGE_BEAUTY);
      return raw ? JSON.parse(raw) : getDefaultBeauty();
    } catch (e) { return getDefaultBeauty(); }
  }

  function saveBeauty(beauty) {
    localStorage.setItem(STORAGE_BEAUTY, JSON.stringify(beauty));
  }

  let data = loadData();
  let settings = loadSettings();
  let beauty = loadBeauty();

  // ===== 页面栈导航 =====
  let pageStack = [];

  function pushPage(pageId) {
    pageStack.push(pageId);
    showPage(pageId);
  }

  function popPage() {
    if (pageStack.length > 1) {
      pageStack.pop();
      showPage(pageStack[pageStack.length - 1]);
    } else {
      closeAllChatPages();
    }
  }

  function showPage(pageId) {
    document.querySelectorAll('.chat-subpage, .chat-page').forEach(p => p.classList.remove('active'));
    const page = document.getElementById(pageId);
    if (page) page.classList.add('active');
  }

  function closeAllChatPages() {
    document.querySelectorAll('.chat-subpage, .chat-page').forEach(p => p.classList.remove('active'));
    document.getElementById('chat-emoji-panel').classList.remove('show');
    document.getElementById('chat-plus-panel').classList.remove('show');
    // 返回首页
    if (window.appNav) window.appNav.navigateTo('home');
  }

  // ===== 打开聊天 =====
  function openChat() {
    pageStack = ['page-chat'];
    showPage('page-chat');
    updateNavTitle();
    updateChatBg();
    renderMessages();
    updateEmojiPanel();
    applyBeautyCss();
    // 启动自动回复
    scheduleAutoReply();
    scheduleActiveSend();
    scheduleStatus();
  }

  // ===== 导航标题 =====
  function updateNavTitle() {
    const title = document.getElementById('chat-nav-title');
    if (title) title.textContent = settings.otherNickname || '对方';
  }

  // ===== 聊天背景 =====
  function updateChatBg() {
    const msgs = document.getElementById('chat-messages');
    if (!msgs) return;
    if (beauty.activeBg) {
      msgs.classList.add('has-bg');
      msgs.style.backgroundImage = 'url(' + beauty.activeBg + ')';
    } else {
      msgs.classList.remove('has-bg');
      msgs.style.backgroundImage = '';
    }
  }

  // ===== 消息渲染 =====
  function renderMessages() {
    const container = document.getElementById('chat-messages');
    if (!container) return;
    container.innerHTML = '';

    const msgs = data.messages;
    let lastDate = '';

    for (let i = 0; i < msgs.length; i++) {
      const msg = msgs[i];
      const msgDate = new Date(msg.time).toLocaleDateString('zh-CN');

      // 时间戳分割
      if (settings.timestamp && settings.timestampStyle === 'center' && msgDate !== lastDate) {
        lastDate = msgDate;
        const div = document.createElement('div');
        div.className = 'chat-time-divider';
        div.textContent = formatDate(msg.time);
        div.style.color = settings.timestampColor;
        container.appendChild(div);
      }

      renderMessage(msg, container, i);
    }

    container.scrollTop = container.scrollHeight;
  }

  function renderMessage(msg, container, idx) {
    if (msg.type === 'poke') {
      const div = document.createElement('div');
      div.className = 'chat-poke-msg';
      div.textContent = (settings.pokeDecorBefore || '') + msg.content + (settings.pokeDecorAfter || '');
      div.style.color = settings.pokeColor;
      container.appendChild(div);
      return;
    }

    if (msg.type === 'status') {
      const div = document.createElement('div');
      div.className = 'chat-status-msg';
      div.textContent = msg.content;
      div.style.color = settings.statusColor;
      container.appendChild(div);
      return;
    }

    if (settings.timestamp && settings.timestampStyle === 'center' && idx > 0) {
      const prevDate = new Date(data.messages[idx - 1].time).toLocaleDateString('zh-CN');
      const curDate = new Date(msg.time).toLocaleDateString('zh-CN');
      if (prevDate !== curDate) {
        const div = document.createElement('div');
        div.className = 'chat-time-divider';
        div.textContent = formatDate(msg.time);
        div.style.color = settings.timestampColor;
        container.appendChild(div);
      }
    }

    const row = document.createElement('div');
    row.className = 'chat-msg-row ' + (msg.sender === 'me' ? 'sent' : 'received');
    row.dataset.msgIndex = idx;

    // 头像
    const avatar = document.createElement('div');
    avatar.className = 'chat-avatar';
    if (!settings.showAvatar) {
      avatar.classList.add('hidden-avatar');
    } else if (!settings.eachAvatar && !isFirstInGroup(idx, msg.sender)) {
      avatar.classList.add('skip-avatar');
    }
    if (settings.avatarTransparent) avatar.classList.add('transparent');
    avatar.style.borderRadius = settings.avatarRadius + 'px';
    avatar.style.width = settings.avatarSize + 'px';
    avatar.style.height = settings.avatarSize + 'px';

    const avatarImg = settings.avatarAlign === 'top' ? 'align-self: flex-start;' :
      settings.avatarAlign === 'center' ? 'align-self: center;' :
      settings.avatarAlign === 'bottom' ? 'align-self: flex-end;' :
      'margin-top: ' + settings.avatarOffset + 'px;';
    avatar.style.cssText += avatarImg;

    const avatarUrl = msg.sender === 'me' ? settings.myAvatar : settings.otherAvatar;
    if (avatarUrl) {
      avatar.innerHTML = '<img src="' + avatarUrl + '" alt="">';
    } else {
      avatar.textContent = msg.sender === 'me' ? '我' : '他';
    }

    const bubble = document.createElement('div');
    bubble.className = 'chat-bubble message message-' + (msg.sender === 'me' ? 'sent' : 'received');

    switch (msg.type) {
      case 'text':
        bubble.textContent = msg.content;
        break;
      case 'image':
        bubble.innerHTML = '<img src="' + msg.content + '" class="chat-bubble-img" onclick="window.chatApp.viewImage(\'' + msg.content + '\')">';
        break;
      case 'emoji':
        bubble.innerHTML = '<img src="' + msg.content + '" class="chat-emoji-img">';
        break;
      case 'voice':
        bubble.innerHTML = '<div class="chat-voice-msg"><svg viewBox="0 0 24 24" class="chat-voice-icon"><path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3z" fill="currentColor"/><path d="M17 11c0 2.76-2.24 5-5 5s-5-2.24-5-5H5c0 3.53 2.61 6.43 6 6.92V21h2v-3.08c3.39-.49 6-3.39 6-6.92h-2z" fill="currentColor"/></svg><div class="chat-voice-bars"><div class="chat-voice-bar"></div><div class="chat-voice-bar"></div><div class="chat-voice-bar"></div><div class="chat-voice-bar"></div><div class="chat-voice-bar"></div></div></div>' + (msg.note ? '<div class="chat-voice-trans">转文字: ' + msg.note + '</div>' : '');
        break;
      case 'redpacket':
        bubble.innerHTML = '<div class="chat-red-packet"><div class="chat-red-packet-icon">🧧</div><div class="chat-red-packet-info"><div class="chat-red-packet-title">' + (msg.blessing || '恭喜发财') + '</div><div class="chat-red-packet-sub">红包</div></div></div>';
        break;
    }

    // 时间戳（消息下方）
    if (settings.timestamp && settings.timestampStyle === 'bottom') {
      const timeSpan = document.createElement('div');
      timeSpan.className = 'chat-read-status';
      timeSpan.textContent = formatTime(msg.time);
      timeSpan.style.color = settings.timestampColor;
      bubble.appendChild(timeSpan);
    }

    row.appendChild(avatar);
    row.appendChild(bubble);

    // 已读戳
    if (settings.readStamp && msg.sender === 'me') {
      const read = document.createElement('div');
      read.className = 'chat-read-status';
      read.textContent = '已读';
      read.style.color = settings.readStampColor;
      read.style.width = '100%';
      read.style.textAlign = 'right';
      row.appendChild(read);
    }

    container.appendChild(row);
  }

  function isFirstInGroup(idx, sender) {
    if (idx === 0) return true;
    return data.messages[idx - 1].sender !== sender;
  }

  function formatTime(time) {
    const d = new Date(time);
    const h = d.getHours();
    const m = d.getMinutes().toString().padStart(2, '0');
    if (settings.timestampFormat === '12h') {
      const ampm = h >= 12 ? 'PM' : 'AM';
      const h12 = h % 12 || 12;
      return h12 + ':' + m + ' ' + ampm;
    }
    return h + ':' + m;
  }

  function formatDate(time) {
    const d = new Date(time);
    return d.getFullYear() + '.' + (d.getMonth() + 1) + '.' + d.getDate();
  }

  // ===== 发送消息 =====
  function sendMessage(content, type, extra) {
    type = type || 'text';
    const msg = {
      sender: 'me',
      type: type,
      content: content,
      time: Date.now()
    };
    if (extra) Object.assign(msg, extra);

    data.messages.push(msg);
    saveData(data);
    renderMessages();
    playSound();

    // 隐藏面板
    document.getElementById('chat-emoji-panel').classList.remove('show');
    document.getElementById('chat-plus-panel').classList.remove('show');

    // 触发自动回复
    if (!settings.readIgnore) {
      scheduleAutoReply();
    }
  }

  function sendText() {
    const input = document.getElementById('chat-input');
    const text = input.value.trim();
    if (!text) return;
    input.value = '';
    sendMessage(text);
  }

  // ===== 自动回复系统 =====
  let replyTimer = null;
  let activeSendTimer = null;
  let statusTimer = null;
  let replyQueue = [];

  function scheduleAutoReply() {
    if (replyTimer) clearTimeout(replyTimer);
    const delay = (settings.replyMin + Math.random() * (settings.replyMax - settings.replyMin)) * 1000;
    replyTimer = setTimeout(() => {
      generateReply();
    }, Math.max(delay, 7000)); // 最小7秒间隔
  }

  function generateReply() {
    const wordcards = data.replyLibrary.wordcards;
    const allGroups = Object.keys(wordcards);
    const activeGroup = settings.currentWordcardGroup;
    let cards = wordcards[activeGroup] || [];

    // 如果当前分组没有字卡，从所有分组中选
    if (cards.length === 0) {
      for (const g of allGroups) {
        cards = cards.concat(wordcards[g]);
      }
    }

    if (cards.length === 0) return;

    // 拼字卡
    let count = 1;
    if (settings.combineCards) {
      count = Math.floor(Math.random() * (settings.combineMax - settings.combineMin + 1)) + settings.combineMin;
    }

    const pool = [...cards];
    shuffleArray(pool);

    for (let i = 0; i < Math.min(count, pool.length); i++) {
      const card = pool[i];
      const msg = {
        sender: 'other',
        type: 'text',
        content: card,
        time: Date.now()
      };
      data.messages.push(msg);

      // 每条消息间隔至少1-3秒
      if (i < count - 1) {
        const idx = data.messages.length - 1;
        // 添加微小延迟标记
      }
    }

    saveData(data);
    renderMessages();
    playSound();
  }

  function scheduleActiveSend() {
    if (activeSendTimer) clearInterval(activeSendTimer);
    if (!settings.activeSend) return;

    const interval = settings.activeInterval * 60 * 1000;
    activeSendTimer = setInterval(() => {
      const wordcards = data.replyLibrary.wordcards;
      const allGroups = Object.keys(wordcards);
      let cards = [];
      for (const g of allGroups) {
        cards = cards.concat(wordcards[g]);
      }
      if (cards.length === 0) return;

      // 随机发1-3条
      const count = Math.floor(Math.random() * 3) + 1;
      const pool = [...cards];
      shuffleArray(pool);

      for (let i = 0; i < Math.min(count, pool.length); i++) {
        setTimeout(() => {
          data.messages.push({
            sender: 'other',
            type: 'text',
            content: pool[i],
            time: Date.now()
          });
          saveData(data);
          renderMessages();
          playSound();
        }, i * 2000);
      }
    }, interval);
  }

  function scheduleStatus() {
    if (statusTimer) clearTimeout(statusTimer);
    if (data.replyLibrary.status.length === 0) return;

    const nextDelay = (settings.statusIntervalMin + Math.random() * (settings.statusIntervalMax - settings.statusIntervalMin)) * 60 * 1000;

    statusTimer = setTimeout(() => {
      const statuses = data.replyLibrary.status;
      const status = statuses[Math.floor(Math.random() * statuses.length)];

      // 格式化状态
      let formatted = status;
      const formats = settings.statusFormats;
      if (formats.random) {
        const available = [];
        for (let i = 0; i < 6; i++) {
          if (formats[i]) available.push(i);
        }
        if (available.length > 0) {
          formats[available[Math.floor(Math.random() * available.length)]] = true;
        }
      }

      if (formats[1]) formatted = settings.otherNickname + '当前在' + status;
      else if (formats[2]) formatted = '我在' + status;
      else if (formats[3]) formatted = '老婆，我在' + status;
      else if (formats[4]) formatted = '宝宝，我在' + status;
      else if (formats[5]) formatted = settings.myNickname + '，我在' + status;

      formatted = (settings.statusDecorBefore || '') + formatted + (settings.statusDecorAfter || '');

      data.messages.push({
        sender: 'other',
        type: 'status',
        content: formatted,
        time: Date.now()
      });
      saveData(data);
      renderMessages();

      scheduleStatus();
    }, nextDelay);
  }

  function playSound() {
    if (settings.soundUrl) {
      const audio = new Audio(settings.soundUrl);
      audio.volume = 0.5;
      audio.play().catch(() => {});
    }
  }

  function shuffleArray(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
  }

  // ===== 表情面板 =====
  function updateEmojiPanel() {
    const grid = document.getElementById('chat-emoji-grid');
    if (!grid) return;
    grid.innerHTML = '';

    // 添加按钮
    const addBtn = document.createElement('div');
    addBtn.className = 'chat-emoji-item chat-emoji-add';
    addBtn.textContent = '+';
    addBtn.title = '添加表情包';
    addBtn.addEventListener('click', () => {
      pushPage('chat-emoji-mgr');
      renderEmojiGallery();
    });
    grid.appendChild(addBtn);

    // 表情包列表
    const emojis = data.replyLibrary.emoji;
    for (const emoji of emojis) {
      const item = document.createElement('div');
      item.className = 'chat-emoji-item';
      item.innerHTML = '<img src="' + emoji + '" alt="">';
      item.addEventListener('click', () => {
        sendMessage(emoji, 'emoji');
      });
      grid.appendChild(item);
    }
  }

  // ===== 表情包管理 =====
  function renderEmojiGallery() {
    const gallery = document.getElementById('chat-emoji-gallery');
    if (!gallery) return;
    gallery.innerHTML = '';

    const emojis = data.replyLibrary.emoji;
    for (let i = 0; i < emojis.length; i++) {
      const item = document.createElement('div');
      item.className = 'chat-img-item';
      item.innerHTML = '<img src="' + emojis[i] + '" alt="">';
      // 长按删除
      let pressTimer;
      item.addEventListener('touchstart', () => {
        pressTimer = setTimeout(() => showImgDeleteConfirm(i, 'emoji'), 600);
      });
      item.addEventListener('touchend', () => clearTimeout(pressTimer));
      item.addEventListener('touchmove', () => clearTimeout(pressTimer));
      item.addEventListener('mousedown', () => {
        pressTimer = setTimeout(() => showImgDeleteConfirm(i, 'emoji'), 600);
      });
      item.addEventListener('mouseup', () => clearTimeout(pressTimer));
      item.addEventListener('mouseleave', () => clearTimeout(pressTimer));
      gallery.appendChild(item);
    }
  }

  function showImgDeleteConfirm(index, type) {
    const overlay = document.getElementById('chat-delete-confirm');
    const msg = document.getElementById('chat-delete-msg');
    const yesBtn = document.getElementById('chat-delete-yes');
    const noBtn = document.getElementById('chat-delete-no');

    msg.textContent = '是否删除该图片？';
    overlay.style.display = 'flex';

    const cleanup = () => {
      overlay.style.display = 'none';
      yesBtn.removeEventListener('click', handler);
      noBtn.removeEventListener('click', cleanup);
    };

    const handler = () => {
      if (type === 'emoji') {
        data.replyLibrary.emoji.splice(index, 1);
        saveData(data);
        renderEmojiGallery();
        updateEmojiPanel();
      }
      cleanup();
    };

    yesBtn.addEventListener('click', handler);
    noBtn.addEventListener('click', cleanup);
  }

  // ===== 字卡管理 =====
  let currentWordcardGroup = 'default';

  function renderWordcardGroups() {
    const container = document.getElementById('chat-wordcard-groups');
    if (!container) return;
    container.innerHTML = '';

    const groups = Object.keys(data.replyLibrary.wordcards);
    for (const g of groups) {
      const tag = document.createElement('span');
      tag.className = 'chat-wordcard-group-tag' + (g === currentWordcardGroup ? ' active' : '');
      tag.textContent = g;
      tag.addEventListener('click', () => {
        currentWordcardGroup = g;
        settings.currentWordcardGroup = g;
        saveSettings(settings);
        renderWordcardGroups();
        renderWordcardList();
      });
      container.appendChild(tag);
    }

    const addTag = document.createElement('span');
    addTag.className = 'chat-wordcard-group-tag';
    addTag.textContent = '+ 添加分组';
    addTag.id = 'chat-wordcard-add-group';
    addTag.addEventListener('click', () => {
      document.getElementById('chat-group-modal').style.display = 'flex';
    });
    container.appendChild(addTag);
  }

  function renderWordcardList() {
    const list = document.getElementById('chat-wordcard-list');
    if (!list) return;
    list.innerHTML = '';

    const cards = data.replyLibrary.wordcards[currentWordcardGroup] || [];
    for (let i = 0; i < cards.length; i++) {
      const item = document.createElement('div');
      item.className = 'chat-card-item';
      item.textContent = cards[i];
      const delBtn = document.createElement('button');
      delBtn.className = 'chat-card-delete';
      delBtn.textContent = '⚝';
      delBtn.addEventListener('click', () => {
        data.replyLibrary.wordcards[currentWordcardGroup].splice(i, 1);
        saveData(data);
        renderWordcardList();
        updateReplyCounts();
      });
      item.appendChild(delBtn);
      list.appendChild(item);
    }
  }

  function addWordcards() {
    const textarea = document.getElementById('chat-wordcard-textarea');
    if (!textarea) return;
    const lines = textarea.value.split('\n').filter(l => l.trim());
    if (lines.length === 0) return;

    if (!data.replyLibrary.wordcards[currentWordcardGroup]) {
      data.replyLibrary.wordcards[currentWordcardGroup] = [];
    }
    data.replyLibrary.wordcards[currentWordcardGroup].push(...lines);
    saveData(data);
    textarea.value = '';
    renderWordcardList();
    updateReplyCounts();
  }

  // ===== 回复库计数 =====
  function updateReplyCounts() {
    const counts = {
      wordcard: Object.values(data.replyLibrary.wordcards).reduce((s, a) => s + a.length, 0),
      status: data.replyLibrary.status.length,
      poke: data.replyLibrary.poke.length,
      emoji: data.replyLibrary.emoji.length,
      mp3: data.replyLibrary.mp3.length,
      mp4: data.replyLibrary.mp4.length
    };
    for (const [key, val] of Object.entries(counts)) {
      const el = document.getElementById('chat-reply-count-' + key);
      if (el) el.textContent = val + ' 条';
    }
  }

  // ===== 状态/拍一拍管理 =====
  function renderSimpleCardList(listId, dataArr) {
    const list = document.getElementById(listId);
    if (!list) return;
    list.innerHTML = '';
    for (let i = 0; i < dataArr.length; i++) {
      const item = document.createElement('div');
      item.className = 'chat-card-item';
      item.textContent = dataArr[i];
      const delBtn = document.createElement('button');
      delBtn.className = 'chat-card-delete';
      delBtn.textContent = '⚝';
      delBtn.addEventListener('click', () => {
        dataArr.splice(i, 1);
        saveData(data);
        renderSimpleCardList(listId, dataArr);
        updateReplyCounts();
      });
      item.appendChild(delBtn);
      list.appendChild(item);
    }
  }

  function addSimpleCards(textareaId, dataArr) {
    const textarea = document.getElementById(textareaId);
    if (!textarea) return;
    const lines = textarea.value.split('\n').filter(l => l.trim());
    if (lines.length === 0) return;
    dataArr.push(...lines);
    saveData(data);
    textarea.value = '';
    renderSimpleCardList(textareaId.replace('textarea', 'list'), dataArr);
    updateReplyCounts();
  }

  // ===== MP3管理 =====
  function renderMp3List() {
    const list = document.getElementById('chat-mp3-list');
    if (!list) return;
    list.innerHTML = '';
    const mp3s = data.replyLibrary.mp3;
    for (let i = 0; i < mp3s.length; i++) {
      const item = document.createElement('div');
      item.className = 'chat-card-item';
      item.style.cssText = 'display:flex;align-items:center;gap:8px';
      const playBtn = document.createElement('button');
      playBtn.style.cssText = 'border:none;background:none;cursor:pointer;font-size:1.2rem;padding:4px';
      playBtn.textContent = '▶';
      playBtn.addEventListener('click', () => {
        const audio = new Audio(mp3s[i].url);
        audio.play().catch(() => toast('无法播放该音频'));
      });
      item.appendChild(playBtn);
      const info = document.createElement('span');
      info.style.cssText = 'flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap';
      info.textContent = mp3s[i].note || mp3s[i].url;
      item.appendChild(info);
      const delBtn = document.createElement('button');
      delBtn.className = 'chat-card-delete';
      delBtn.textContent = '⚝';
      delBtn.addEventListener('click', () => {
        data.replyLibrary.mp3.splice(i, 1);
        saveData(data);
        renderMp3List();
        updateReplyCounts();
      });
      item.appendChild(delBtn);
      list.appendChild(item);
    }
  }

  function renderMp4List() {
    const list = document.getElementById('chat-mp4-list');
    if (!list) return;
    list.innerHTML = '';
    const mp4s = data.replyLibrary.mp4;
    for (let i = 0; i < mp4s.length; i++) {
      const item = document.createElement('div');
      item.className = 'chat-card-item';
      item.style.cssText = 'display:flex;align-items:center;gap:8px';
      const info = document.createElement('span');
      info.style.cssText = 'flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap';
      info.textContent = mp4s[i].note || mp4s[i].url;
      item.appendChild(info);
      const delBtn = document.createElement('button');
      delBtn.className = 'chat-card-delete';
      delBtn.textContent = '⚝';
      delBtn.addEventListener('click', () => {
        data.replyLibrary.mp4.splice(i, 1);
        saveData(data);
        renderMp4List();
        updateReplyCounts();
      });
      item.appendChild(delBtn);
      list.appendChild(item);
    }
  }

  // ===== 收藏 =====
  function renderFavorites() {
    const list = document.getElementById('chat-fav-list');
    if (!list) return;
    list.innerHTML = '';

    const favs = [...data.favorites].reverse();
    if (favs.length === 0) {
      list.innerHTML = '<div style="text-align:center;padding:40px;color:#999">暂无收藏</div>';
      return;
    }

    for (let i = 0; i < favs.length; i++) {
      const fav = favs[i];
      const item = document.createElement('div');
      item.className = 'chat-fav-item';
      item.innerHTML = '<div class="fav-nickname">' + fav.nickname + '</div>' +
        '<div class="fav-preview">' + (fav.preview || '') + '</div>' +
        '<div class="fav-time">' + formatTime(fav.time) + '</div>';
      item.addEventListener('click', () => {
        showMsgActionSheet(fav.msgIndex);
      });
      list.appendChild(item);
    }
  }

  function showMsgActionSheet(msgIndex) {
    const overlay = document.getElementById('chat-msg-action-overlay');
    overlay.classList.add('active');
    overlay.dataset.msgIndex = msgIndex;
  }

  // ===== 搜索 =====
  function searchMessages(query) {
    const results = document.getElementById('chat-search-msg-results');
    if (!results) return;
    results.innerHTML = '';

    const q = query.toLowerCase();
    const found = [];
    for (let i = 0; i < data.messages.length; i++) {
      const msg = data.messages[i];
      if (msg.type === 'text' && msg.content.toLowerCase().includes(q)) {
        found.push({ index: i, msg: msg });
      }
    }

    if (found.length === 0) {
      results.innerHTML = '<div style="text-align:center;padding:40px;color:#999">未找到相关消息</div>';
      return;
    }

    for (const f of found) {
      const item = document.createElement('div');
      item.className = 'chat-search-item';
      item.innerHTML = '<div class="search-nickname">' + (f.msg.sender === 'me' ? settings.myNickname : settings.otherNickname) + '</div>' +
        '<div class="search-preview">' + f.msg.content + '</div>' +
        '<div class="search-time">' + formatTime(f.msg.time) + '</div>';
      item.addEventListener('click', () => {
        showMsgActionSheet(f.index);
      });
      results.appendChild(item);
    }
  }

  function searchFavorites(query) {
    const results = document.getElementById('chat-fav-search-results');
    if (!results) return;
    results.innerHTML = '';

    const q = query.toLowerCase();
    const favs = [...data.favorites].reverse();
    const found = [];
    for (let i = 0; i < favs.length; i++) {
      const fav = favs[i];
      if ((fav.preview || '').toLowerCase().includes(q) || (fav.nickname || '').toLowerCase().includes(q)) {
        found.push(fav);
      }
    }

    if (found.length === 0) {
      results.innerHTML = '<div style="text-align:center;padding:40px;color:#999">未找到相关收藏</div>';
      return;
    }

    for (const fav of found) {
      const item = document.createElement('div');
      item.className = 'chat-search-item';
      item.innerHTML = '<div class="search-nickname">' + fav.nickname + '</div>' +
        '<div class="search-preview">' + (fav.preview || '') + '</div>' +
        '<div class="search-time">' + formatTime(fav.time) + '</div>';
      item.addEventListener('click', () => {
        showMsgActionSheet(fav.msgIndex);
      });
      results.appendChild(item);
    }
  }

  // ===== 日历 =====
  function renderCalendar(containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    container.dataset.year = year;
    container.dataset.month = month;

    const render = () => {
      const y = parseInt(container.dataset.year);
      const m = parseInt(container.dataset.month);
      const firstDay = new Date(y, m, 1).getDay();
      const daysInMonth = new Date(y, m + 1, 0).getDate();

      let html = '<div class="chat-calendar-header">' +
        '<button id="cal-prev">&lt;</button>' +
        '<span>' + y + '年' + (m + 1) + '月</span>' +
        '<button id="cal-next">&gt;</button>' +
        '</div>' +
        '<div class="chat-calendar-weekdays">' +
        '<span>日</span><span>一</span><span>二</span><span>三</span><span>四</span><span>五</span><span>六</span>' +
        '</div>' +
        '<div class="chat-calendar-days">';

      for (let i = 0; i < firstDay; i++) {
        html += '<span class="chat-calendar-day other-month"></span>';
      }
      for (let d = 1; d <= daysInMonth; d++) {
        const isToday = d === now.getDate() && m === now.getMonth() && y === now.getFullYear();
        html += '<span class="chat-calendar-day' + (isToday ? ' today' : '') + '" data-day="' + d + '">' + d + '</span>';
      }
      html += '</div>';
      container.innerHTML = html;

      container.querySelector('#cal-prev').addEventListener('click', () => {
        if (m === 0) { container.dataset.month = 11; container.dataset.year = y - 1; }
        else { container.dataset.month = m - 1; }
        render();
      });
      container.querySelector('#cal-next').addEventListener('click', () => {
        if (m === 11) { container.dataset.month = 0; container.dataset.year = y + 1; }
        else { container.dataset.month = m + 1; }
        render();
      });
      container.querySelectorAll('.chat-calendar-day:not(.other-month)').forEach(day => {
        day.addEventListener('click', () => {
          const d = parseInt(day.dataset.day);
          const targetDate = new Date(y, m, d);
          jumpToDate(targetDate);
        });
      });
    };
    render();
  }

  function jumpToDate(date) {
    popPage(); // 关闭日历
    // 查找该日期第一条消息
    const targetDateStr = date.toLocaleDateString('zh-CN');
    for (let i = 0; i < data.messages.length; i++) {
      const msgDateStr = new Date(data.messages[i].time).toLocaleDateString('zh-CN');
      if (msgDateStr === targetDateStr) {
        // 滚动到该消息
        const container = document.getElementById('chat-messages');
        const rows = container.querySelectorAll('.chat-msg-row');
        if (rows[i]) {
          rows[i].scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
        return;
      }
    }
    toast('该日期没有消息');
  }

  // ===== 美化系统 =====
  function applyBeautyCss() {
    // 移除旧样式
    const oldStyle = document.getElementById('chat-beauty-style');
    if (oldStyle) oldStyle.remove();

    let css = '';

    // 字体
    if (beauty.fontUrl) {
      css += '@font-face { font-family: "ChatFont"; src: url("' + beauty.fontUrl + '"); }\n';
      css += '.chat-messages, .chat-bubble { font-family: "ChatFont", -apple-system, BlinkMacSystemFont, sans-serif !important; }\n';
    }

    // 气泡CSS
    if (beauty.bubbleCss) {
      css += beauty.bubbleCss + '\n';
    }

    // 聊天CSS
    if (beauty.chatCss) {
      css += beauty.chatCss + '\n';
    }

    if (css) {
      const style = document.createElement('style');
      style.id = 'chat-beauty-style';
      style.textContent = css;
      document.head.appendChild(style);
    }
  }

  function renderBgGallery() {
    const gallery = document.getElementById('chat-bg-gallery');
    if (!gallery) return;
    gallery.innerHTML = '';

    const bgs = beauty.bgImages;
    for (let i = 0; i < bgs.length; i++) {
      const item = document.createElement('div');
      item.className = 'chat-bg-item';
      item.innerHTML = '<img src="' + bgs[i] + '" alt="">';
      // 长按
      let pressTimer;
      const showActions = () => {
        const actions = item.querySelector('.chat-bg-actions');
        if (actions) actions.style.opacity = '1';
      };
      item.addEventListener('touchstart', () => { pressTimer = setTimeout(showActions, 500); });
      item.addEventListener('touchend', () => clearTimeout(pressTimer));
      item.addEventListener('touchmove', () => clearTimeout(pressTimer));

      const actions = document.createElement('div');
      actions.className = 'chat-bg-actions';
      const applyBtn = document.createElement('button');
      applyBtn.className = 'bg-apply';
      applyBtn.textContent = '应用';
      applyBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        beauty.activeBg = bgs[i];
        saveBeauty(beauty);
        updateChatBg();
        toast('背景已应用');
      });
      const delBtn = document.createElement('button');
      delBtn.className = 'bg-delete';
      delBtn.textContent = '删除';
      delBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        beauty.bgImages.splice(i, 1);
        if (beauty.activeBg === bgs[i]) {
          beauty.activeBg = null;
          updateChatBg();
        }
        saveBeauty(beauty);
        renderBgGallery();
      });
      actions.appendChild(applyBtn);
      actions.appendChild(delBtn);
      item.appendChild(actions);
      gallery.appendChild(item);
    }
  }

  // ===== 红包 =====
  function sendRedPacket() {
    const amount = document.getElementById('chat-rp-amount').value;
    const blessing = document.getElementById('chat-rp-blessing').value || '恭喜发财，大吉大利';
    const emojiPreview = document.getElementById('chat-rp-emoji-preview');
    const emojiImg = emojiPreview ? emojiPreview.querySelector('img') : null;

    if (!amount || parseFloat(amount) <= 0) {
      toast('请输入有效金额');
      return;
    }

    const msg = {
      sender: 'me',
      type: 'redpacket',
      content: amount,
      blessing: blessing,
      time: Date.now()
    };

    // 如果选了表情包，先发红包再发表情包
    data.messages.push(msg);
    if (emojiImg) {
      data.messages.push({
        sender: 'me',
        type: 'emoji',
        content: emojiImg.src,
        time: Date.now()
      });
    }

    saveData(data);
    popPage();
    renderMessages();
    toast('红包已发送');

    // 对方随机回复红包
    setTimeout(() => {
      const otherAmount = (Math.random() * 20 + 1).toFixed(2);
      const blessings = Object.values(data.redpacket.blessings).flat();
      const rb = blessings.length > 0 ? blessings[Math.floor(Math.random() * blessings.length)] : '恭喜发财';
      const otherEmojis = data.replyLibrary.emoji;
      const hasEmoji = otherEmojis.length > 0 && Math.random() > 0.5;

      data.messages.push({
        sender: 'other',
        type: 'redpacket',
        content: otherAmount,
        blessing: rb,
        time: Date.now()
      });
      if (hasEmoji) {
        data.messages.push({
          sender: 'other',
          type: 'emoji',
          content: otherEmojis[Math.floor(Math.random() * otherEmojis.length)],
          time: Date.now()
        });
      }
      saveData(data);
      renderMessages();
    }, (settings.replyMin + Math.random() * (settings.replyMax - settings.replyMin)) * 1000);
  }

  // ===== Toast =====
  function toast(msg) {
    if (window.appNav && window.appNav.showToast) {
      window.appNav.showToast(msg);
      return;
    }
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(el._timeout);
    el._timeout = setTimeout(() => el.classList.remove('show'), 1800);
  }

  // ===== 图片查看 =====
  function viewImage(url) {
    const overlay = document.getElementById('report-detail-overlay');
    const img = document.getElementById('report-detail-img');
    if (overlay && img) {
      img.src = url;
      overlay.style.display = 'flex';
    }
  }

  // ===== 事件绑定 =====
  function bindEvents() {
    // 聊天页面返回
    document.getElementById('chat-back')?.addEventListener('click', closeAllChatPages);

    // 设置按钮
    document.getElementById('chat-nav-settings-btn')?.addEventListener('click', () => pushPage('chat-settings'));

    // 发送消息
    document.getElementById('chat-send-btn')?.addEventListener('click', sendText);
    document.getElementById('chat-input')?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); sendText(); }
    });

    // 表情按钮
    document.getElementById('chat-emoji-btn')?.addEventListener('click', () => {
      const panel = document.getElementById('chat-emoji-panel');
      document.getElementById('chat-plus-panel').classList.remove('show');
      panel.classList.toggle('show');
      if (panel.classList.contains('show')) updateEmojiPanel();
    });

    // 加号按钮
    document.getElementById('chat-plus-btn')?.addEventListener('click', () => {
      const panel = document.getElementById('chat-plus-panel');
      document.getElementById('chat-emoji-panel').classList.remove('show');
      panel.classList.toggle('show');
    });

    // 加号菜单
    document.querySelectorAll('.chat-plus-item').forEach(item => {
      item.addEventListener('click', () => {
        const type = item.dataset.plus;
        document.getElementById('chat-plus-panel').classList.remove('show');
        switch (type) {
          case 'image':
            document.getElementById('chat-img-input').click();
            break;
          case 'redpacket':
            pushPage('chat-redpacket-page');
            break;
          default:
            toast('功能即将上线');
        }
      });
    });

    // 图片发送
    document.getElementById('chat-img-input')?.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => sendMessage(ev.target.result, 'image');
      reader.readAsDataURL(file);
      e.target.value = '';
    });

    // 设置返回
    document.getElementById('chat-settings-back')?.addEventListener('click', popPage);

    // 设置菜单项
    document.getElementById('chat-stg-avatar')?.addEventListener('click', () => {
      pushPage('chat-avatar-settings');
      loadAvatarSettings();
    });
    document.getElementById('chat-stg-reply')?.addEventListener('click', () => {
      pushPage('chat-reply-library');
      updateReplyCounts();
    });
    document.getElementById('chat-stg-search')?.addEventListener('click', () => pushPage('chat-search'));
    document.getElementById('chat-stg-fav')?.addEventListener('click', () => {
      pushPage('chat-favorites');
      renderFavorites();
    });
    document.getElementById('chat-stg-freq')?.addEventListener('click', () => {
      pushPage('chat-frequency');
      loadFrequencySettings();
    });
    document.getElementById('chat-stg-beauty')?.addEventListener('click', () => pushPage('chat-beauty'));

    // 头像设置
    document.getElementById('chat-avatar-back')?.addEventListener('click', popPage);
    document.getElementById('chat-avatar-save')?.addEventListener('click', saveAvatarSettings);
    document.getElementById('chat-avatar-reset')?.addEventListener('click', () => {
      settings = getDefaultSettings();
      saveSettings(settings);
      loadAvatarSettings();
      updateNavTitle();
      toast('已重置');
    });

    // 头像文件选择
    document.getElementById('chat-my-avatar-file')?.addEventListener('click', () => document.getElementById('chat-my-avatar-input').click());
    document.getElementById('chat-other-avatar-file')?.addEventListener('click', () => document.getElementById('chat-other-avatar-input').click());
    document.getElementById('chat-my-avatar-input')?.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = (ev) => {
          settings.myAvatar = ev.target.result;
          document.getElementById('chat-avatar-me-img').src = ev.target.result;
          document.getElementById('chat-avatar-me-img').style.display = 'block';
        };
        reader.readAsDataURL(file);
      }
    });
    document.getElementById('chat-other-avatar-input')?.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = (ev) => {
          settings.otherAvatar = ev.target.result;
          document.getElementById('chat-avatar-other-img').src = ev.target.result;
          document.getElementById('chat-avatar-other-img').style.display = 'block';
        };
        reader.readAsDataURL(file);
      }
    });

    // 头像URL
    document.getElementById('chat-my-avatar-url')?.addEventListener('click', () => {
      const url = document.getElementById('chat-my-avatar-url-input').value.trim();
      if (url) {
        settings.myAvatar = url;
        document.getElementById('chat-avatar-me-img').src = url;
        document.getElementById('chat-avatar-me-img').style.display = 'block';
      }
    });
    document.getElementById('chat-other-avatar-url')?.addEventListener('click', () => {
      const url = document.getElementById('chat-other-avatar-url-input').value.trim();
      if (url) {
        settings.otherAvatar = url;
        document.getElementById('chat-avatar-other-img').src = url;
        document.getElementById('chat-avatar-other-img').style.display = 'block';
      }
    });

    // 头像半径滑块
    document.getElementById('chat-avatar-radius')?.addEventListener('input', (e) => {
      document.getElementById('chat-avatar-radius-val').textContent = e.target.value + 'px';
    });
    document.getElementById('chat-avatar-size')?.addEventListener('input', (e) => {
      document.getElementById('chat-avatar-size-val').textContent = e.target.value + 'px';
    });
    document.getElementById('chat-avatar-offset')?.addEventListener('input', (e) => {
      document.getElementById('chat-avatar-offset-val').textContent = e.target.value + 'px';
    });

    // 对齐方式
    document.querySelectorAll('#chat-avatar-settings [data-align]').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#chat-avatar-settings [data-align]').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const align = btn.dataset.align;
        document.getElementById('chat-avatar-offset-group').style.display = align === 'custom' ? 'block' : 'none';
        settings.avatarAlign = align;
      });
    });

    // 回复库
    document.getElementById('chat-reply-back')?.addEventListener('click', popPage);
    document.getElementById('chat-reply-wordcard')?.addEventListener('click', () => {
      pushPage('chat-wordcard-page');
      currentWordcardGroup = settings.currentWordcardGroup || 'default';
      renderWordcardGroups();
      renderWordcardList();
    });
    document.getElementById('chat-reply-status')?.addEventListener('click', () => {
      pushPage('chat-status-reply-page');
      renderSimpleCardList('chat-status-list', data.replyLibrary.status);
    });
    document.getElementById('chat-reply-poke')?.addEventListener('click', () => {
      pushPage('chat-poke-reply-page');
      renderSimpleCardList('chat-poke-list', data.replyLibrary.poke);
    });
    document.getElementById('chat-reply-emoji')?.addEventListener('click', () => {
      pushPage('chat-emoji-mgr');
      renderEmojiGallery();
    });
    document.getElementById('chat-reply-mp3')?.addEventListener('click', () => {
      pushPage('chat-mp3-page');
      renderMp3List();
    });
    document.getElementById('chat-reply-mp4')?.addEventListener('click', () => {
      pushPage('chat-mp4-page');
      renderMp4List();
    });

    // 字卡页
    document.getElementById('chat-wordcard-back')?.addEventListener('click', popPage);
    document.getElementById('chat-wordcard-add')?.addEventListener('click', addWordcards);
    document.getElementById('chat-wordcard-view')?.addEventListener('click', () => {
      renderWordcardList();
    });
    document.getElementById('chat-wordcard-export')?.addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(data.replyLibrary.wordcards)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'chat-wordcards.json';
      a.click();
      toast('字卡已导出');
    });
    document.getElementById('chat-wordcard-import')?.addEventListener('click', () => {
      document.getElementById('chat-wordcard-import-file').click();
    });
    document.getElementById('chat-wordcard-import-file')?.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        try {
          const imported = JSON.parse(ev.target.result);
          if (confirm('选择"确定"覆盖当前字卡，选择"取消"叠加到现有字卡')) {
            data.replyLibrary.wordcards = imported;
          } else {
            for (const g of Object.keys(imported)) {
              if (!data.replyLibrary.wordcards[g]) data.replyLibrary.wordcards[g] = [];
              data.replyLibrary.wordcards[g].push(...imported[g]);
            }
          }
          saveData(data);
          renderWordcardGroups();
          renderWordcardList();
          updateReplyCounts();
          toast('导入完成');
        } catch (err) { toast('导入失败：文件格式错误'); }
      };
      reader.readAsText(file);
      e.target.value = '';
    });

    // 分组弹窗
    document.getElementById('chat-group-cancel')?.addEventListener('click', () => {
      document.getElementById('chat-group-modal').style.display = 'none';
    });
    document.getElementById('chat-group-confirm')?.addEventListener('click', () => {
      const name = document.getElementById('chat-group-name-input').value.trim();
      if (name && !data.replyLibrary.wordcards[name]) {
        data.replyLibrary.wordcards[name] = [];
        currentWordcardGroup = name;
        saveData(data);
        renderWordcardGroups();
        document.getElementById('chat-group-modal').style.display = 'none';
        document.getElementById('chat-group-name-input').value = '';
      }
    });

    // 状态页
    document.getElementById('chat-status-reply-back')?.addEventListener('click', popPage);
    document.getElementById('chat-status-add')?.addEventListener('click', () => addSimpleCards('chat-status-textarea', data.replyLibrary.status));
    document.getElementById('chat-status-view')?.addEventListener('click', () => renderSimpleCardList('chat-status-list', data.replyLibrary.status));
    document.getElementById('chat-status-settings-btn')?.addEventListener('click', () => pushPage('chat-status-settings'));
    document.getElementById('chat-status-settings-back-btn')?.addEventListener('click', popPage);
    document.getElementById('chat-status-settings-save')?.addEventListener('click', () => {
      settings.statusIntervalMin = parseInt(document.getElementById('chat-status-min').value);
      settings.statusIntervalMax = parseInt(document.getElementById('chat-status-max').value);
      settings.statusColor = document.getElementById('chat-status-color').value;
      settings.statusDecorBefore = document.getElementById('chat-status-decor-before').value;
      settings.statusDecorAfter = document.getElementById('chat-status-decor-after').value;
      saveSettings(settings);
      scheduleStatus();
      toast('状态设置已保存');
    });
    // 状态滑块
    document.getElementById('chat-status-min')?.addEventListener('input', (e) => {
      document.getElementById('chat-status-min-val').textContent = e.target.value + '分钟';
    });
    document.getElementById('chat-status-max')?.addEventListener('input', (e) => {
      document.getElementById('chat-status-max-val').textContent = e.target.value + '分钟';
    });

    // 拍一拍页
    document.getElementById('chat-poke-reply-back')?.addEventListener('click', popPage);
    document.getElementById('chat-poke-add')?.addEventListener('click', () => addSimpleCards('chat-poke-textarea', data.replyLibrary.poke));
    document.getElementById('chat-poke-view')?.addEventListener('click', () => renderSimpleCardList('chat-poke-list', data.replyLibrary.poke));
    document.getElementById('chat-poke-settings-btn')?.addEventListener('click', () => pushPage('chat-poke-settings'));
    document.getElementById('chat-poke-settings-back-btn')?.addEventListener('click', popPage);
    document.getElementById('chat-poke-settings-save')?.addEventListener('click', () => {
      settings.pokeColor = document.getElementById('chat-poke-color').value;
      settings.pokeDecorBefore = document.getElementById('chat-poke-decor-before').value;
      settings.pokeDecorAfter = document.getElementById('chat-poke-decor-after').value;
      saveSettings(settings);
      toast('拍一拍设置已保存');
    });

    // 表情包管理
    document.getElementById('chat-emoji-mgr-back')?.addEventListener('click', popPage);
    document.getElementById('chat-emoji-add-album')?.addEventListener('click', () => document.getElementById('chat-emoji-file-input').click());
    document.getElementById('chat-emoji-add-url')?.addEventListener('click', () => {
      document.getElementById('chat-emoji-url-row').style.display = 'block';
    });
    document.getElementById('chat-emoji-url-add')?.addEventListener('click', () => {
      const url = document.getElementById('chat-emoji-url-input').value.trim();
      if (url) {
        data.replyLibrary.emoji.unshift(url);
        saveData(data);
        renderEmojiGallery();
        updateEmojiPanel();
        updateReplyCounts();
        document.getElementById('chat-emoji-url-input').value = '';
        document.getElementById('chat-emoji-url-row').style.display = 'none';
      }
    });
    document.getElementById('chat-emoji-file-input')?.addEventListener('change', (e) => {
      const files = Array.from(e.target.files).slice(0, 100);
      let loaded = 0;
      files.forEach(file => {
        const reader = new FileReader();
        reader.onload = (ev) => {
          data.replyLibrary.emoji.unshift(ev.target.result);
          loaded++;
          if (loaded === files.length) {
            saveData(data);
            renderEmojiGallery();
            updateEmojiPanel();
            updateReplyCounts();
          }
        };
        reader.readAsDataURL(file);
      });
      e.target.value = '';
    });

    // MP3页
    document.getElementById('chat-mp3-back')?.addEventListener('click', popPage);
    document.getElementById('chat-mp3-add')?.addEventListener('click', () => {
      const url = document.getElementById('chat-mp3-url').value.trim();
      const note = document.getElementById('chat-mp3-note').value.trim();
      const fileInput = document.getElementById('chat-mp3-file');
      const file = fileInput.files[0];

      if (file) {
        const reader = new FileReader();
        reader.onload = (ev) => {
          data.replyLibrary.mp3.unshift({ url: ev.target.result, note: note });
          saveData(data);
          renderMp3List();
          updateReplyCounts();
        };
        reader.readAsDataURL(file);
      } else if (url) {
        data.replyLibrary.mp3.unshift({ url: url, note: note });
        saveData(data);
        renderMp3List();
        updateReplyCounts();
      } else {
        toast('请输入MP3链接或选择文件');
      }
    });
    document.getElementById('chat-mp3-view')?.addEventListener('click', () => renderMp3List());
    document.getElementById('chat-mp3-file-btn')?.addEventListener('click', () => document.getElementById('chat-mp3-file').click());
    document.getElementById('chat-mp3-file')?.addEventListener('change', (e) => {
      const file = e.target.files[0];
      document.getElementById('chat-mp3-file-name').textContent = file ? file.name : '';
    });

    // MP4页
    document.getElementById('chat-mp4-back')?.addEventListener('click', popPage);
    document.getElementById('chat-mp4-add')?.addEventListener('click', () => {
      const url = document.getElementById('chat-mp4-url').value.trim();
      const note = document.getElementById('chat-mp4-note').value.trim();
      if (url) {
        data.replyLibrary.mp4.unshift({ url: url, note: note });
        saveData(data);
        renderMp4List();
        updateReplyCounts();
      } else {
        toast('请输入MP4链接');
      }
    });
    document.getElementById('chat-mp4-view')?.addEventListener('click', () => renderMp4List());

    // 查找
    document.getElementById('chat-search-back')?.addEventListener('click', popPage);
    document.getElementById('chat-search-msg')?.addEventListener('click', () => pushPage('chat-search-msg-page'));
    document.getElementById('chat-search-time')?.addEventListener('click', () => {
      pushPage('chat-search-time-page');
      renderCalendar('chat-search-calendar');
    });
    document.getElementById('chat-search-msg-back')?.addEventListener('click', popPage);
    document.getElementById('chat-search-msg-btn')?.addEventListener('click', () => {
      const query = document.getElementById('chat-search-msg-input').value.trim();
      if (query) searchMessages(query);
    });
    document.getElementById('chat-search-time-back')?.addEventListener('click', popPage);

    // 收藏
    document.getElementById('chat-fav-back')?.addEventListener('click', popPage);
    document.getElementById('chat-fav-search-btn')?.addEventListener('click', () => pushPage('chat-fav-search'));
    document.getElementById('chat-fav-search-back')?.addEventListener('click', popPage);
    document.getElementById('chat-fav-search-btn-submit')?.addEventListener('click', () => {
      const query = document.getElementById('chat-fav-search-input').value.trim();
      if (query) searchFavorites(query);
    });

    // 消息操作弹窗
    document.getElementById('chat-msg-action-detail')?.addEventListener('click', () => {
      const overlay = document.getElementById('chat-msg-action-overlay');
      const idx = parseInt(overlay.dataset.msgIndex);
      const msg = data.messages[idx];
      if (msg) {
        toast((msg.sender === 'me' ? settings.myNickname : settings.otherNickname) + ': ' + (msg.content || msg.type) + ' | ' + formatTime(msg.time));
      }
      overlay.classList.remove('active');
    });
    document.getElementById('chat-msg-action-jump')?.addEventListener('click', () => {
      const overlay = document.getElementById('chat-msg-action-overlay');
      const idx = parseInt(overlay.dataset.msgIndex);
      overlay.classList.remove('active');
      // 关闭所有子页面，回到聊天
      while (pageStack.length > 1) popPage();
      setTimeout(() => {
        const container = document.getElementById('chat-messages');
        const rows = container.querySelectorAll('.chat-msg-row');
        if (rows[idx]) {
          rows[idx].scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 100);
    });
    document.getElementById('chat-msg-action-cancel')?.addEventListener('click', () => {
      document.getElementById('chat-msg-action-overlay').classList.remove('active');
    });

    // 频率设置
    document.getElementById('chat-freq-back')?.addEventListener('click', popPage);
    document.getElementById('chat-reply-min')?.addEventListener('input', (e) => {
      document.getElementById('chat-reply-min-val').textContent = e.target.value + '秒';
      settings.replyMin = parseInt(e.target.value);
      saveSettings(settings);
    });
    document.getElementById('chat-reply-max')?.addEventListener('input', (e) => {
      document.getElementById('chat-reply-max-val').textContent = e.target.value + '秒';
      settings.replyMax = parseInt(e.target.value);
      saveSettings(settings);
    });
    document.getElementById('chat-active-interval')?.addEventListener('input', (e) => {
      document.getElementById('chat-active-interval-val').textContent = e.target.value + '分钟';
      settings.activeInterval = parseInt(e.target.value);
      saveSettings(settings);
      scheduleActiveSend();
    });
    document.getElementById('chat-combine-min')?.addEventListener('input', (e) => {
      document.getElementById('chat-combine-min-val').textContent = e.target.value;
      settings.combineMin = parseInt(e.target.value);
      saveSettings(settings);
    });
    document.getElementById('chat-combine-max')?.addEventListener('input', (e) => {
      document.getElementById('chat-combine-max-val').textContent = e.target.value;
      settings.combineMax = parseInt(e.target.value);
      saveSettings(settings);
    });

    // 频率开关
    bindToggle('chat-read-ignore', 'readIgnore');
    bindToggle('chat-active-send', 'activeSend', () => {
      document.getElementById('chat-active-send-sub').classList.toggle('show', settings.activeSend);
      scheduleActiveSend();
    });
    bindToggle('chat-combine-cards', 'combineCards', () => {
      document.getElementById('chat-combine-cards-sub').classList.toggle('show', settings.combineCards);
    });
    bindToggle('chat-read-stamp', 'readStamp', () => {
      document.getElementById('chat-read-stamp-sub').classList.toggle('show', settings.readStamp);
    });
    bindToggle('chat-timestamp', 'timestamp', () => {
      document.getElementById('chat-timestamp-sub').classList.toggle('show', settings.timestamp);
    });
    bindToggle('chat-show-avatar', 'showAvatar');
    bindToggle('chat-each-avatar', 'eachAvatar');
    bindToggle('chat-avatar-transparent', 'avatarTransparent');
    bindToggle('chat-avatar-global', 'avatarGlobal');

    // 状态格式开关
    document.querySelectorAll('#chat-status-formats .toggle-switch').forEach(sw => {
      sw.addEventListener('click', () => {
        const format = sw.dataset.format;
        const isOn = sw.classList.toggle('on');
        if (format === 'random') {
          settings.statusFormats.random = isOn;
        } else {
          settings.statusFormats[parseInt(format)] = isOn;
        }
        saveSettings(settings);
      });
    });

    // 时间戳样式
    document.querySelectorAll('#chat-timestamp-sub [data-ts]').forEach(btn => {
      btn.addEventListener('click', () => {
        btn.parentElement.querySelectorAll('button').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        settings.timestampStyle = btn.dataset.ts;
        saveSettings(settings);
      });
    });
    document.querySelectorAll('#chat-timestamp-sub [data-ts-format]').forEach(btn => {
      btn.addEventListener('click', () => {
        btn.parentElement.querySelectorAll('button').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        settings.timestampFormat = btn.dataset.tsFormat;
        saveSettings(settings);
      });
    });
    document.getElementById('chat-timestamp-color')?.addEventListener('input', (e) => {
      settings.timestampColor = e.target.value;
      saveSettings(settings);
    });
    document.getElementById('chat-read-stamp-color')?.addEventListener('input', (e) => {
      settings.readStampColor = e.target.value;
      saveSettings(settings);
    });

    // 消息提示音
    document.getElementById('chat-sound-file')?.addEventListener('click', () => document.getElementById('chat-sound-file-input').click());
    document.getElementById('chat-sound-file-input')?.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = (ev) => {
          settings.soundUrl = ev.target.result;
          saveSettings(settings);
          toast('提示音已设置');
        };
        reader.readAsDataURL(file);
      }
    });
    document.getElementById('chat-sound-url')?.addEventListener('change', (e) => {
      settings.soundUrl = e.target.value.trim();
      saveSettings(settings);
    });

    // 备份
    document.getElementById('chat-backup-export')?.addEventListener('click', () => {
      const blob = new Blob([JSON.stringify({ data, settings, beauty })], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'chat-backup-' + new Date().toISOString().slice(0, 10) + '.json';
      a.click();
      toast('备份已导出');
    });
    document.getElementById('chat-backup-import')?.addEventListener('click', () => document.getElementById('chat-backup-import-file').click());
    document.getElementById('chat-backup-import-file')?.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        try {
          const backup = JSON.parse(ev.target.result);
          data = backup.data || getDefaultData();
          settings = backup.settings || getDefaultSettings();
          beauty = backup.beauty || getDefaultBeauty();
          saveData(data);
          saveSettings(settings);
          saveBeauty(beauty);
          toast('备份已导入');
          renderMessages();
          updateNavTitle();
          applyBeautyCss();
          updateChatBg();
        } catch (err) { toast('导入失败：文件格式错误'); }
      };
      reader.readAsText(file);
      e.target.value = '';
    });

    // 美化
    document.getElementById('chat-beauty-back')?.addEventListener('click', popPage);
    document.getElementById('chat-beauty-bg')?.addEventListener('click', () => {
      pushPage('chat-beauty-bg-page');
      renderBgGallery();
    });
    document.getElementById('chat-beauty-font')?.addEventListener('click', () => {
      pushPage('chat-beauty-font-page');
      document.getElementById('chat-font-url').value = beauty.fontUrl || '';
    });
    document.getElementById('chat-beauty-bubble')?.addEventListener('click', () => {
      pushPage('chat-beauty-bubble-page');
      document.getElementById('chat-bubble-css').value = beauty.bubbleCss || '';
    });
    document.getElementById('chat-beauty-chatcss')?.addEventListener('click', () => {
      pushPage('chat-beauty-chatcss-page');
      document.getElementById('chat-page-css').value = beauty.chatCss || '';
    });

    document.getElementById('chat-beauty-bg-back')?.addEventListener('click', popPage);
    document.getElementById('chat-beauty-bg-add')?.addEventListener('click', () => document.getElementById('chat-beauty-bg-input').click());
    document.getElementById('chat-beauty-bg-input')?.addEventListener('change', (e) => {
      const files = Array.from(e.target.files);
      files.forEach(file => {
        const reader = new FileReader();
        reader.onload = (ev) => {
          beauty.bgImages.push(ev.target.result);
          saveBeauty(beauty);
          renderBgGallery();
        };
        reader.readAsDataURL(file);
      });
      e.target.value = '';
    });

    document.getElementById('chat-beauty-font-back')?.addEventListener('click', popPage);
    document.getElementById('chat-font-save')?.addEventListener('click', () => {
      beauty.fontUrl = document.getElementById('chat-font-url').value.trim();
      saveBeauty(beauty);
      applyBeautyCss();
      toast('字体已保存');
    });

    document.getElementById('chat-beauty-bubble-back')?.addEventListener('click', popPage);
    document.getElementById('chat-bubble-save')?.addEventListener('click', () => {
      beauty.bubbleCss = document.getElementById('chat-bubble-css').value;
      saveBeauty(beauty);
      applyBeautyCss();
      toast('气泡CSS已保存');
    });

    document.getElementById('chat-beauty-chatcss-back')?.addEventListener('click', popPage);
    document.getElementById('chat-page-css-save')?.addEventListener('click', () => {
      beauty.chatCss = document.getElementById('chat-page-css').value;
      saveBeauty(beauty);
      applyBeautyCss();
      toast('聊天CSS已保存');
    });

    // 红包
    document.getElementById('chat-redpacket-back')?.addEventListener('click', popPage);
    document.getElementById('chat-rp-send')?.addEventListener('click', sendRedPacket);
    document.getElementById('chat-redpacket-settings')?.addEventListener('click', () => pushPage('chat-redpacket-settings-page'));
    document.getElementById('chat-redpacket-settings-back')?.addEventListener('click', popPage);
    document.getElementById('chat-rp-emoji-btn')?.addEventListener('click', () => {
      // 打开表情包选择
      const emojis = data.replyLibrary.emoji;
      if (emojis.length === 0) { toast('暂无表情包'); return; }
      const idx = Math.floor(Math.random() * emojis.length);
      settings._rpEmoji = emojis[idx];
      document.getElementById('chat-rp-emoji-preview').innerHTML = '<img src="' + emojis[idx] + '" style="max-width:60px;max-height:60px;border-radius:4px">';
    });

    // 红包设置
    document.getElementById('chat-rp-stg-blessing')?.addEventListener('click', () => {
      pushPage('chat-rp-blessing-page');
      rpCurrentGroup = 'default';
      renderRpBlessingGroups();
      renderRpBlessingList();
    });
    document.getElementById('chat-rp-stg-balance')?.addEventListener('click', () => {
      const bal = prompt('对方余额', data.redpacket.otherBalance);
      if (bal !== null) {
        data.redpacket.otherBalance = parseFloat(bal) || 0;
        saveData(data);
      }
    });
    document.getElementById('chat-rp-stg-mybalance')?.addEventListener('click', () => {
      const bal = prompt('我的余额', data.redpacket.myBalance);
      if (bal !== null) {
        data.redpacket.myBalance = parseFloat(bal) || 0;
        saveData(data);
      }
    });
    document.getElementById('chat-rp-stg-css')?.addEventListener('click', () => {
      pushPage('chat-rp-css-page');
      document.getElementById('chat-rp-css-textarea').value = data.redpacket.redpacketCss || '';
    });

    // 红包CSS
    document.getElementById('chat-rp-css-back')?.addEventListener('click', popPage);
    document.getElementById('chat-rp-css-save')?.addEventListener('click', () => {
      data.redpacket.redpacketCss = document.getElementById('chat-rp-css-textarea').value;
      saveData(data);
      toast('红包CSS已保存');
    });

    // 红包祝福语
    document.getElementById('chat-rp-blessing-back')?.addEventListener('click', popPage);
    document.getElementById('chat-rp-blessing-add')?.addEventListener('click', () => {
      const textarea = document.getElementById('chat-rp-blessing-textarea');
      const lines = textarea.value.split('\n').filter(l => l.trim());
      if (lines.length === 0) return;
      if (!data.redpacket.blessings[rpCurrentGroup]) data.redpacket.blessings[rpCurrentGroup] = [];
      data.redpacket.blessings[rpCurrentGroup].push(...lines);
      saveData(data);
      textarea.value = '';
      renderRpBlessingList();
    });
    document.getElementById('chat-rp-blessing-view')?.addEventListener('click', renderRpBlessingList);
    document.getElementById('chat-rp-blessing-export')?.addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(data.redpacket.blessings)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'redpacket-blessings.json';
      a.click();
      toast('祝福语已导出');
    });
    document.getElementById('chat-rp-blessing-import')?.addEventListener('click', () => {
      document.getElementById('chat-rp-blessing-import-file').click();
    });
    document.getElementById('chat-rp-blessing-import-file')?.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        try {
          const imported = JSON.parse(ev.target.result);
          if (confirm('选择"确定"覆盖，选择"取消"叠加')) {
            data.redpacket.blessings = imported;
          } else {
            for (const g of Object.keys(imported)) {
              if (!data.redpacket.blessings[g]) data.redpacket.blessings[g] = [];
              data.redpacket.blessings[g].push(...imported[g]);
            }
          }
          saveData(data);
          renderRpBlessingGroups();
          renderRpBlessingList();
          toast('导入完成');
        } catch (err) { toast('导入失败'); }
      };
      reader.readAsText(file);
      e.target.value = '';
    });

    // 删除确认弹窗
    document.getElementById('chat-delete-no')?.addEventListener('click', () => {
      document.getElementById('chat-delete-confirm').style.display = 'none';
    });

    // 大图详情关闭
    document.getElementById('report-detail-close')?.addEventListener('click', () => {
      document.getElementById('report-detail-overlay').style.display = 'none';
    });
  }

  // ===== 红包祝福语分组 =====
  let rpCurrentGroup = 'default';

  function renderRpBlessingGroups() {
    const container = document.getElementById('chat-rp-blessing-groups');
    if (!container) return;
    container.innerHTML = '';
    const groups = Object.keys(data.redpacket.blessings);
    for (const g of groups) {
      const tag = document.createElement('span');
      tag.className = 'chat-wordcard-group-tag' + (g === rpCurrentGroup ? ' active' : '');
      tag.textContent = g;
      tag.addEventListener('click', () => {
        rpCurrentGroup = g;
        renderRpBlessingGroups();
        renderRpBlessingList();
      });
      container.appendChild(tag);
    }
    const addTag = document.createElement('span');
    addTag.className = 'chat-wordcard-group-tag';
    addTag.textContent = '+ 添加分组';
    addTag.addEventListener('click', () => {
      const name = prompt('输入分组名称');
      if (name && !data.redpacket.blessings[name]) {
        data.redpacket.blessings[name] = [];
        rpCurrentGroup = name;
        saveData(data);
        renderRpBlessingGroups();
      }
    });
    container.appendChild(addTag);
  }

  function renderRpBlessingList() {
    const list = document.getElementById('chat-rp-blessing-list');
    if (!list) return;
    list.innerHTML = '';
    const cards = data.redpacket.blessings[rpCurrentGroup] || [];
    for (let i = 0; i < cards.length; i++) {
      const item = document.createElement('div');
      item.className = 'chat-card-item';
      item.textContent = cards[i];
      const delBtn = document.createElement('button');
      delBtn.className = 'chat-card-delete';
      delBtn.textContent = '⚝';
      delBtn.addEventListener('click', () => {
        data.redpacket.blessings[rpCurrentGroup].splice(i, 1);
        saveData(data);
        renderRpBlessingList();
      });
      item.appendChild(delBtn);
      list.appendChild(item);
    }
  }

  // ===== 开关辅助 =====
  function bindToggle(elId, settingKey, callback) {
    const el = document.getElementById(elId);
    if (!el) return;
    el.addEventListener('click', () => {
      const isOn = el.classList.toggle('on');
      settings[settingKey] = isOn;
      saveSettings(settings);
      if (callback) callback();
    });
  }

  function loadAvatarSettings() {
    document.getElementById('chat-my-nickname').value = settings.myNickname || '';
    document.getElementById('chat-other-nickname').value = settings.otherNickname || '';
    if (settings.myAvatar) {
      document.getElementById('chat-avatar-me-img').src = settings.myAvatar;
      document.getElementById('chat-avatar-me-img').style.display = 'block';
    }
    if (settings.otherAvatar) {
      document.getElementById('chat-avatar-other-img').src = settings.otherAvatar;
      document.getElementById('chat-avatar-other-img').style.display = 'block';
    }
    document.getElementById('chat-avatar-radius').value = settings.avatarRadius;
    document.getElementById('chat-avatar-radius-val').textContent = settings.avatarRadius + 'px';
    document.getElementById('chat-avatar-size').value = settings.avatarSize;
    document.getElementById('chat-avatar-size-val').textContent = settings.avatarSize + 'px';
    document.getElementById('chat-avatar-offset').value = settings.avatarOffset;
    document.getElementById('chat-avatar-offset-val').textContent = settings.avatarOffset + 'px';

    // 开关状态
    setToggle('chat-show-avatar', settings.showAvatar);
    setToggle('chat-each-avatar', settings.eachAvatar);
    setToggle('chat-avatar-transparent', settings.avatarTransparent);
    setToggle('chat-avatar-global', settings.avatarGlobal);

    // 对齐方式
    document.querySelectorAll('#chat-avatar-settings [data-align]').forEach(b => {
      b.classList.toggle('active', b.dataset.align === settings.avatarAlign);
    });
    document.getElementById('chat-avatar-offset-group').style.display = settings.avatarAlign === 'custom' ? 'block' : 'none';
  }

  function saveAvatarSettings() {
    settings.myNickname = document.getElementById('chat-my-nickname').value.trim();
    settings.otherNickname = document.getElementById('chat-other-nickname').value.trim();
    settings.avatarRadius = parseInt(document.getElementById('chat-avatar-radius').value);
    settings.avatarSize = parseInt(document.getElementById('chat-avatar-size').value);
    settings.avatarOffset = parseInt(document.getElementById('chat-avatar-offset').value);
    saveSettings(settings);
    updateNavTitle();
    renderMessages();
    toast('昵称头像已保存');
  }

  function loadFrequencySettings() {
    document.getElementById('chat-reply-min').value = settings.replyMin;
    document.getElementById('chat-reply-min-val').textContent = settings.replyMin + '秒';
    document.getElementById('chat-reply-max').value = settings.replyMax;
    document.getElementById('chat-reply-max-val').textContent = settings.replyMax + '秒';
    document.getElementById('chat-active-interval').value = settings.activeInterval;
    document.getElementById('chat-active-interval-val').textContent = settings.activeInterval + '分钟';
    document.getElementById('chat-combine-min').value = settings.combineMin;
    document.getElementById('chat-combine-min-val').textContent = settings.combineMin;
    document.getElementById('chat-combine-max').value = settings.combineMax;
    document.getElementById('chat-combine-max-val').textContent = settings.combineMax;

    setToggle('chat-read-ignore', settings.readIgnore);
    setToggle('chat-active-send', settings.activeSend);
    document.getElementById('chat-active-send-sub').classList.toggle('show', settings.activeSend);
    setToggle('chat-combine-cards', settings.combineCards);
    document.getElementById('chat-combine-cards-sub').classList.toggle('show', settings.combineCards);
    setToggle('chat-read-stamp', settings.readStamp);
    document.getElementById('chat-read-stamp-sub').classList.toggle('show', settings.readStamp);
    setToggle('chat-timestamp', settings.timestamp);
    document.getElementById('chat-timestamp-sub').classList.toggle('show', settings.timestamp);
  }

  function setToggle(elId, value) {
    const el = document.getElementById(elId);
    if (el) el.classList.toggle('on', value);
  }

  // ===== 初始化 =====
  function init() {
    bindEvents();
    updateReplyCounts();
    updateNavTitle();
    applyBeautyCss();
  }

  // ===== 暴露API =====
  window.chatApp = {
    openChat,
    closeAllChatPages,
    viewImage,
    toast
  };

  init();
})();