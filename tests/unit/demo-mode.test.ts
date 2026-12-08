import { describe, expect, it } from 'vitest';
import { DEMO_ACCOUNTS, getDemoAuthContextByEmail } from '@/lib/demo/mode';

describe('Demo Mode accounts', () => {
  it('resolves every quick demo account to a valid AuthContext', () => {
    for (const account of DEMO_ACCOUNTS) {
      const ctx = getDemoAuthContextByEmail(account.email);
      expect(ctx).not.toBeNull();
      expect(ctx?.profile.role).toBe(account.role);
      if (account.role === 'student') {
        expect(ctx?.student).not.toBeNull();
      }
    }
  });

  it('returns null for unknown email', () => {
    expect(getDemoAuthContextByEmail('unknown@example.com')).toBeNull();
  });
});

