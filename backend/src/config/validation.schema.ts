import * as Joi from 'joi';

export const validationSchema = Joi.object({
  NODE_ENV: Joi.string().valid('development', 'production', 'test').default('development'),
  PORT: Joi.number().default(3000),
  API_PREFIX: Joi.string().default('api'),

  DATABASE_HOST: Joi.string().required(),
  DATABASE_PORT: Joi.number().default(5432),
  DATABASE_USERNAME: Joi.string().required(),
  DATABASE_PASSWORD: Joi.string().required(),
  DATABASE_NAME: Joi.string().required(),

  JWT_SECRET: Joi.string().min(24).required().messages({
    'string.min': 'JWT_SECRET must be at least 24 characters long',
  }),
  JWT_EXPIRATION: Joi.string().default('1h'),
  // Refresh tokens are random opaque values stored hashed in the DB, so this is optional.
  JWT_REFRESH_SECRET: Joi.string().optional(),
  JWT_REFRESH_EXPIRATION: Joi.string().default('7d'),

  CORS_ORIGIN: Joi.string().default('http://localhost:5173'),

  // Rate limit window in SECONDS and max requests per window per client IP.
  THROTTLE_TTL: Joi.number().min(1).default(60),
  THROTTLE_LIMIT: Joi.number().min(1).default(120),
});
