import { z } from 'zod';

export const platformRoles = ['admin', 'moderator', 'support', 'accountant'] as const;
export type PlatformRole = (typeof platformRoles)[number];

const email = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email('Email không hợp lệ').max(254, 'Email quá dài'));

export const registerSchema = z.object({
  fullName: z.string().trim().min(1, 'Vui lòng nhập họ tên').max(100, 'Họ tên quá dài'),
  email,
  password: z.string().min(8, 'Mật khẩu cần ít nhất 8 ký tự').max(128, 'Mật khẩu tối đa 128 ký tự'),
});
export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Vui lòng nhập mật khẩu').max(128, 'Mật khẩu tối đa 128 ký tự'),
});
export type LoginInput = z.infer<typeof loginSchema>;

export interface User {
  id: string;
  email: string;
  fullName: string;
  platformRole: PlatformRole | null;
}

export interface Session {
  id: string;
  device: string;
  createdAt: string;
  lastUsedAt: string;
  current: boolean;
}
