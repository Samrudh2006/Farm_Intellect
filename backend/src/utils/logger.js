import winston from 'winston';

const logger = winston.createLogger({
  level: process.env.NODE_ENV === 'production' ? 'warn' : 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  defaultMeta: { service: 'farm-intellect-backend' },
  // Console only. The API is a serverless function on a read-only filesystem,
  // so a file transport is not available to it: winston tried to create
  // logs/ at import time and took the whole boot down with ENOENT. stdout and
  // stderr are what the platform captures, in every environment.
  transports: [
    new winston.transports.Console({
      format: process.env.NODE_ENV === 'production'
        ? winston.format.json()
        : winston.format.simple(),
    }),
  ],
});

export { logger };