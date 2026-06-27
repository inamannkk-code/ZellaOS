export interface PendingUser {
  id: string;
  email: string;
  username: string;
  firstName: string;
  lastName: string;
  phone: string;
  country: string;
  passwordHash: string;
  signupDate: string;
}

export interface PendingVerification {
  code: string;
  expires: number;
  pendingUser?: PendingUser;
}

if (!(global as any).otpStore) {
  (global as any).otpStore = new Map<string, PendingVerification>();
}

export const otpStore: Map<string, PendingVerification> = (global as any).otpStore;
