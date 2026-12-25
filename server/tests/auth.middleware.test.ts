import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { Request, Response } from 'express';
import { authenticate, requireAdmin } from '../src/middleware/auth.middleware';

function response() { const value: { code: number; body?: unknown; status(n: number): typeof value; json(b: unknown): typeof value } = { code: 200, status(n) { this.code = n; return this; }, json(b) { this.body = b; return this; } }; return value; }
describe('auth middleware', () => {
  it('rejects protected requests without a bearer token', async () => { const res = response(); let called = false; await authenticate({ header: () => undefined } as unknown as Request, res as unknown as Response, (() => { called = true; }) as never); assert.equal(res.code, 401); assert.equal(called, false); });
  it('blocks regular users from admin-only actions', () => { const res = response(); let called = false; requireAdmin({ user: { uid: 'u', email: 'user@example.com', role: 'user' } } as unknown as Request, res as unknown as Response, (() => { called = true; }) as never); assert.equal(res.code, 403); assert.equal(called, false); });
});
