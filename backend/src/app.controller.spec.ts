import { UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AppController } from './app.controller.js';
import { JwtAuthGuard } from './auth/guards/jwt-auth.guard.js';
import { RolesGuard } from './auth/guards/roles.guard.js';
import { ROLES_KEY } from './auth/decorators/roles.decorator.js';

describe('AppController access policy', () => {
  it('requires JWT and ADMIN role for GET /test/database', () => {
    const guards = Reflect.getMetadata('__guards__', AppController.prototype.testDatabase) as unknown[];
    expect(guards).toEqual([JwtAuthGuard, RolesGuard]);
    expect(Reflect.getMetadata(ROLES_KEY, AppController.prototype.testDatabase)).toEqual(['ADMIN']);
  });

  it('allows the admin role and rejects candidate or responsable roles', () => {
    const reflector = new Reflector();
    const guard = new RolesGuard(reflector);
    const handler = AppController.prototype.testDatabase;
    const context = (role: 'ADMIN' | 'CANDIDAT' | 'RESPONSABLE') => ({
      getHandler: () => handler,
      getClass: () => AppController,
      switchToHttp: () => ({ getRequest: () => ({ user: { id: 1, email: 'user@example.test', role } }) }),
    }) as never;

    expect(guard.canActivate(context('ADMIN'))).toBe(true);
    expect(() => guard.canActivate(context('CANDIDAT'))).toThrow();
    expect(() => guard.canActivate(context('RESPONSABLE'))).toThrow();
  });

  it('rejects requests without a bearer JWT before role authorization', async () => {
    const jwtGuard = new JwtAuthGuard({} as never, {} as never);
    const context = {
      switchToHttp: () => ({ getRequest: () => ({ headers: {} }) }),
    } as never;

    await expect(jwtGuard.canActivate(context)).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
