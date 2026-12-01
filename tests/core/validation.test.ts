import test from 'node:test';
import assert from 'node:assert/strict';
import {validateEmail, validateName, validatePassword, validateRequired} from '../../src/core/validation';

test('validateEmail', () => {
  assert.equal(validateEmail('student@university.edu'), null);
  assert.equal(validateEmail('  user@example.com  '), null);
  assert.equal(validateEmail(''), 'Email is required.');
  assert.equal(validateEmail('   '), 'Email is required.');
  assert.equal(validateEmail('missing-at-sign.com'), 'Enter a valid email address.');
  assert.equal(validateEmail('a@b'), 'Enter a valid email address.');
  assert.equal(validateEmail('a b@example.com'), 'Enter a valid email address.');
});

test('validatePassword enforces length, letters and digits', () => {
  assert.equal(validatePassword('correct1'), null);
  assert.equal(validatePassword('Longer9pass'), null);
  assert.equal(validatePassword('Ab1'), 'Password must be at least 8 characters.');
  assert.equal(validatePassword('password'), 'Password must contain at least one number.');
  assert.equal(validatePassword('12345678'), 'Password must contain at least one letter.');
});

test('validateRequired', () => {
  assert.equal(validateRequired('copier', 'Shop name'), null);
  assert.equal(validateRequired('  ', 'Shop name'), 'Shop name is required.');
});

test('validateName', () => {
  assert.equal(validateName('Arjun Yadav'), null);
  assert.equal(validateName('A'), 'Enter your full name.');
  assert.equal(validateName(''), 'Enter your full name.');
});
