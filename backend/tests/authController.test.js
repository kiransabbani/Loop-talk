import assert from 'node:assert/strict';
import test from 'node:test';
import jwt from 'jsonwebtoken';
import { me } from '../controllers/authController.js';

function createResponse() {
  return {
    json(body) {
      this.body = body;
      return this;
    }
  };
}

test('returns an anonymous user when no session cookie is present', async () => {
  const response = createResponse();

  await me({ cookies: {} }, response);

  assert.deepEqual(response.body, { user: null });
});

test('returns an anonymous user for an invalid session cookie', async () => {
  process.env.JWT_SECRET = 'test-secret';
  const response = createResponse();

  await me({ cookies: { session: 'invalid-token' } }, response);

  assert.deepEqual(response.body, { user: null });
});

test('returns an anonymous user for an expired session cookie', async () => {
  process.env.JWT_SECRET = 'test-secret';
  const response = createResponse();
  const token = jwt.sign({ sub: 'user-id' }, process.env.JWT_SECRET, { expiresIn: -1 });

  await me({ cookies: { session: token } }, response);

  assert.deepEqual(response.body, { user: null });
});
