import assert from 'node:assert/strict';
import test from 'node:test';
import { isTrustedOrigin } from '../utils/trustedOrigin.js';

const allowedOrigins = ['https://loop-talk-mbdo.onrender.com'];

test('accepts the configured frontend origin', () => {
  assert.equal(isTrustedOrigin('https://loop-talk-mbdo.onrender.com', allowedOrigins), true);
});

test('rejects an unconfigured browser origin', () => {
  assert.equal(isTrustedOrigin('https://untrusted.example', allowedOrigins), false);
});

test('allows requests without an Origin header', () => {
  assert.equal(isTrustedOrigin(undefined, allowedOrigins), true);
});
