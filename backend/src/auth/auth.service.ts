import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { randomBytes } from 'crypto';
import { User } from '../database/entities/user.entity';
import { RefreshToken } from '../database/entities/refresh-token.entity';
import { RegisterDto, LoginDto } from './dto';
import { UserRole } from '../common/enums';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(RefreshToken)
    private readonly refreshTokenRepository: Repository<RefreshToken>,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async register(registerDto: RegisterDto, requesterRole?: UserRole) {
    const { email, password, name, registrationId, role } = registerDto;

    // Check if user exists
    const existingUser = await this.userRepository.findOne({
      where: [{ email }, ...(registrationId ? [{ registrationId }] : [])],
    });

    if (existingUser) {
      if (existingUser.email === email) {
        throw new ConflictException('Email already registered');
      }
      if (existingUser.registrationId === registrationId) {
        throw new ConflictException('Registration ID already in use');
      }
    }

    // Public register must always create STUDENT accounts.
    // Only an authenticated ADMIN may assign a different role.
    const assignedRole =
      requesterRole === UserRole.ADMIN && role
        ? role
        : UserRole.STUDENT;

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    const user = this.userRepository.create({
      name,
      email,
      registrationId,
      password: hashedPassword,
      role: assignedRole,
    });

    await this.userRepository.save(user);

    // Generate tokens
    const tokens = await this.generateTokens(user);

    return {
      user: this.sanitizeUser(user),
      ...tokens,
    };
  }

  async login(loginDto: LoginDto) {
    const { email, password } = loginDto;

    // Find user with password
    const user = await this.userRepository
      .createQueryBuilder('user')
      .addSelect('user.password')
      .where('user.email = :email', { email })
      .getOne();

    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    if (!user.isActive) {
      throw new UnauthorizedException('Account is deactivated');
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // Generate tokens
    const tokens = await this.generateTokens(user);

    return {
      user: this.sanitizeUser(user),
      ...tokens,
    };
  }

  async refreshTokens(refreshTokenString: string) {
    // Find refresh token
    const refreshToken = await this.refreshTokenRepository.findOne({
      where: { token: refreshTokenString, isRevoked: false },
      relations: { user: true },
    });

    if (!refreshToken) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    // Check expiration
    if (refreshToken.expiresAt < new Date()) {
      throw new UnauthorizedException('Refresh token expired');
    }

    // Revoke old token
    refreshToken.isRevoked = true;
    await this.refreshTokenRepository.save(refreshToken);

    // Generate new tokens
    const tokens = await this.generateTokens(refreshToken.user);

    return tokens;
  }

  async logout(userId: string, refreshTokenString: string) {
    // Revoke refresh token
    await this.refreshTokenRepository.update(
      { userId, token: refreshTokenString },
      { isRevoked: true },
    );

    return { message: 'Logged out successfully' };
  }

  async requestPasswordReset(email: string) {
    const user = await this.userRepository.findOne({ where: { email } });

    if (!user) {
      // Don't reveal if user exists
      return {
        message: 'If the email exists, a password reset link has been sent',
      };
    }

    // Generate reset token (in production, store this in DB with expiration)
    const resetToken = randomBytes(32).toString('hex');
    const resetTokenHash = await bcrypt.hash(resetToken, 10);

    // Store token (would use a password_reset_tokens table in production)
    // For now, we'll store it temporarily in a user field
    // TODO: Create password_reset_tokens table with expiration

    // In production: Send email with reset link
    // await this.emailService.sendPasswordResetEmail(user.email, resetToken);

    console.log(
      `Password reset token for ${email}: ${resetToken}`,
      'Store this securely!',
    );

    return {
      message: 'If the email exists, a password reset link has been sent',
      // Remove in production:
      resetToken, // Only for development
    };
  }

  async resetPassword(token: string, newPassword: string) {
    // In production: Find token in password_reset_tokens table
    // Verify expiration (e.g., 1 hour validity)
    // For now, simplified version

    // TODO: Implement proper token validation from DB
    throw new BadRequestException(
      'Password reset not fully implemented. Use admin to reset password.',
    );

    // Production implementation:
    /*
    const resetToken = await this.passwordResetTokenRepository.findOne({
      where: { token, isUsed: false },
    });

    if (!resetToken || resetToken.expiresAt < new Date()) {
      throw new BadRequestException('Invalid or expired reset token');
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await this.userRepository.update(
      { id: resetToken.userId },
      { password: hashedPassword }
    );

    resetToken.isUsed = true;
    await this.passwordResetTokenRepository.save(resetToken);

    return { message: 'Password reset successfully' };
    */
  }

  async validateUser(email: string, password: string): Promise<any> {
    const user = await this.userRepository
      .createQueryBuilder('user')
      .addSelect('user.password')
      .where('user.email = :email', { email })
      .getOne();

    if (user && (await bcrypt.compare(password, user.password))) {
      return this.sanitizeUser(user);
    }
    return null;
  }

  async findUserById(id: string) {
    const user = await this.userRepository.findOne({ where: { id } });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return this.sanitizeUser(user);
  }

  private async generateTokens(user: User) {
    const payload = {
      sub: user.id,
      email: user.email,
      role: user.role,
    };

    const accessToken = this.jwtService.sign(payload, {
      expiresIn: this.configService.get('JWT_ACCESS_EXPIRATION', '15m'),
    });

    const refreshTokenString = randomBytes(64).toString('hex');
    const refreshTokenExpiration = new Date();
    refreshTokenExpiration.setDate(refreshTokenExpiration.getDate() + 7); // 7 days

    // Save refresh token
    const refreshToken = this.refreshTokenRepository.create({
      token: refreshTokenString,
      userId: user.id,
      expiresAt: refreshTokenExpiration,
    });

    await this.refreshTokenRepository.save(refreshToken);

    return {
      accessToken,
      refreshToken: refreshTokenString,
      expiresIn: 900, // 15 minutes in seconds
    };
  }

  private sanitizeUser(user: User) {
    const { password, ...sanitized } = user as any;
    return sanitized;
  }
}
