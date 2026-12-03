import { describe, expect, it } from 'vitest';
import { parseAllowedUsers, ssoUser } from './sso.js';

describe('parseAllowedUsers', () => {
  it('splits and trims a comma-separated list', () => {
    expect(parseAllowedUsers(' alice, bob ,,')).toEqual(['alice', 'bob']);
    expect(parseAllowedUsers(undefined)).toEqual([]);
    expect(parseAllowedUsers('')).toEqual([]);
  });
});

describe('ssoUser', () => {
  it('refuses a missing or empty header', () => {
    expect(ssoUser(null, [])).toBeNull();
    expect(ssoUser(undefined, [])).toBeNull();
    expect(ssoUser('   ', [])).toBeNull();
  });

  it('accepts any user when no allow-list is configured', () => {
    expect(ssoUser(' alice ', [])).toBe('alice');
  });

  it('filters on the allow-list', () => {
    expect(ssoUser('alice', ['alice', 'bob'])).toBe('alice');
    expect(ssoUser('eve', ['alice', 'bob'])).toBeNull();
  });
});
