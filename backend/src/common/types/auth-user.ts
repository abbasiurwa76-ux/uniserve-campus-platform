import { UserRole } from '../enums';

/** Shape of `request.user` after JwtStrategy.validate(). */
export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  departmentId: string | null;
}

export const isStaff = (user: Pick<AuthUser, 'role'>) =>
  user.role === UserRole.ADMIN || user.role === UserRole.DEPARTMENT_OFFICER;
