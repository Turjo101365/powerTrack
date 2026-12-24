const { after, before, beforeEach, test } = require('node:test');
const assert = require('node:assert/strict');
const { start, stop, reset, call } = require('./server');

before(start);
beforeEach(async () => { process.env.ADMIN_PASSWORD = 'correct horse'; await reset(); });
after(stop);

const login = password => call('POST', '/api/auth/login', { password });
const cookieOf = res => res.headers.get('set-cookie').split(';')[0];
const switchOff = cookie => call('POST', '/api/devices/relay', { relay_state: 'OFF' }, cookie ? { cookie } : {});

test('the right password lets the owner switch the relay', async () => {
  assert.equal((await switchOff()).status, 401);
  const res = await login('correct horse');
  assert.match(res.headers.get('set-cookie'), /HttpOnly/);
  assert.match(res.headers.get('set-cookie'), /SameSite=Strict/);
  assert.equal((await switchOff(cookieOf(res))).status, 200);
  assert.deepEqual((await call('GET', '/api/auth/me', undefined, { cookie: cookieOf(res) })).body, { enabled: true, signed_in: true });
  assert.deepEqual((await call('GET', '/api/auth/me')).body, { enabled: true, signed_in: false });
});

test('a changed or expired cookie is worth nothing', async () => {
  const [name, value] = cookieOf(await login('correct horse')).split('=');
  const [expires, signature] = value.split('.');
  assert.equal((await switchOff(`${name}=${Number(expires) + 1}.${signature}`)).status, 401);
  assert.equal((await switchOff(`${name}=1000.${signature}`)).status, 401);
  assert.equal((await switchOff(`${name}=`)).status, 401);
});

test('a new password ends the old sessions', async () => {
  const cookie = cookieOf(await login('correct horse'));
  process.env.ADMIN_PASSWORD = 'something new';
  assert.equal((await switchOff(cookie)).status, 401);
});

test('without a password on the server nobody can sign in', async () => {
  delete process.env.ADMIN_PASSWORD;
  assert.equal((await login('')).status, 503);
  assert.equal((await login('undefined')).status, 503);
  assert.equal((await switchOff('powertrack_session=9999999999999.x')).status, 401);
});

test('after ten wrong passwords the address has to wait', async () => {
  for (let i = 0; i < 10; i++) assert.equal((await login('guess')).status, 401);
  assert.equal((await login('correct horse')).status, 429);
});
