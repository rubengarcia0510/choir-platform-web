export interface TransitionSummary {
  id: number;
  name: string;
  description: string | null;
}

export interface TransitionVersion {
  id: number;
  transitionId: number;
  versionNumber: number;
  fromFormationVersionId: number;
  toFormationVersionId: number;
  status: string;
  instructions: string | null;
  createdAt: string | null;
  publishedAt: string | null;
}

export interface TransitionMovementReference {
  singerId: number;
  sequenceNumber: number;
}

export interface TransitionCoordinationGroup {
  movements: TransitionMovementReference[];
}

export interface TransitionAlternative {
  pattern: string;
  groups: TransitionCoordinationGroup[];
  evaluability: string;
}

export interface TransitionAlternativeMetrics {
  groupCount: number;
  movementCount: number;
}

export interface TransitionTrajectoryFinding {
  firstSingerId: number;
  secondSingerId: number;
  temporalConflictStatus: string;
}

export interface TransitionGeometryIssue {
  code: string;
  stage: string;
  singerId: number | null;
}

export interface TransitionGeometryAssessment {
  pattern: string;
  metrics: TransitionAlternativeMetrics;
  preliminaryCrossings: TransitionTrajectoryFinding[];
  geometryIssues: TransitionGeometryIssue[];
  evaluability: string;
}

export interface TransitionArtisticCriterion {
  criterion: string;
  evaluability: string;
  value: number | null;
  unit: string | null;
  reason: string | null;
}

export interface TransitionArtisticAssessment {
  alternative: TransitionAlternative;
  criteria: TransitionArtisticCriterion[];
}

export interface TransitionAlternativeCandidate {
  alternative: TransitionAlternative;
  geometryAssessment: TransitionGeometryAssessment;
  artisticAssessment: TransitionArtisticAssessment;
}

export interface OptimizationPreferencesSnapshot {
  distance: number;
  crossings: number;
  compactness: number;
  sectionContinuity: number;
}

export interface RankingCriterionExplanation {
  criterion: string;
  configuredWeight: number;
  evaluability: string;
  reason: string | null;
  applied: boolean;
  explanation: string;
}

export interface RankingExplanation {
  mode: string;
  fallbackReason: string | null;
  preferences: OptimizationPreferencesSnapshot;
  criteria: RankingCriterionExplanation[];
  summary: string;
}

export interface TransitionAlternativeRankingResult {
  candidate: TransitionAlternativeCandidate;
  rankingExplanation: RankingExplanation;
}
