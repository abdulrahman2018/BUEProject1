class WhatsAppAdapter {
  constructor() {
    this.channel = 'whatsapp';
  }

  verifyWebhook(query, verifyToken) {
    const mode = query['hub.mode'];
    const token = query['hub.verify_token'];
    const challenge = query['hub.challenge'];

    if (mode === 'subscribe' && token === verifyToken) {
      return challenge;
    }
    return null;
  }

  parseIncomingMessage(payload) {
    const unifiedMessages = [];
    if (!payload || !payload.entry) return unifiedMessages;

    for (const entry of payload.entry) {
      for (const change of entry.changes || []) {
        if (change.field === 'messages' && change.value) {
          const value = change.value;
          const contacts = value.contacts || [];
          const contactMap = new Map();
          contacts.forEach(c => contactMap.set(c.wa_id, c.profile?.name));

          for (const msg of value.messages || []) {
            const senderId = msg.from;
            const senderName = contactMap.get(senderId) || senderId;

            unifiedMessages.push({
              id: msg.id,
              channel: 'whatsapp',
              conversationId: `wa_${senderId}`,
              senderId: senderId,
              senderName: senderName,
              direction: 'inbound',
              text: msg.text ? msg.text.body : undefined,
              timestamp: new Date(parseInt(msg.timestamp, 10) * 1000).toISOString(),
              metadata: { rawType: msg.type }
            });
          }
        }
      }
    }

    return unifiedMessages;
  }
}

module.exports = WhatsAppAdapter;
