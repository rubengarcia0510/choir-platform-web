import { FormationDraftPosition } from './formation-draft-position.model';

export interface FormationDraft {
  formationId: number;
  name: string;
  description: string | null;
  draftVersionId: number;
  versionNumber: number;
  status: string;
  notes: string | null;
  createdAt: string | null;
  positions: FormationDraftPosition[];
}
