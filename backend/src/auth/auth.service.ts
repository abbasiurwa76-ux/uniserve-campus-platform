import {
  Injectable,
  Logger,
  UnauthorizedException,
  ConflictException,
  BadRequestException,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JwtService, JwtSignOptions } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { createHash, randomBytes } from 'crypto';
import { OAuth2Client, TokenPayload } from 'google-auth-library';
import { User } from '../database/entities/user.entity';
import { RefreshToken } from '../database/entities/refresh-token.entity';
import { RegisterDto, LoginDto } from './dto';
import { UserRole } from '../common/enums';
import { MailService } from '../mail/mail.service';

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

const escapeHtml = (value: string) =>
  value.replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!,
  );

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
    private readonly mailService: MailService,
  ) {}

  private readonly googleClient = new OAuth2Client();

  /**
   * "Continue with Google". The browser gets an ID token from Google and sends
   * it here; we verify its signature, audience and expiry with Google's
   * library, then sign in the matching account, link it by verified e-mail,
   * or create a new STUDENT account.
   */
  async googleLogin(credential: string) {
    const clientId = this.configService.get<string>('GOOGLE_CLIENT_ID')?.trim();
    if (!clientId) {
      throw new ServiceUnavailableException('Google sign-in is not configured on this server');
    }

    let payload: TokenPayload | undefined;
    try {
      const ticket = await this.googleClient.verifyIdToken({
        idToken: credential,
        audience: clientId,
      });
      payload = ticket.getPayload();
    } catch {
      throw new UnauthorizedException('Google sign-in failed. Please try again.');
    }
    if (!payload?.sub || !payload.email || payload.email_verified !== true) {
      throw new UnauthorizedException('Your Google account e-mail is not verified');
    }

    const email = payload.email.toLowerCase();
    const findBy = (where: string, params: Record<string, string>) =>
      this.userRepository
        .createQueryBuilder('user')
        .addSelect('user.googleId')
        .leftJoinAndSelect('user.department', 'department')
        .where(where, params)
        .getOne();
    // The Google account id wins; otherwise link by the (Google-verified) e-mail.
    let user =
      (await findBy('user.googleId = :sub', { sub: payload.sub })) ??
      (await findBy('LOWER(user.email) = :email', { email }));

    if (user && user.googleId && user.googleId !== payload.sub) {
      // The e-mail belongs to an account already linked to a different Google account.
      throw new ConflictException('This e-mail is linked to a different Google account');
    }

    if (!user) {
      const name = (payload.name || email.split('@')[0]).slice(0, 100);
      user = this.userRepository.create({
        name,
        email,
        googleId: payload.sub,
        avatarUrl: payload.picture ?? null,
        // No password yet: a random one nobody knows. "Forgot password" can set a real one.
        password: await bcrypt.hash(randomBytes(32).toString('hex'), BCRYPT_ROUNDS),
        role: UserRole.STUDENT,
      } as Partial<User>);
      await this.userRepository.save(user);
      user = await this.userRepository.findOneOrFail({
        where: { id: user.id },
        relations: { department: true },
      });
    } else if (!user.googleId) {
      await this.userRepository.update(
        { id: user.id },
        {
          googleId: payload.sub,
          ...(user.avatarUrl ? {} : { avatarUrl: payload.picture ?? undefined }),
        },
      );
    }

    if (!user.isActive) {
      throw new UnauthorizedException('Account is deactivated. Contact the administrator.');
    }

    const tokens = await this.generateTokens(user);
    return { user: this.sanitizeUser(user), ...tokens };
  }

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
   * The token is never returned in the HTTP response; it is e-mailed to the user
   * (or written to the server log when no SMTP server is configured).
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
    const link = `${frontendUrl}/reset-password?token=${encodeURIComponent(token)}`;
    const greeting = user.name?.trim() || 'there';

    // Not awaited: the response takes the same time whether or not the account
    // exists, so it cannot be used to find out which e-mails are registered.
    this.mailService
      .send({
        to: user.email,
        subject: 'Reset your UniServe password',
        text:
          `Hi ${greeting},\n\nWe received a request to reset your UniServe password. ` +
          `Open this link within 15 minutes to choose a new one:\n\n${link}\n\n` +
          `If you did not ask for this, you can ignore this e-mail; your password stays the same.`,
        html:
          `<p>Hi ${escapeHtml(greeting)},</p>` +
          `<p>We received a request to reset your UniServe password. The link below works for 15 minutes.</p>` +
          `<p><a href="${link}" style="display:inline-block;padding:10px 18px;background:#2b5fd0;color:#fff;` +
          `border-radius:8px;text-decoration:none">Choose a new password</a></p>` +
          `<p style="color:#666;font-size:13px">If you did not ask for this, you can ignore this e-mail; ` +
          `your password stays the same.</p>`,
      })
      .catch((err: Error) =>
        this.logger.error(`Password reset e-mail to ${user.email} failed: ${err.message}`),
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
    // Never send the password hash or the linked Google account id to a client.
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { password, googleId, ...sanitized } = user as User & { password?: string };
    return sanitized;
  }
}
