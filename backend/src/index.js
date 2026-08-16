const express = require('express');
const WhatsAppAdapter = require('../../integrations/whatsapp');
const InstagramAdapter = require('../../integrations/instagram');
const MessengerAdapter = require('../../integrations/messenger');
const TelegramAdapter = require('../../integrations/telegram');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

const adapters = {
  whatsapp: new WhatsAppAdapter(),
  instagram: new InstagramAdapter(),
  messenger: new MessengerAdapter(),
  telegram: new TelegramAdapter()
};

// In-memory data store for unified messages and conversations
const messagesStore = [];
const processedEvents = new Set();

app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'channel-manager-backend' });
});

// Webhook Verification (e.g., Meta WhatsApp/Instagram/Messenger)
app.get('/api/webhooks/:channel', (req, res) => {
  const { channel } = req.params;
  const adapter = adapters[channel];

  if (!adapter || !adapter.verifyWebhook) {
    return res.status(404).json({ error: { code: 'CHANNEL_NOT_FOUND', message: 'Channel or verification not supported' } });
  }

  const verifyToken = process.env.META_VERIFY_TOKEN || 'default_verify_token';
  const challenge = adapter.verifyWebhook(req.query, verifyToken);

  if (challenge) {
    return res.status(200).send(challenge);
  } else {
    return res.status(403).json({ error: { code: 'VERIFICATION_FAILED', message: 'Verification token mismatch' } });
  }
});

// Incoming Webhook Events Processing
app.post('/api/webhooks/:channel', (req, res) => {
  const { channel } = req.params;
  const adapter = adapters[channel];

  if (!adapter) {
    return res.status(404).json({ error: { code: 'CHANNEL_NOT_FOUND', message: 'Unsupported channel' } });
  }

  try {
    const parsedMessages = adapter.parseIncomingMessage(req.body);

    // Filter duplicates and record unified messages
    for (const msg of parsedMessages) {
      if (!processedEvents.has(msg.id)) {
        processedEvents.add(msg.id);
        messagesStore.push(msg);
      }
    }

    return res.status(200).json({ status: 'success', processed: parsedMessages.length });
  } catch (err) {
    console.error(`Error processing ${channel} webhook:`, err);
    return res.status(500).json({ error: { code: 'PROCESSING_ERROR', message: err.message } });
  }
});

// REST API: Get unified conversations
app.get('/api/conversations', (req, res) => {
  const conversationsMap = new Map();

  for (const msg of messagesStore) {
    if (!conversationsMap.has(msg.conversationId)) {
      conversationsMap.set(msg.conversationId, {
        id: msg.conversationId,
        channel: msg.channel,
        senderId: msg.senderId,
        senderName: msg.senderName,
        lastMessage: msg.text,
        lastActivityAt: msg.timestamp
      });
    } else {
      const conv = conversationsMap.get(msg.conversationId);
      conv.lastMessage = msg.text;
      conv.lastActivityAt = msg.timestamp;
    }
  }

  res.json({ data: Array.from(conversationsMap.values()) });
});

// REST API: Get messages for a conversation
app.get('/api/conversations/:id/messages', (req, res) => {
  const { id } = req.params;
  const conversationMessages = messagesStore.filter(m => m.conversationId === id);
  res.json({ data: conversationMessages });
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server listening on port ${PORT}`);
  });
}

module.exports = app;
