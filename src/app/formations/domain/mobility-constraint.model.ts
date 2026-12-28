export interface MobilityConstraint {
  id: number;
  formationId: number;
  singerId: number;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  active: boolean;
  createdAt: string;
}
