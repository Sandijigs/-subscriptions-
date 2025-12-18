#!/usr/bin/env node
// Hiro Chainhooks Monitor - Tracks contract events for Builder Challenge
const http = require('http');
const fs = require('fs');

const CONFIG = {
  CONTRACT: 'ST384CVPNDTYA0E92TKJZQTYXQHNZSWGCAH0ER64E.subscriptions',
  PORT: 3000
};

const metrics = { events: [], revenue: 0 };

http.createServer((req, res) => {
  if (req.method === 'POST' && req.url === '/api/chainhook') {
    let body = '';
    req.on('data', d => body += d);
    req.on('end', () => {
      const event = JSON.parse(body);
      metrics.events.push({ event, time: new Date().toISOString() });
      fs.writeFileSync('metrics.json', JSON.stringify(metrics, null, 2));
      console.log('📥 Event received:', event);
      res.writeHead(200);
      res.end('OK');
    });
  } else {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(metrics, null, 2));
  }
}).listen(CONFIG.PORT, () => console.log(`🚀 Chainhook server: http://localhost:${CONFIG.PORT}`));
