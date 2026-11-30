import type { ConfigService } from '@nestjs/config';
import type { Request, Response } from 'express';
import { RefreshCookie } from '../../apps/management_api/src/auth/refresh-cookie';
import type { Environment } from '../../packages/shared/src/config/environment';

const cookieWith = (secure: boolean): RefreshCookie =>
  new RefreshCookie({ get: () => secure } as unknown as ConfigService<Environment, true>);

describe('RefreshCookie', () => {
  it('sets a host-only, HttpOnly, Secure, SameSite=Strict cookie scoped to the auth routes', () => {
    const response = { cookie: jest.fn() };
    cookieWith(true).set(response as unknown as Response, 'token', 43200);
    expect(response.cookie).toHaveBeenCalledWith('fusha_mgmt_rt', 'token', {
      httpOnly: true,
      secure: true,
      sameSite: 'strict',
      path: '/api/v1/management/auth',
      maxAge: 43_200_000,
    });
  });

  it('drops Secure only when local development configures it off', () => {
    const response = { clearCookie: jest.fn() };
    cookieWith(false).clear(response as unknown as Response);
    expect(response.clearCookie).toHaveBeenCalledWith('fusha_mgmt_rt', {
      httpOnly: true,
      secure: false,
      sameSite: 'strict',
      path: '/api/v1/management/auth',
    });
  });

  it('reads only its own cookie', () => {
    const read = (cookie?: string): string | undefined =>
      cookieWith(true).read({ headers: { cookie } } as unknown as Request);
    expect(read('a=1; fusha_mgmt_rt=abc; b=2')).toBe('abc');
    expect(read('xfusha_mgmt_rt=abc')).toBeUndefined();
    expect(read('fusha_mgmt_rt=')).toBeUndefined();
    expect(read(undefined)).toBeUndefined();
  });
});
