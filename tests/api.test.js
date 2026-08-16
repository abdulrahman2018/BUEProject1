const assert = require('node:assert');
const test = require('node:test');
const http = require('node:http');
const app = require('../backend/src/index');

test('Backend API health check', (t, done) => {
  const server = app.listen(0, () => {
    const port = server.address().port;
    http.get(`http://localhost:${port}/health`, (res) => {
      assert.strictEqual(res.statusCode, 200);
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        const body = JSON.parse(data);
        assert.strictEqual(body.status, 'ok');
        server.close(() => done());
      });
    });
  });
});

test('Backend webhook ingestion and conversation API', (t, done) => {
  const server = app.listen(0, () => {
    const port = server.address().port;

    const payload = JSON.stringify({
      message: {
        message_id: 202,
        from: { id: 555, first_name: 'Bob' },
        chat: { id: 555 },
        date: 1600000000,
        text: 'Hello via Telegram'
      }
    });

    const req = http.request({
      hostname: 'localhost',
      port: port,
      path: '/api/webhooks/telegram',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(payload)
      }
    }, (res) => {
      assert.strictEqual(res.statusCode, 200);

      // Now query /api/conversations
      http.get(`http://localhost:${port}/api/conversations`, (convRes) => {
        assert.strictEqual(convRes.statusCode, 200);
        let convData = '';
        convRes.on('data', chunk => convData += chunk);
        convRes.on('end', () => {
          const body = JSON.parse(convData);
          assert.strictEqual(body.data.length, 1);
          assert.strictEqual(body.data[0].lastMessage, 'Hello via Telegram');
          server.close(() => done());
        });
      });
    });

    req.write(payload);
    req.end();
  });
});
