export enum TransportStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  CANCELLED = 'CANCELLED',
  COMPLETED = 'COMPLETED',
}

export enum VehicleType {
  CAR = 'CAR',
  VAN = 'VAN',
  COASTER = 'COASTER',
  BUS = 'BUS',
}

/** Maximum passengers each vehicle type can carry. */
export const VEHICLE_CAPACITY: Record<VehicleType, number> = {
  [VehicleType.CAR]: 4,
  [VehicleType.VAN]: 12,
  [VehicleType.COASTER]: 25,
  [VehicleType.BUS]: 60,
};

export const TRANSPORT_STATUS_TRANSITIONS: Record<TransportStatus, TransportStatus[]> = {
  [TransportStatus.PENDING]: [
    TransportStatus.APPROVED,
    TransportStatus.REJECTED,
    TransportStatus.CANCELLED,
  ],
  [TransportStatus.APPROVED]: [TransportStatus.COMPLETED, TransportStatus.CANCELLED],
  [TransportStatus.REJECTED]: [],
  [TransportStatus.CANCELLED]: [],
  [TransportStatus.COMPLETED]: [],
};
