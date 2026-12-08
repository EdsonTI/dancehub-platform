import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const scrypt = promisify(scryptCallback);
const keyLength = 64;

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString('hex');
  const key = (await scrypt(password, salt, keyLength)) as Buffer;
  return `scrypt$${salt}$${key.toString('hex')}`;
}

export const createPasswordHash = hashPassword;

export async function verifyPassword(password: string, passwordHash: string): Promise<boolean> {
  const [algorithm, salt, storedKey] = passwordHash.split('$');
  if (algorithm !== 'scrypt' || !salt || !storedKey) return false;

  const expectedKey = Buffer.from(storedKey, 'hex');
  if (expectedKey.length !== keyLength) return false;

  const actualKey = (await scrypt(password, salt, keyLength)) as Buffer;
  return timingSafeEqual(expectedKey, actualKey);
}