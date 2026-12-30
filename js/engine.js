/**
 * 青言 · 心意字卡与拼词响应引擎
 */
class QingyanEngine {
  constructor(data) {
    this.data = data;
    this.emotions = ['平静温和', '雀跃期待', '隐隐想念', '心疼关切', '专注凝视', '害羞微醺', '浅浅心动'];
    this.hearts = ['悄悄注视', '想要抱抱', '默默护佑', '无限包容', '渴望回应', '藏不住的笑意', '心软如水'];
    this.intents = ['想要陪伴', '撒娇索求', '提供支持', '轻轻倾听', '分享日常', '确认偏爱', '确认你在'];
  }

  // 推动梦角心意演进
  advanceMindChain(char) {
    const pick = arr => arr[Math.floor(Math.random() * arr.length)];
    char.mindChain = {
      emotion: pick(this.emotions),
      heart: pick(this.hearts),
      intent: pick(this.intents)
    };
    return char.mindChain;
  }

  // 根据用户自然输入，生成梦角侧的字卡式回复
  generateReply(char, userText) {
    this.advanceMindChain(char);

    // 回复模式分配：
    // 40% 专属单张字卡
    // 30% 拼字卡模式（带耳语心意）
    // 30% 词典拼词模式（碎片诗性断句）
    const rand = Math.random();

    if (rand < 0.4) {
      const cards = (char.cards && char.cards.length > 0) ? char.cards : ['“收到你的心意了。”'];
      const card = cards[Math.floor(Math.random() * cards.length)];
      return {
        type: 'card',
        tag: '专享字卡',
        content: card,
        char: char
      };
    } else if (rand < 0.7) {
      const cards = (char.cards && char.cards.length > 0) ? char.cards : ['“正在看着你。”'];
      const card = cards[Math.floor(Math.random() * cards.length)];
      const whisper = `（TA心意流转：${char.mindChain.emotion} ➔ ${char.mindChain.heart} ➔ ${char.mindChain.intent}）`;
      return {
        type: 'composed_card',
        tag: '拼字回应',
        content: card,
        whisper: whisper,
        char: char
      };
    } else {
      const words = char.dictWords || ['温柔', '晚风', '心动', '陪伴'];
      const count = Math.min(words.length, Math.floor(Math.random() * 3) + 2);
      const shuffled = [...words].sort(() => 0.5 - Math.random());
      const selected = shuffled.slice(0, count);
      return {
        type: 'dict_composed',
        tag: '词典拼词',
        content: `“${selected.join(' · ')}”`,
        chips: selected,
        char: char
      };
    }
  }
}

window.QingyanEngine = QingyanEngine;
