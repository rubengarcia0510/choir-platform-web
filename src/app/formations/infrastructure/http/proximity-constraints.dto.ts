export interface ProximityConstraintDto {
  id: number;
  formationId: number;
  singerOneId: number;
  singerTwoId: number;
  maxDistance: number;
  active: boolean;
  createdAt: string | null;
}

export interface CreateProximityConstraintDto {
  singerOneId: number;
  singerTwoId: number;
  maxDistance: number;
}

export interface UpdateProximityConstraintDto {
  maxDistance: number;
  active: boolean;
}
