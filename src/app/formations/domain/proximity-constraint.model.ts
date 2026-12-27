export interface ProximityConstraint {
  id: number;
  formationId: number;
  singerOneId: number;
  singerTwoId: number;
  maxDistance: number;
  active: boolean;
  createdAt: string | null;
}
