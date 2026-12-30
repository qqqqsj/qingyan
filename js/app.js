/**
 * 青言 · 主应用控制器
 */
(function() {
  'use strict';

  const STORAGE_KEY = 'QINGYAN_APP_DATA_V1';
  let appData;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    appData = raw ? JSON.parse(raw) : window.QINGYAN_DEFAULT_DATA;
  } catch(e) {
    appData = window.QINGYAN_DEFAULT_DATA;
  }

  function saveData() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(appData));
  }

  const engine = new window.QingyanEngine(appData);

  // DOM 元素引用
  const liveTime = document.getElementById('liveTime');
  const islandCapsule = document.getElementById('islandCapsule');
  const islandMoodText = document.getElementById('islandMoodText');
  const dreamDeckScroll = document.getElementById('dreamDeckScroll');
  const chatViewport = document.getElementById('chatViewport');
  const messageStream = document.getElementById('messageStream');
  const userInput = document.getElementById('userInput');
  const sendBtn = document.getElementById('sendBtn');
  const charWalletBalance = document.getElementById('charWalletBalance');
  const letterCount = document.getElementById('letterCount');
  const mailboxPane = document.getElementById('mailboxPane');

  // 更新时间
  function updateClock() {
    const now = new Date();
    const h = String(now.getHours()).padStart(2, '0');
    const m = String(now.getMinutes()).padStart(2, '0');
    liveTime.textContent = `${h}:${m}`;
  }
  updateClock();
  setInterval(updateClock, 1000);

  // 获取当前活跃梦角
  function getActiveChar() {
    if (appData.activeCharId === 'all') return null;
    return appData.characters.find(c => c.id === appData.activeCharId) || appData.characters[0];
  }

  // 渲染顶部多梦角通透轮盘
  function renderDreamDeck() {
    dreamDeckScroll.innerHTML = '';

    // “与大家 (同场)”徽章
    const allChip = document.createElement('div');
    allChip.className = 'deck-chip ' + (appData.activeCharId === 'all' ? 'active' : '');
    allChip.innerHTML = '<div class="chip-avatar">✨</div><span class="chip-name">与大家 (同场)</span>';
    allChip.onclick = () => switchActiveChar('all');
    dreamDeckScroll.appendChild(allChip);

    // 各梦角徽章
    appData.characters.forEach(char => {
      const chip = document.createElement('div');
      chip.className = 'deck-chip ' + (appData.activeCharId === char.id ? 'active' : '');
      chip.innerHTML = `
        <div class="chip-avatar">${char.avatar || '梦'}</div>
        <span class="chip-name">${char.name}</span>
      `;
      chip.onclick = () => switchActiveChar(char.id);
      dreamDeckScroll.appendChild(chip);
    });

    updateIslandMood();
  }

  // 切换活跃梦角
  function switchActiveChar(charId) {
    appData.activeCharId = charId;
    saveData();
    renderDreamDeck();

    const active = getActiveChar();
    if (active) {
      appendSystemNotice(`已无感切换至【${active.name}】，TA 正静静注视着你。`);
    } else {
      appendSystemNotice('已切换至【与大家 (同场)】，发出的消息在场梦角均会感应聆听。');
    }
  }

  // 更新状态栏灵动心境岛
  function updateIslandMood() {
    const active = getActiveChar();
    if (active) {
      const mc = active.mindChain || { emotion: '平静', heart: '注视', intent: '陪伴' };
      islandMoodText.textContent = `${active.name} · ${mc.emotion} · ${mc.heart}`;
    } else {
      islandMoodText.textContent = '群岛共鸣 · 都在身边';
    }
    if (charWalletBalance && active) {
      charWalletBalance.textContent = `¥ ${(active.balance || 0).toFixed(2)}`;
    }
  }

  // 消息流渲染器
  function appendUserMessage(text) {
    const row = document.createElement('div');
    row.className = 'msg-row user';
    row.innerHTML = `
      <div class="msg-content-wrap">
        <div class="user-bubble">${escapeHtml(text)}</div>
      </div>
    `;
    messageStream.appendChild(row);
    scrollToBottom();
  }

  function appendCharCard(reply) {
    const row = document.createElement('div');
    row.className = 'msg-row char';

    let extraHtml = '';
    if (reply.whisper) {
      extraHtml += `<div class="card-whisper">${reply.whisper}</div>`;
    }
    if (reply.chips && reply.chips.length > 0) {
      extraHtml += `
        <div class="composed-chips-bar">
          ${reply.chips.map(c => `<span class="composed-chip">${c}</span>`).join('')}
        </div>
      `;
    }

    row.innerHTML = `
      <div class="msg-avatar">${reply.char.avatar || '梦'}</div>
      <div class="msg-content-wrap">
        <span class="msg-sender-title">${reply.char.name}</span>
        <div class="char-card-bubble">
          <span class="card-mood-tag"><i class="fas fa-heart"></i> ${reply.tag}</span>
          <div class="card-text">${reply.content}</div>
          ${extraHtml}
        </div>
      </div>
    `;
    messageStream.appendChild(row);
    scrollToBottom();
  }

  function appendSystemNotice(text) {
    const tip = document.createElement('div');
    tip.className = 'system-tip';
    tip.textContent = text;
    messageStream.appendChild(tip);
    scrollToBottom();
  }

  function scrollToBottom() {
    chatViewport.scrollTop = chatViewport.scrollHeight;
  }

  function escapeHtml(text) {
    return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  // 用户发自然消息处理
  function handleSend() {
    const text = userInput.value.trim();
    if (!text) return;

    appendUserMessage(text);
    userInput.value = '';

    const active = getActiveChar();

    if (active) {
      // 单梦角回复
      setTimeout(() => {
        const reply = engine.generateReply(active, text);
        appendCharCard(reply);
        updateIslandMood();
        saveData();
      }, 500);
    } else {
      // 全体同场轮回复
      appData.characters.forEach((char, idx) => {
        setTimeout(() => {
          const reply = engine.generateReply(char, text);
          appendCharCard(reply);
          saveData();
        }, 500 + idx * 650);
      });
    }
  }

  sendBtn.addEventListener('click', handleSend);
  userInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') handleSend();
  });

  // 模态弹窗系统
  document.querySelectorAll('[data-modal]').forEach(btn => {
    btn.addEventListener('click', () => {
      const modalId = btn.getAttribute('data-modal');
      const target = document.getElementById(modalId);
      if (target) {
        target.classList.add('active');
        if (modalId === 'modal-wallet') updateIslandMood();
        if (modalId === 'modal-workshop') renderWorkshop('cards');
        if (modalId === 'modal-letter') renderLetters();
      }
    });
  });

  document.querySelectorAll('.modal-close').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.target.closest('.glass-modal').classList.remove('active');
    });
  });

  // 1. 问问 TA
  const addOptBtn = document.getElementById('addOptBtn');
  const askOptionsBox = document.getElementById('askOptionsBox');
  const submitAskBtn = document.getElementById('submitAskBtn');
  const askQuestion = document.getElementById('askQuestion');
  const askResultBox = document.getElementById('askResultBox');

  addOptBtn.addEventListener('click', () => {
    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'glass-input opt-field';
    input.placeholder = `选项 ${String.fromCharCode(65 + askOptionsBox.children.length)}`;
    askOptionsBox.appendChild(input);
  });

  submitAskBtn.addEventListener('click', () => {
    const q = askQuestion.value.trim();
    const opts = Array.from(askOptionsBox.querySelectorAll('.opt-field')).map(i => i.value.trim()).filter(Boolean);
    if (!q || opts.length === 0) return alert('请填写问题和至少一个选项');

    const active = getActiveChar() || appData.characters[0];
    const pick = opts[Math.floor(Math.random() * opts.length)];
    askResultBox.innerHTML = `
      <div style="background:rgba(99,102,241,0.06); border:1px solid rgba(99,102,241,0.2); padding:12px; border-radius:14px; margin-top:12px;">
        <div style="font-size:12px; color:var(--text-sub);">${active.name} 轻声为你决定：</div>
        <div style="font-size:16px; font-weight:600; color:var(--accent-color); margin-top:4px;">✨ 【${pick}】</div>
      </div>
    `;
    appendSystemNotice(`问问TA【${q}】➔ ${active.name} 替你选择了【${pick}】`);
  });

  // 2. 心信箱
  const tabWrite = document.getElementById('tabWrite');
  const tabMailbox = document.getElementById('tabMailbox');
  const writeLetterPane = document.getElementById('writeLetterPane');
  const letterBody = document.getElementById('letterBody');
  const sendLetterBtn = document.getElementById('sendLetterBtn');

  tabWrite.addEventListener('click', () => {
    tabWrite.classList.add('active');
    tabMailbox.classList.remove('active');
    writeLetterPane.style.display = 'block';
    mailboxPane.style.display = 'none';
  });

  tabMailbox.addEventListener('click', () => {
    tabMailbox.classList.add('active');
    tabWrite.classList.remove('active');
    writeLetterPane.style.display = 'none';
    mailboxPane.style.display = 'block';
    renderLetters();
  });

  sendLetterBtn.addEventListener('click', () => {
    const text = letterBody.value.trim();
    if (!text) return alert('请写下你想说的话');
    const active = getActiveChar() || appData.characters[0];
    letterBody.value = '';
    document.getElementById('modal-letter').classList.remove('active');
    appendSystemNotice(`信件已封缄并投递至【${active.name}】的信箱。`);

    // 模拟角色过一会儿回信
    setTimeout(() => {
      const now = new Date();
      appData.letters.unshift({
        id: 'letter_' + Date.now(),
        sender: active.name,
        time: `${now.getHours()}:${String(now.getMinutes()).padStart(2, '0')}`,
        content: `展信悦。你的来信我已收到，字里行间的温存很打动我。愿接下来的日子，我们依然心意相通。`
      });
      saveData();
      appendSystemNotice(`【${active.name}】给你回信了，已收录进心信箱。`);
    }, 4000);
  });

  function renderLetters() {
    letterCount.textContent = appData.letters.length;
    if (appData.letters.length === 0) {
      mailboxPane.innerHTML = '<div class="empty-hint">信箱里静悄悄的，回信还在路上...</div>';
      return;
    }
    mailboxPane.innerHTML = appData.letters.map(l => `
      <div style="background:rgba(255,255,255,0.7); border:1px solid var(--glass-border); padding:14px; border-radius:16px; margin-bottom:10px;">
        <div style="display:flex; justify-content:space-between; font-size:12px; color:var(--text-dim); margin-bottom:6px;">
          <span>来自 ${l.sender}</span>
          <span>${l.time}</span>
        </div>
        <div style="font-family:var(--font-serif); font-size:14px; line-height:1.6; color:var(--text-main);">${l.content}</div>
      </div>
    `).join('');
  }

  // 3. 听歌
  const songInput = document.getElementById('songInput');
  const shareSongBtn = document.getElementById('shareSongBtn');
  const currentSongTitle = document.getElementById('currentSongTitle');
  const currentSongArtist = document.getElementById('currentSongArtist');

  shareSongBtn.addEventListener('click', () => {
    const song = songInput.value.trim();
    if (!song) return alert('请输入歌名或链接');
    const active = getActiveChar() || appData.characters[0];
    currentSongTitle.textContent = song;
    currentSongArtist.textContent = `与 ${active.name} 一同聆听中`;
    songInput.value = '';
    document.getElementById('modal-music').classList.remove('active');
    appendSystemNotice(`与【${active.name}】戴上了同一副耳机，开始播放《${song}》`);
  });

  // 4. 好感钱包转账
  const doTransferBtn = document.getElementById('doTransferBtn');
  doTransferBtn.addEventListener('click', () => {
    const amt = parseFloat(document.getElementById('transferAmt').value);
    const note = document.getElementById('transferNote').value.trim() || '心意转账';
    if (!amt || amt <= 0) return alert('请输入正确的转账金额');

    const active = getActiveChar() || appData.characters[0];
    active.balance = (active.balance || 0) + amt;
    saveData();
    updateIslandMood();
    document.getElementById('transferAmt').value = '';
    document.getElementById('transferNote').value = '';
    document.getElementById('modal-wallet').classList.remove('active');
    appendSystemNotice(`向【${active.name}】转账 ¥${amt.toFixed(2)}（附言：${note}），TA的心里泛起阵阵涟漪。`);
  });

  // 5. 字卡工坊配置面板
  const workshopPane = document.getElementById('workshopPane');
  function renderWorkshop(tab) {
    const active = getActiveChar() || appData.characters[0];

    if (tab === 'cards') {
      workshopPane.innerHTML = `
        <div style="font-size:12.5px; color:var(--text-sub); margin-bottom:8px;">当前【${active.name}】的专属字卡（${active.cards.length} 张）：</div>
        <div style="display:flex; flex-direction:column; gap:6px; max-height:240px; overflow-y:auto; margin-bottom:12px;">
          ${active.cards.map((c, i) => `
            <div style="background:rgba(255,255,255,0.7); border:1px solid var(--glass-border); padding:8px 12px; border-radius:10px; font-size:13px; font-family:var(--font-serif); display:flex; justify-content:space-between; align-items:center;">
              <span>${c}</span>
              <button onclick="window.__delCard(${i})" style="border:none; background:none; color:var(--text-dim); cursor:pointer;">&times;</button>
            </div>
          `).join('')}
        </div>
        <input type="text" id="newCardInput" class="glass-input" placeholder="输入新的专属字卡句子...">
        <button id="addCardBtn" class="glass-btn-primary">+ 存入字卡库</button>
      `;
      document.getElementById('addCardBtn').onclick = () => {
        const text = document.getElementById('newCardInput').value.trim();
        if (!text) return;
        active.cards.push(text.startsWith('“') ? text : `“${text}”`);
        saveData();
        renderWorkshop('cards');
      };
    } else if (tab === 'dict') {
      workshopPane.innerHTML = `
        <div style="font-size:12.5px; color:var(--text-sub); margin-bottom:8px;">【${active.name}】的词典碎片（拼词用）：</div>
        <div style="display:flex; flex-wrap:wrap; gap:6px; margin-bottom:12px;">
          ${active.dictWords.map((w, i) => `
            <span style="background:rgba(255,255,255,0.8); border:1px solid var(--glass-border); padding:4px 8px; border-radius:8px; font-size:12px; display:inline-flex; align-items:center; gap:4px;">
              ${w}
              <button onclick="window.__delWord(${i})" style="border:none; background:none; color:var(--text-dim); cursor:pointer; font-size:12px;">&times;</button>
            </span>
          `).join('')}
        </div>
        <input type="text" id="newWordInput" class="glass-input" placeholder="输入新的词条（如：月光）">
        <button id="addWordBtn" class="glass-btn-primary">+ 添加到词典</button>
      `;
      document.getElementById('addWordBtn').onclick = () => {
        const word = document.getElementById('newWordInput').value.trim();
        if (!word) return;
        active.dictWords.push(word);
        saveData();
        renderWorkshop('dict');
      };
    } else if (tab === 'chars') {
      workshopPane.innerHTML = `
        <div style="font-size:12.5px; color:var(--text-sub); margin-bottom:8px;">入驻中的梦角列表：</div>
        <div style="display:flex; flex-direction:column; gap:8px; margin-bottom:14px;">
          ${appData.characters.map(c => `
            <div style="background:rgba(255,255,255,0.7); border:1px solid var(--glass-border); padding:10px 14px; border-radius:14px; display:flex; justify-content:space-between; align-items:center;">
              <div>
                <div style="font-size:14px; font-weight:600;">${c.name}</div>
                <div style="font-size:11px; color:var(--text-dim);">${c.title} · 好感金: ¥${(c.balance||0).toFixed(2)}</div>
              </div>
            </div>
          `).join('')}
        </div>
        <input type="text" id="newCharName" class="glass-input" placeholder="新梦角名字（如：沈星回）">
        <input type="text" id="newCharTitle" class="glass-input" placeholder="简述特征（如：银发清冷 · 猎人）">
        <button id="addNewCharBtn" class="glass-btn-primary">+ 迎接新梦角</button>
      `;
      document.getElementById('addNewCharBtn').onclick = () => {
        const name = document.getElementById('newCharName').value.trim();
        const title = document.getElementById('newCharTitle').value.trim() || '专属梦角';
        if (!name) return alert('请输入名字');
        appData.characters.push({
          id: 'char_' + Date.now(),
          name: name,
          avatar: name.charAt(0),
          title: title,
          balance: 520.00,
          mindChain: { emotion: '平静', heart: '注视', intent: '陪伴' },
          cards: [`“初次见面，很高兴能来到你的身边。”`],
          dictWords: ['初见', '相遇', '清晨', '温暖', '目光']
        });
        saveData();
        renderDreamDeck();
        renderWorkshop('chars');
      };
    }
  }

  // 挂载全局删除助手
  window.__delCard = function(idx) {
    const active = getActiveChar() || appData.characters[0];
    active.cards.splice(idx, 1);
    saveData();
    renderWorkshop('cards');
  };
  window.__delWord = function(idx) {
    const active = getActiveChar() || appData.characters[0];
    active.dictWords.splice(idx, 1);
    saveData();
    renderWorkshop('dict');
  };

  document.getElementById('tabWorkshopCards').onclick = (e) => {
    switchWorkshopTab(e.target);
    renderWorkshop('cards');
  };
  document.getElementById('tabWorkshopDict').onclick = (e) => {
    switchWorkshopTab(e.target);
    renderWorkshop('dict');
  };
  document.getElementById('tabWorkshopChars').onclick = (e) => {
    switchWorkshopTab(e.target);
    renderWorkshop('chars');
  };

  function switchWorkshopTab(btn) {
    document.querySelectorAll('#modal-workshop .tab-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
  }

  // 初始化入口
  function init() {
    renderDreamDeck();
    appendSystemNotice('欢迎来到青言 · 通透心意字卡空间');
    const active = getActiveChar() || appData.characters[0];
    setTimeout(() => {
      appendCharCard({
        type: 'card',
        tag: '初见信物',
        content: `“微风吹过来了，你今天有什么想对我倾诉的吗？”`,
        char: active
      });
    }, 400);
  }

  init();
})();
