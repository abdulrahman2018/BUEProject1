const assert = require('node:assert');
const test = require('node:test');

const WhatsAppAdapter = require('../integrations/whatsapp');
const InstagramAdapter = require('../integrations/instagram');
const MessengerAdapter = require('../integrations/messenger');
const TelegramAdapter = require('../integrations/telegram');

test('WhatsAppAdapter parses inbound message correctly', () => {
  const adapter = new WhatsAppAdapter();
  const payload = {
    entry: [{
      changes: [{
        field: 'messages',
        value: {
          contacts: [{ wa_id: '1234567890', profile: { name: 'John Doe' } }],
          messages: [{
            id: 'wamid.HBgLMTIzNDU2Nzg5MA==',
            from: '1234567890',
            timestamp: '1600000000',
            type: 'text',
            text: { body: 'Hello world' }
          }]
        }
      }]
    }]
  };

  const messages = adapter.parseIncomingMessage(payload);
  assert.strictEqual(messages.length, 1);
  assert.strictEqual(messages[0].channel, 'whatsapp');
  assert.strictEqual(messages[0].senderName, 'John Doe');
  assert.strictEqual(messages[0].text, 'Hello world');
});

test('TelegramAdapter parses inbound message correctly', () => {
  const adapter = new TelegramAdapter();
  const payload = {
    message: {
      message_id: 101,
      from: { id: 98765, first_name: 'Alice', last_name: 'Smith' },
      chat: { id: 98765 },
      date: 1600000000,
      text: 'Telegram test message'
    }
  };

  const messages = adapter.parseIncomingMessage(payload);
  assert.strictEqual(messages.length, 1);
  assert.strictEqual(messages[0].channel, 'telegram');
  assert.strictEqual(messages[0].senderName, 'Alice Smith');
  assert.strictEqual(messages[0].text, 'Telegram test message');
});
