import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import {
  BadRequestException,
  ConflictException,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { createHash } from 'crypto';
import { AuthService } from './auth.service';
import { User } from '../database/entities/user.entity';
import { RefreshToken } from '../database/entities/refresh-token.entity';
import { UserRole } from '../common/enums';
import { MailService } from '../mail/mail.service';

/** The Google client is replaced so tests never call Google. */
interface GoogleInternals {
  googleClient: { verifyIdToken: jest.Mock };
}

const SECRET = 'unit-test-secret-key-at-least-24-chars';
const sha256 = (v: string) => createHash('sha256').update(v).digest('hex');

describe('AuthService', () => {
  let service: AuthService;
  let jwt: JwtService;
  let storedUser: (User & { password: string }) | null;

  const qb = {
    addSelect: jest.fn().mockReturnThis(),
    leftJoinAndSelect: jest.fn().mockReturnThis(),
    where: jest.fn().mockReturnThis(),
    getOne: jest.fn(async () => storedUser),
  };

  const saveUser = jest.fn(async (u: Partial<User>) => u);
  const userRepository = {
    findOne: jest.fn(),
    create: jest.fn((u) => ({ id: 'user-1', isActive: true, ...u })),
    save: saveUser,
    update: jest.fn(),
    createQueryBuilder: jest.fn(() => qb),
    findOneOrFail: jest.fn(async () => saveUser.mock.calls[saveUser.mock.calls.length - 1]?.[0]),
  };

  const mailService = { send: jest.fn(async () => undefined) };

  const refreshTokenRepository = {
    findOne: jest.fn(),
    create: jest.fn((t) => t),
    save: jest.fn(async (t) => t),
    update: jest.fn(),
  };

  const config: Record<string, string> = {
    JWT_SECRET: SECRET,
    JWT_EXPIRATION: '1h',
    'app.corsOrigin': 'http://localhost:5173',
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    storedUser = null;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: getRepositoryToken(User), useValue: userRepository },
        { provide: getRepositoryToken(RefreshToken), useValue: refreshTokenRepository },
        { provide: JwtService, useValue: new JwtService({ secret: SECRET }) },
        { provide: MailService, useValue: mailService },
        {
          provide: ConfigService,
          useValue: { get: (key: string, def?: string) => config[key] ?? def },
        },
      ],
    }).compile();

    service = module.get(AuthService);
    jwt = module.get(JwtService);
  });

  describe('register', () => {
    it('always creates a STUDENT, hashes the password and returns tokens', async () => {
      userRepository.findOne.mockResolvedValue(null);

      const result = await service.register({
        name: 'Test Student',
        email: 'student@uniserve.edu',
        password: 'Password123',
        registrationId: 'AU-2026-001',
      });

      const created = userRepository.create.mock.calls[0][0];
      expect(created.role).toBe(UserRole.STUDENT);
      expect(created.password).not.toBe('Password123');
      expect(await bcrypt.compare('Password123', created.password)).toBe(true);
      expect(result.accessToken).toBeDefined();
      expect(result.refreshToken).toHaveLength(128);
      expect(result.user).not.toHaveProperty('password');
    });

    it('stores only the SHA-256 hash of the refresh token', async () => {
      userRepository.findOne.mockResolvedValue(null);
      const result = await service.register({
        name: 'Test Student',
        email: 's2@uniserve.edu',
        password: 'Password123',
      });
      const saved = refreshTokenRepository.save.mock.calls[0][0];
      expect(saved.token).toBe(sha256(result.refreshToken));
    });

    it('rejects a duplicate email with 409', async () => {
      userRepository.findOne.mockResolvedValue({ email: 'dup@uniserve.edu' });
      await expect(
        service.register({ name: 'Dup User', email: 'dup@uniserve.edu', password: 'Password123' }),
      ).rejects.toBeInstanceOf(ConflictException);
    });
  });

  describe('login', () => {
    it('returns tokens for valid credentials', async () => {
      storedUser = {
        id: 'u1',
        email: 'a@uniserve.edu',
        role: UserRole.STUDENT,
        isActive: true,
        password: await bcrypt.hash('Password123', 4),
      } as never;

      const result = await service.login({ email: 'A@uniserve.edu', password: 'Password123' });
      expect(result.user).not.toHaveProperty('password');
      expect(jwt.verify(result.accessToken).sub).toBe('u1');
    });

    it('gives the same error for unknown email and wrong password', async () => {
      await expect(
        service.login({ email: 'nobody@x.edu', password: 'Password123' }),
      ).rejects.toThrow('Invalid email or password');

      storedUser = {
        id: 'u1',
        isActive: true,
        password: await bcrypt.hash('Right1234', 4),
      } as never;
      await expect(service.login({ email: 'a@x.edu', password: 'Wrong1234' })).rejects.toThrow(
        'Invalid email or password',
      );
    });

    it('blocks deactivated accounts', async () => {
      storedUser = {
        id: 'u1',
        isActive: false,
        password: await bcrypt.hash('Password123', 4),
      } as never;
      await expect(
        service.login({ email: 'a@x.edu', password: 'Password123' }),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });
  });

  describe('refreshTokens', () => {
    it('rotates the token (old one revoked)', async () => {
      const record = {
        token: sha256('old'),
        isRevoked: false,
        expiresAt: new Date(Date.now() + 60_000),
        user: { id: 'u1', role: UserRole.STUDENT, isActive: true },
      };
      refreshTokenRepository.findOne.mockResolvedValue(record);

      const result = await service.refreshTokens('old');
      expect(refreshTokenRepository.findOne).toHaveBeenCalledWith(
        expect.objectContaining({ where: { token: sha256('old'), isRevoked: false } }),
      );
      expect(record.isRevoked).toBe(true);
      expect(result.refreshToken).not.toBe('old');
    });

    it('rejects expired tokens', async () => {
      refreshTokenRepository.findOne.mockResolvedValue({
        expiresAt: new Date(Date.now() - 1000),
        user: { isActive: true },
      });
      await expect(service.refreshTokens('x')).rejects.toBeInstanceOf(UnauthorizedException);
    });
  });

  describe('password reset', () => {
    it('never returns the reset token in the response', async () => {
      storedUser = { id: 'u1', email: 'a@x.edu', isActive: true, password: 'hash-v1' } as never;
      const response = await service.requestPasswordReset('a@x.edu');
      expect(JSON.stringify(response)).not.toMatch(/token|eyJ/i);
    });

    it('gives the same response for unknown emails', async () => {
      const unknown = await service.requestPasswordReset('nobody@x.edu');
      storedUser = { id: 'u1', email: 'a@x.edu', isActive: true, password: 'hash' } as never;
      const known = await service.requestPasswordReset('a@x.edu');
      expect(unknown).toEqual(known);
    });

    it('accepts a valid token once, then it is invalid after the password changes', async () => {
      storedUser = { id: 'u1', email: 'a@x.edu', isActive: true, password: 'hash-v1' } as never;
      const token = jwt.sign(
        { sub: 'u1', purpose: 'password-reset' },
        { secret: `${SECRET}.hash-v1`, expiresIn: '15m' },
      );

      await expect(service.resetPassword(token, 'NewPassword1')).resolves.toHaveProperty('message');
      expect(refreshTokenRepository.update).toHaveBeenCalled(); // sessions revoked

      storedUser = { id: 'u1', email: 'a@x.edu', isActive: true, password: 'hash-v2' } as never;
      await expect(service.resetPassword(token, 'Another123')).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('rejects a normal access token used as a reset token', async () => {
      storedUser = { id: 'u1', isActive: true, password: 'hash-v1' } as never;
      const access = jwt.sign({ sub: 'u1' }, { secret: `${SECRET}.hash-v1` });
      await expect(service.resetPassword(access, 'NewPassword1')).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });
  });

  describe('password reset e-mail', () => {
    it('e-mails a reset link to an existing account', async () => {
      storedUser = {
        id: 'user-1',
        name: 'Ali',
        email: 'ali@uniserve.edu',
        isActive: true,
        password: 'hash',
      } as User & { password: string };

      await service.requestPasswordReset('ali@uniserve.edu');

      expect(mailService.send).toHaveBeenCalledTimes(1);
      const mail = (mailService.send.mock.calls[0] as unknown[])[0] as { to: string; text: string };
      expect(mail.to).toBe('ali@uniserve.edu');
      expect(mail.text).toContain('http://localhost:5173/reset-password?token=');
    });

    it('sends nothing for unknown e-mails', async () => {
      await service.requestPasswordReset('nobody@uniserve.edu');
      expect(mailService.send).not.toHaveBeenCalled();
    });
  });

  describe('googleLogin', () => {
    const verify = jest.fn();
    const googlePayload = (extra: Record<string, unknown> = {}) => ({
      getPayload: () => ({
        sub: 'google-123',
        email: 'New.Student@gmail.com',
        email_verified: true,
        name: 'New Student',
        picture: 'https://example.com/a.png',
        ...extra,
      }),
    });

    beforeEach(() => {
      config.GOOGLE_CLIENT_ID = 'client-id.apps.googleusercontent.com';
      (service as unknown as GoogleInternals).googleClient = { verifyIdToken: verify };
      verify.mockReset();
    });

    afterAll(() => {
      delete config.GOOGLE_CLIENT_ID;
    });

    it('is refused when GOOGLE_CLIENT_ID is not set', async () => {
      delete config.GOOGLE_CLIENT_ID;
      await expect(service.googleLogin('a.b.c')).rejects.toBeInstanceOf(
        ServiceUnavailableException,
      );
    });

    it('checks the token against our client id and rejects bad tokens', async () => {
      verify.mockRejectedValue(new Error('Wrong recipient'));
      await expect(service.googleLogin('a.b.c')).rejects.toBeInstanceOf(UnauthorizedException);
      expect(verify).toHaveBeenCalledWith({
        idToken: 'a.b.c',
        audience: 'client-id.apps.googleusercontent.com',
      });
    });

    it('rejects Google accounts with an unverified e-mail', async () => {
      verify.mockResolvedValue(googlePayload({ email_verified: false }));
      await expect(service.googleLogin('a.b.c')).rejects.toBeInstanceOf(UnauthorizedException);
    });

    it('creates a STUDENT for a new Google user and returns tokens', async () => {
      verify.mockResolvedValue(googlePayload());

      const result = await service.googleLogin('a.b.c');

      const created = userRepository.create.mock.calls[0][0];
      expect(created).toMatchObject({
        email: 'new.student@gmail.com',
        googleId: 'google-123',
        role: UserRole.STUDENT,
      });
      expect(created.password).toMatch(/^\$2[aby]\$/);
      expect(result.accessToken).toBeDefined();
      expect(result.user).not.toHaveProperty('googleId');
      expect(result.user).not.toHaveProperty('password');
    });

    it('links an existing account with the same e-mail', async () => {
      verify.mockResolvedValue(googlePayload());
      storedUser = {
        id: 'user-9',
        email: 'new.student@gmail.com',
        isActive: true,
        role: UserRole.STUDENT,
        password: 'hash',
      } as User & { password: string };

      await service.googleLogin('a.b.c');

      expect(userRepository.create).not.toHaveBeenCalled();
      expect(userRepository.update).toHaveBeenCalledWith(
        { id: 'user-9' },
        expect.objectContaining({ googleId: 'google-123' }),
      );
    });

    it('refuses an e-mail already linked to another Google account', async () => {
      verify.mockResolvedValue(googlePayload());
      storedUser = {
        id: 'user-9',
        email: 'new.student@gmail.com',
        googleId: 'someone-else',
        isActive: true,
        password: 'hash',
      } as User & { password: string };

      await expect(service.googleLogin('a.b.c')).rejects.toBeInstanceOf(ConflictException);
    });

    it('blocks deactivated accounts', async () => {
      verify.mockResolvedValue(googlePayload());
      storedUser = {
        id: 'user-9',
        email: 'new.student@gmail.com',
        isActive: false,
        password: 'hash',
      } as User & { password: string };

      await expect(service.googleLogin('a.b.c')).rejects.toBeInstanceOf(UnauthorizedException);
    });
  });
});
