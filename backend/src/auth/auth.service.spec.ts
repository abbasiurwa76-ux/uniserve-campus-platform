import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { AuthService } from './auth.service';
import { User } from '../database/entities/user.entity';
import { RefreshToken } from '../database/entities/refresh-token.entity';
import { UserRole } from '../common/enums';
import * as bcrypt from 'bcrypt';

describe('AuthService', () => {
  let service: AuthService;
  let userRepository: any;
  let refreshTokenRepository: any;
  let jwtService: JwtService;

  const mockUserRepository = {
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    update: jest.fn(),
    createQueryBuilder: jest.fn(),
  };

  const mockRefreshTokenRepository = {
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    update: jest.fn(),
  };

  const mockJwtService = {
    sign: jest.fn(),
  };

  const mockConfigService = {
    get: jest.fn((key: string, defaultValue?: any) => {
      const config = {
        JWT_SECRET: 'test-secret',
        JWT_ACCESS_EXPIRATION: '15m',
      };
      return config[key] || defaultValue;
    }),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: getRepositoryToken(User),
          useValue: mockUserRepository,
        },
        {
          provide: getRepositoryToken(RefreshToken),
          useValue: mockRefreshTokenRepository,
        },
        {
          provide: JwtService,
          useValue: mockJwtService,
        },
        {
          provide: ConfigService,
          useValue: mockConfigService,
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    userRepository = module.get(getRepositoryToken(User));
    refreshTokenRepository = module.get(getRepositoryToken(RefreshToken));
    jwtService = module.get<JwtService>(JwtService);

    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('register', () => {
    it('should successfully register a new user', async () => {
      const registerDto = {
        name: 'Test User',
        email: 'test@uniserve.edu',
        password: 'Password123!',
        registrationId: '242751',
      };

      mockUserRepository.findOne.mockResolvedValue(null);
      mockUserRepository.create.mockReturnValue({
        id: '1',
        ...registerDto,
        role: UserRole.STUDENT,
      });
      mockUserRepository.save.mockResolvedValue({
        id: '1',
        ...registerDto,
        role: UserRole.STUDENT,
      });
      mockJwtService.sign.mockReturnValue('mock-jwt-token');
      mockRefreshTokenRepository.create.mockReturnValue({
        token: 'mock-refresh-token',
      });
      mockRefreshTokenRepository.save.mockResolvedValue({
        token: 'mock-refresh-token',
      });

      const result = await service.register(registerDto);

      expect(result).toHaveProperty('user');
      expect(result).toHaveProperty('accessToken');
      expect(result).toHaveProperty('refreshToken');
      expect(result.user.email).toBe(registerDto.email);
    });

    it('should throw ConflictException if email already exists', async () => {
      const registerDto = {
        name: 'Test User',
        email: 'existing@uniserve.edu',
        password: 'Password123!',
      };

      mockUserRepository.findOne.mockResolvedValue({
        id: '1',
        email: registerDto.email,
      });

      await expect(service.register(registerDto)).rejects.toThrow(
        ConflictException,
      );
    });

    it('should force STUDENT role on public register even if ADMIN requested', async () => {
      const registerDto = {
        name: 'Hacker',
        email: 'hacker@uniserve.edu',
        password: 'Password123!',
        role: UserRole.ADMIN,
      };

      mockUserRepository.findOne.mockResolvedValue(null);
      mockUserRepository.create.mockImplementation((data) => ({
        id: '2',
        ...data,
      }));
      mockUserRepository.save.mockImplementation((user) =>
        Promise.resolve(user),
      );
      mockJwtService.sign.mockReturnValue('mock-jwt-token');
      mockRefreshTokenRepository.create.mockReturnValue({
        token: 'mock-refresh-token',
      });
      mockRefreshTokenRepository.save.mockResolvedValue({
        token: 'mock-refresh-token',
      });

      await service.register(registerDto);

      expect(mockUserRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ role: UserRole.STUDENT }),
      );
    });
  });

  describe('login', () => {
    it('should successfully login with valid credentials', async () => {
      const loginDto = {
        email: 'test@uniserve.edu',
        password: 'Password123!',
      };

      const hashedPassword = await bcrypt.hash(loginDto.password, 10);

      const mockQueryBuilder = {
        addSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue({
          id: '1',
          email: loginDto.email,
          password: hashedPassword,
          isActive: true,
          role: UserRole.STUDENT,
        }),
      };

      mockUserRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder);
      mockJwtService.sign.mockReturnValue('mock-jwt-token');
      mockRefreshTokenRepository.create.mockReturnValue({
        token: 'mock-refresh-token',
      });
      mockRefreshTokenRepository.save.mockResolvedValue({
        token: 'mock-refresh-token',
      });

      const result = await service.login(loginDto);

      expect(result).toHaveProperty('user');
      expect(result).toHaveProperty('accessToken');
      expect(result.user.email).toBe(loginDto.email);
    });

    it('should throw UnauthorizedException with invalid password', async () => {
      const loginDto = {
        email: 'test@uniserve.edu',
        password: 'WrongPassword',
      };

      const hashedPassword = await bcrypt.hash('CorrectPassword', 10);

      const mockQueryBuilder = {
        addSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue({
          id: '1',
          email: loginDto.email,
          password: hashedPassword,
          isActive: true,
        }),
      };

      mockUserRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder);

      await expect(service.login(loginDto)).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('should throw UnauthorizedException with non-existent email', async () => {
      const loginDto = {
        email: 'nonexistent@uniserve.edu',
        password: 'Password123!',
      };

      const mockQueryBuilder = {
        addSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue(null),
      };

      mockUserRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder);

      await expect(service.login(loginDto)).rejects.toThrow(
        UnauthorizedException,
      );
    });
  });

  describe('refreshTokens', () => {
    it('should generate new tokens with valid refresh token', async () => {
      const refreshTokenString = 'valid-refresh-token';

      mockRefreshTokenRepository.findOne.mockResolvedValue({
        token: refreshTokenString,
        userId: '1',
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        isRevoked: false,
        user: {
          id: '1',
          email: 'test@uniserve.edu',
          role: UserRole.STUDENT,
        },
      });
      mockJwtService.sign.mockReturnValue('new-access-token');
      mockRefreshTokenRepository.create.mockReturnValue({
        token: 'new-refresh-token',
      });
      mockRefreshTokenRepository.save.mockResolvedValue({});

      const result = await service.refreshTokens(refreshTokenString);

      expect(result).toHaveProperty('accessToken');
      expect(result).toHaveProperty('refreshToken');
    });

    it('should throw UnauthorizedException with expired token', async () => {
      const refreshTokenString = 'expired-refresh-token';

      mockRefreshTokenRepository.findOne.mockResolvedValue({
        token: refreshTokenString,
        expiresAt: new Date(Date.now() - 1000), // Expired
        isRevoked: false,
      });

      await expect(service.refreshTokens(refreshTokenString)).rejects.toThrow(
        UnauthorizedException,
      );
    });
  });
});
