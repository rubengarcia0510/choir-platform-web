import { ProximityConstraint } from '../../domain/proximity-constraint.model';
import { ProximityConstraintDto } from './proximity-constraints.dto';

export function toProximityConstraint(dto: ProximityConstraintDto): ProximityConstraint {
  return {
    id: dto.id,
    formationId: dto.formationId,
    singerOneId: dto.singerOneId,
    singerTwoId: dto.singerTwoId,
    maxDistance: dto.maxDistance,
    active: dto.active,
    createdAt: dto.createdAt ?? null,
  };
}
