import { SetMetadata } from '@nestjs/common';
import { UserRole } from '../enums';

export const Roles = (...roles: UserRole[]) => SetMetadata('roles', roles);

/** Everyone except admins: students, faculty and department officers. */
export const CAMPUS_MEMBERS = [UserRole.STUDENT, UserRole.FACULTY, UserRole.DEPARTMENT_OFFICER];

/**
 * For "submit something" endpoints (complaints, bookings, uploads, tickets…).
 * Admins review and approve; they don't file requests themselves.
 */
export const MembersOnly = () => SetMetadata('roles', CAMPUS_MEMBERS);
