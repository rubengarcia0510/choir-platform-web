export interface Formation {
  id: number;
  name: string;
  description: string | null;
}

export interface CreateFormationResult extends Formation {
  draftVersionId: number;
  versionNumber: number;
  status: string;
}
