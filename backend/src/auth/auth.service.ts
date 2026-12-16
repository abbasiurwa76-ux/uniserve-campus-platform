import {
  Injectable,
  Logger,
  UnauthorizedException,
  ConflictException,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JwtService, JwtSignOptions } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { createHash, randomBytes } from 'crypto';
import { User } from '../database/entities/user.entity';
import { RefreshToken } from '../database/entities/refresh-token.entity';
import { RegisterDto, LoginDto } from './dto';
import { UserRole } from '../common/enums';

export const BCRYPT_ROUNDS = 10;
const REFRESH_TOKEN_TTL_DAYS = 7;
const RESET_TOKEN_TTL = '15m';

/**
 * A fixed bcrypt hash used when the e-mail does not exist, so a failed login
 * costs the same time whether or not the account exists (prevents user
 * enumeration through response timing).
 */
const DUMMY_HASH = bcrypt.hashSync(randomBytes(16).toString('hex'), BCRYPT_ROUNDS);

/** Refresh tokens are stored hashed: a leaked DB row cannot be replayed. */
const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(RefreshToken)
    private readonly refreshTokenRepository: Repository<RefreshToken>,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async register(registerDto: RegisterDto) {
    const { email, password, name, registrationId } = registerDto;

    const existingUser = await this.userRepository.findOne({
      where: [{ email }, ...(registrationId ? [{ registrationId }] : [])],
    });

    if (existingUser) {
      if (existingUser.email === email) {
        throw new ConflictException('Email already registered');
      }
      throw new ConflictException('Registration ID already in use');
    }

    // Public sign-up always creates a STUDENT. Staff roles are assigned by an admin.
    const user = this.userRepository.create({
      name,
      email,
      registrationId,
      password: await bcrypt.hash(password, BCRYPT_ROUNDS),
      role: UserRole.STUDENT,
    });

    await this.userRepository.save(user);

    const tokens = await this.generateTokens(user);
    return { user: this.sanitizeUser(user), ...tokens };
  }

  async login(loginDto: LoginDto) {
    const { email, password } = loginDto;

    const user = await this.userRepository
      .createQueryBuilder('user')
      .addSelect('user.password')
      .leftJoinAndSelect('user.department', 'department')
      .where('LOWER(user.email) = :email', { email: email.toLowerCase() })
      .getOne();

    // Always run bcrypt, even for unknown e-mails (constant-time failure path).
    const isPasswordValid = await bcrypt.compare(password, user?.password ?? DUMMY_HASH);

    if (!user || !isPasswordValid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    // Only reveal "deactivated" to someone who proved they know the password.
    if (!user.isActive) {
      throw new UnauthorizedException('Account is deactivated. Contact the administrator.');
    }

    const tokens = await this.generateTokens(user);
    return { user: this.sanitizeUser(user), ...tokens };
  }

  async refreshTokens(refreshTokenString: string) {
    const refreshToken = await this.refreshTokenRepository.findOne({
      where: { token: hashToken(refreshTokenString), isRevoked: false },
      relations: { user: true },
    });

    if (!refreshToken || refreshToken.expiresAt < new Date()) {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    if (!refreshToken.user?.isActive) {
      throw new UnauthorizedException('Account is deactivated');
    }

    // Rotation: each refresh token can be used exactly once.
    refreshToken.isRevoked = true;
    await this.refreshTokenRepository.save(refreshToken);

    return this.generateTokens(refreshToken.user);
  }

  async logout(userId: string, refreshTokenString: string) {
    await this.refreshTokenRepository.update(
      { userId, token: hashToken(refreshTokenString) },
      { isRevoked: true },
    );
    return { message: 'Logged out successfully' };
  }

  /** Revoke every session of a user (password change, deactivation). */
  async revokeAllSessions(userId: string) {
    await this.refreshTokenRepository.update({ userId, isRevoked: false }, { isRevoked: true });
  }

  /**
   * Password reset (stateless). The reset token is a short-lived JWT signed with
   * the server secret *plus the user's current password hash*, so it becomes
   * invalid as soon as the password changes (single use) and needs no extra table.
   *
   * The token is never returned in the HTTP response. With no SMTP server in this
   * project, the reset link is written to the server log (simulated e-mail).
   */
  async requestPasswordReset(email: string) {
    const genericResponse = {
      message: 'If an account exists for this email, a password reset link has been sent.',
    };

    const user = await this.userRepository
      .createQueryBuilder('user')
      .addSelect('user.password')
      .where('LOWER(user.email) = :email', { email: email.toLowerCase() })
      .getOne();

    if (!user || !user.isActive) {
      return genericResponse;
    }

    const token = this.jwtService.sign(
      { sub: user.id, purpose: 'password-reset' },
      { secret: this.resetSecretFor(user), expiresIn: RESET_TOKEN_TTL },
    );

    const frontendUrl = (this.configService.get<string>('app.corsOrigin') || '')
      .split(',')[0]
      .trim();
    this.logger.log(
      `[simulated email] Password reset link for ${user.email}: ${frontendUrl}/reset-password?token=${token}`,
    );

    return genericResponse;
  }

  async resetPassword(token: string, newPassword: string) {
    const invalid = new BadRequestException('Invalid or expired reset link');

    const decoded = this.jwtService.decode(token) as { sub?: string } | null;
    if (!decoded?.sub || typeof decoded.sub !== 'string') throw invalid;

    const user = await this.userRepository
      .createQueryBuilder('user')
      .addSelect('user.password')
      .where('user.id = :id', { id: decoded.sub })
      .getOne();
    if (!user || !user.isActive) throw invalid;

    try {
      const payload = this.jwtService.verify(token, { secret: this.resetSecretFor(user) });
      if (payload.purpose !== 'password-reset') throw invalid;
    } catch {
      throw invalid;
    }

    await this.userRepository.update(
      { id: user.id },
      { password: await bcrypt.hash(newPassword, BCRYPT_ROUNDS) },
    );
    await this.revokeAllSessions(user.id);

    return { message: 'Password has been reset. Please sign in with your new password.' };
  }

  async findUserById(id: string) {
    const user = await this.userRepository.findOne({
      where: { id },
      relations: { department: true },
    });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return this.sanitizeUser(user);
  }

  private resetSecretFor(user: User) {
    return `${this.configService.get<string>('JWT_SECRET')}.${user.password}`;
  }

  private async generateTokens(user: User) {
    const payload = { sub: user.id, email: user.email, role: user.role };

    const expiresIn = this.configService.get<string>('JWT_EXPIRATION', '1h');
    const accessToken = this.jwtService.sign(payload, {
      expiresIn: expiresIn as JwtSignOptions['expiresIn'],
    });

    const refreshTokenString = randomBytes(64).toString('hex');
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + REFRESH_TOKEN_TTL_DAYS);

    await this.refreshTokenRepository.save(
      this.refreshTokenRepository.create({
        token: hashToken(refreshTokenString),
        userId: user.id,
        expiresAt,
      }),
    );

    return { accessToken, refreshToken: refreshTokenString, expiresIn };
  }

  sanitizeUser(user: User) {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { password, ...sanitized } = user as User & { password?: string };
    return sanitized;
  }
}
