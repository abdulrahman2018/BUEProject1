class InstagramAdapter {
  constructor() {
    this.channel = 'instagram';
  }

  parseIncomingMessage(payload) {
    const unifiedMessages = [];
    if (!payload || !payload.entry) return unifiedMessages;

    for (const entry of payload.entry) {
      for (const messaging of entry.messaging || []) {
        if (messaging.message) {
          unifiedMessages.push({
            id: messaging.message.mid,
            channel: 'instagram',
            conversationId: `ig_${messaging.sender.id}`,
            senderId: messaging.sender.id,
            direction: 'inbound',
            text: messaging.message.text,
            timestamp: new Date(messaging.timestamp).toISOString(),
            metadata: messaging.message.attachments ? { attachments: messaging.message.attachments } : {}
          });
        }
      }
    }

    return unifiedMessages;
  }
}

module.exports = InstagramAdapter;
