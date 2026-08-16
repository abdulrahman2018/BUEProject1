class TelegramAdapter {
  constructor() {
    this.channel = 'telegram';
  }

  parseIncomingMessage(payload) {
    const unifiedMessages = [];
    if (!payload || !payload.message) return unifiedMessages;

    const msg = payload.message;
    const sender = msg.from || {};
    const senderName = [sender.first_name, sender.last_name].filter(Boolean).join(' ') || sender.username || `${sender.id}`;

    unifiedMessages.push({
      id: `${msg.message_id}`,
      channel: 'telegram',
      conversationId: `tg_${msg.chat.id}`,
      senderId: `${sender.id}`,
      senderName: senderName,
      direction: 'inbound',
      text: msg.text,
      timestamp: new Date(msg.date * 1000).toISOString(),
      metadata: { chatId: msg.chat.id }
    });

    return unifiedMessages;
  }
}

module.exports = TelegramAdapter;
