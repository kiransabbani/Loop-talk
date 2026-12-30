import assert from 'node:assert/strict';
import test from 'node:test';
import { sessionCookieOptions } from '../utils/sessionCookieOptions.js';

test('uses a secure partitioned cookie on Render', () => {
  const options = sessionCookieOptions({ RENDER: 'true' });
  assert.equal(options.secure, true);
  assert.equal(options.sameSite, 'none');
  assert.equal(options.partitioned, true);
  assert.equal(options.httpOnly, true);
});

test('keeps local development cookies usable over HTTP', () => {
  const options = sessionCookieOptions({ NODE_ENV: 'development' });
  assert.equal(options.secure, false);
  assert.equal(options.sameSite, 'strict');
  assert.equal(options.partitioned, undefined);
});
