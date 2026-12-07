const { io } = require('socket.io-client');

const BASE = 'http://localhost:3000';
const password = process.argv[2];

async function main() {
  const login = await fetch(`${BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'organizer@example.com', password }),
  });
  if (!login.ok) {
    console.log('Login failed:', login.status, '(check the password)');
    process.exit(1);
  }
  const { accessToken } = await login.json();
  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${accessToken}`,
  };

  const socket = io(BASE, { auth: { token: accessToken } });
  socket.on('connect_error', (e) => {
    console.log('Refused:', e.message);
    process.exit(1);
  });
  socket.onAny((type, data) => console.log('LIVE MESSAGE:', type, data));
  await new Promise((resolve) => socket.on('connect', resolve));
  console.log('Connected');

  const created = await fetch(`${BASE}/api/events/1/sessions`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ title: 'Opening talk', startsAt: '2026-12-01T10:00:00.000Z' }),
  });
  const session = await created.json();
  console.log('Create session:', created.status);

  const patched = await fetch(`${BASE}/api/events/1/sessions/${session.id}`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify({ title: 'Live test' }),
  });
  console.log('Edit session:', patched.status);

  setTimeout(() => {
    socket.close();
    process.exit(0);
  }, 1000);
}

main();