const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 9042;
const DB = path.join(__dirname, 'data', 'database.json');
const SESSIONS = path.join(__dirname, 'data', 'sessions.json');
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

function read(file, fallback) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return fallback; }
}
function write(file, data) { fs.writeFileSync(file, JSON.stringify(data, null, 2)); }
function isExpired(user) {
  return user.expiredDate && new Date(user.expiredDate) < new Date();
}
app.get('/ping', (_req, res) => res.json({ ok: true, service: 'VOID AETHERS login' }));

app.post('/api/auth/validate', (req, res) => {
  const { username, password, androidId } = req.body || {};
  if (!username || !password || !androidId) return res.status(400).json({ valid: false, message: 'Missing credentials/device id' });
  const users = read(DB, []);
  const user = users.find(u => u.username === username && u.password === password);
  if (!user) return res.json({ valid: false });
  if (isExpired(user)) return res.json({ valid: true, expired: true });
  const key = crypto.randomBytes(24).toString('hex');
  const sessions = read(SESSIONS, []);
  const record = { username, androidId, sessionKey: key, lastLogin: new Date().toISOString() };
  const idx = sessions.findIndex(s => s.username === username && s.androidId === androidId);
  if (idx >= 0) sessions[idx] = record; else sessions.push(record);
  write(SESSIONS, sessions);
  return res.json({ valid: true, expired: false, key, expiredDate: user.expiredDate || null, role: user.role || 'member', listBug: [], listPayload: [], listDdoS: [], news: [] });
});

app.get('/api/auth/myInfo', (req, res) => {
  const { username, password, androidId, key } = req.query;
  const user = read(DB, []).find(u => u.username === username && u.password === password);
  const session = read(SESSIONS, []).find(s => s.username === username && s.sessionKey === key && s.androidId === androidId);
  if (!user || !session) return res.json({ valid: false });
  if (isExpired(user)) return res.json({ valid: true, expired: true });
  return res.json({ valid: true, expired: false, key, username, password: '******', expiredDate: user.expiredDate || null, role: user.role || 'member', listBug: [], listPayload: [], listDdoS: [], news: [] });
});

app.listen(PORT, '0.0.0.0', () => console.log('VOID AETHERS login server listening on ' + PORT));
