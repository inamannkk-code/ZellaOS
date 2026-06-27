import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'zellaos_super_secure_enterprise_secret_key_2026_change_me';

export function signToken(payload: any) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' });
}

export function verifyToken(token: string) {
  try {
    return jwt.verify(token, JWT_SECRET) as any;
  } catch (e) {
    return null;
  }
}
