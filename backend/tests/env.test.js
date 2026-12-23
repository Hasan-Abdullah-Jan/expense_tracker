import assert from 'node:assert/strict';
import { test } from 'node:test';
import { withPassword } from '../src/config/env.js';

const REST = '@cluster0.example.mongodb.net/hisaab?retryWrites=true';

test('MONGODB_PASSWORD replaces the password in the connection string', () => {
  assert.equal(withPassword(`mongodb+srv://user:NEW_PASSWORD${REST}`, 'abc123'), `mongodb+srv://user:abc123${REST}`);
  assert.equal(withPassword(`mongodb+srv://user${REST}`, 'abc123'), `mongodb+srv://user:abc123${REST}`);
});

test('Special characters are encoded and spaces around the password are ignored', () => {
  const uri = withPassword(`mongodb+srv://user:old${REST}`, ' p@s:s/w%rd$& \n');
  assert.equal(decodeURIComponent(new URL(uri).password), 'p@s:s/w%rd$&');
  assert.ok(uri.endsWith(REST));
});

test('The connection string stays the same without a password or without a user', () => {
  assert.equal(withPassword(`mongodb+srv://user:old${REST}`, ''), `mongodb+srv://user:old${REST}`);
  assert.equal(withPassword('mongodb://127.0.0.1:27017', 'abc123'), 'mongodb://127.0.0.1:27017');
});
