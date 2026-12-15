/**
 * Stable codes for departments that own a specific campus workflow.
 * Department names can be edited by admins; codes never change, so
 * workflow routing (e.g. "transport requests go to TRANSPORT") uses codes.
 */
export enum DepartmentCode {
  IT = 'IT',
  MAINTENANCE = 'MAINTENANCE',
  ADMINISTRATION = 'ADMINISTRATION',
  TRANSPORT = 'TRANSPORT',
  SECURITY = 'SECURITY',
}
