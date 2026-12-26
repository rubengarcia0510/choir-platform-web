import { Observable } from 'rxjs';

import {
  OptimizationPreferences,
  UpdateOptimizationPreferencesRequest
} from '../../../optimization/optimization-preferences.model';

export abstract class OptimizationPreferencesPort {
  abstract get(choirId: number, concertId: number): Observable<OptimizationPreferences>;

  abstract update(
    choirId: number,
    concertId: number,
    request: UpdateOptimizationPreferencesRequest
  ): Observable<OptimizationPreferences>;
}
