type Environment = Record<string, any>;

export function validateEnvironment(environment: Environment): Environment {
  const port = Number(environment.PORT ?? 3000);
  const databasePort = Number(environment.DB_PORT ?? 3306);
  const jwtSecret = environment.JWT_SECRET;

  if (!Number.isInteger(port) || port < 1 || port > 65_535) {
    throw new Error('PORT must be a valid TCP port number.');
  }

  if (!Number.isInteger(databasePort) || databasePort < 1 || databasePort > 65_535) {
    throw new Error('DB_PORT must be a valid TCP port number.');
  }

  if (
    typeof jwtSecret !== 'string' ||
    jwtSecret.trim() !== jwtSecret ||
    Buffer.byteLength(jwtSecret, 'utf8') < 32
  ) {
    throw new Error('JWT_SECRET must contain at least 32 bytes. Set it in your .env file.');
  }

  return {
    ...environment,
    NODE_ENV: environment.NODE_ENV ?? 'development',
    PORT: port,
    DB_HOST: environment.DB_HOST ?? '127.0.0.1',
    DB_PORT: databasePort,
    DB_USERNAME: environment.DB_USERNAME ?? 'root',
    DB_PASSWORD: environment.DB_PASSWORD ?? '',
    DB_DATABASE: environment.DB_DATABASE ?? 'hotel_reservation',
    DB_SYNCHRONIZE: environment.DB_SYNCHRONIZE ?? 'false',
    JWT_SECRET: jwtSecret,
  };
}
