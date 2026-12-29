import assert from 'node:assert/strict';
import test from 'node:test';
import { asyncHandler } from '../utils/asyncHandler.js';

test('forwards rejected route-handler promises to Express', async () => {
  const failure = new Error('route failed');
  let forwarded;

  await asyncHandler(async () => {
    throw failure;
  })({}, {}, error => {
    forwarded = error;
  });

  assert.equal(forwarded, failure);
});

test('forwards synchronous route-handler errors to Express', async () => {
  const failure = new Error('route failed');
  let forwarded;

  await asyncHandler(() => {
    throw failure;
  })({}, {}, error => {
    forwarded = error;
  });

  assert.equal(forwarded, failure);
});
