export enum ComplaintStatus {
  SUBMITTED = 'SUBMITTED',
  ASSIGNED = 'ASSIGNED',
  IN_PROGRESS = 'IN_PROGRESS',
  RESOLVED = 'RESOLVED',
  CLOSED = 'CLOSED',
  REJECTED = 'REJECTED',
  REOPENED = 'REOPENED',
}

// Valid state transitions
export const COMPLAINT_STATUS_TRANSITIONS: Record<ComplaintStatus, ComplaintStatus[]> = {
  [ComplaintStatus.SUBMITTED]: [ComplaintStatus.ASSIGNED, ComplaintStatus.REJECTED],
  [ComplaintStatus.ASSIGNED]: [ComplaintStatus.IN_PROGRESS, ComplaintStatus.REJECTED],
  [ComplaintStatus.IN_PROGRESS]: [ComplaintStatus.RESOLVED, ComplaintStatus.ASSIGNED],
  [ComplaintStatus.RESOLVED]: [ComplaintStatus.CLOSED, ComplaintStatus.REOPENED],
  [ComplaintStatus.CLOSED]: [],
  [ComplaintStatus.REJECTED]: [ComplaintStatus.REOPENED],
  [ComplaintStatus.REOPENED]: [ComplaintStatus.ASSIGNED, ComplaintStatus.IN_PROGRESS],
};

export function isValidStatusTransition(from: ComplaintStatus, to: ComplaintStatus): boolean {
  return COMPLAINT_STATUS_TRANSITIONS[from]?.includes(to) || false;
}
