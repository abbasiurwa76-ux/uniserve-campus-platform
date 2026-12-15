import { registerAs } from '@nestjs/config';

// No fallback secrets: validation.schema.ts refuses to boot without JWT_SECRET.
export default registerAs('jwt', () => ({
  secret: process.env.JWT_SECRET,
  expiresIn: process.env.JWT_EXPIRATION || '1h',
}));
