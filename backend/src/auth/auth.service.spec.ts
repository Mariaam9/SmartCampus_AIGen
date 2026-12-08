import { NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { AuthService } from './auth.service.js';

describe('AuthService.getProfile', () => {
  const prisma = {
    responsable: { findUnique: jest.fn() },
  };
  let service: AuthService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new AuthService(prisma as never, {} as never);
  });

  it('returns the establishment linked to the authenticated user', async () => {
    const user = { id: 42, email: 'responsable@example.test', role: 'RESPONSABLE' as const };
    const responsable = {
      id: 8,
      fonction: 'Directeur',
      service: null,
      etablissement: {
        id: 3,
        code: 'IIT',
        nom: 'Institut de test',
        description: null,
        logoUrl: null,
        formations: [],
      },
    };
    prisma.responsable.findUnique.mockResolvedValue(responsable);

    const result = await service.getProfile(user);

    expect(prisma.responsable.findUnique).toHaveBeenCalledWith({
      where: { userId: 42 },
      select: expect.objectContaining({ etablissement: expect.any(Object) }),
    });
    expect(result).toEqual({ message: 'You are authenticated.', user, responsable });
  });

  it('does not accept a client-selected establishment and returns 404 without a linked profile', async () => {
    prisma.responsable.findUnique.mockResolvedValue(null);

    await expect(service.getProfile({ id: 42, email: 'r@example.test', role: 'RESPONSABLE' }))
      .rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.responsable.findUnique).toHaveBeenCalledWith(expect.objectContaining({ where: { userId: 42 } }));
  });

  it('returns an explicit 404 if the linked establishment cannot be loaded', async () => {
    prisma.responsable.findUnique.mockResolvedValue({ id: 8, fonction: null, service: null, etablissement: null });

    await expect(service.getProfile({ id: 42, email: 'r@example.test', role: 'RESPONSABLE' }))
      .rejects.toBeInstanceOf(NotFoundException);
  });
});
