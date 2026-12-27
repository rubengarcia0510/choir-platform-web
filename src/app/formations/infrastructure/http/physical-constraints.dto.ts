export interface MobilityConstraintDto {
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

export interface CreateMobilityConstraintDto {
  singerId: number;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

export interface UpdateMobilityConstraintDto {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  active: boolean;
}

export interface VisibilityConstraintDto {
  id: number;
  formationId: number;
  protectedSingerId: number;
  active: boolean;
  createdAt: string;
}

export interface CreateVisibilityConstraintDto {
  protectedSingerId: number;
}

export interface UpdateVisibilityConstraintDto {
  active: boolean;
}
