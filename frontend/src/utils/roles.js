export const ROLES = {
  STUDENT: 'student',
  STAFF: 'staff',
  OFFICER: 'officer',
  ADMIN: 'admin',
}

export const ROLE_LABELS = {
  student: 'Student',
  staff: 'Faculty / Staff',
  officer: 'Department Officer',
  admin: 'Administrator',
}

export function homePathForRole(role) {
  switch (role) {
    case ROLES.OFFICER:
      return '/officer'
    case ROLES.ADMIN:
      return '/admin'
    default:
      return '/dashboard'
  }
}
