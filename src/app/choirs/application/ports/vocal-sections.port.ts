import { Observable } from 'rxjs';
import { VocalSection } from '../../domain/vocal-section.model';

export interface VocalSectionCommand {
  name: string;
  sortOrder: number;
}

export interface UpdateVocalSectionCommand extends VocalSectionCommand {
  active: boolean;
}

export abstract class VocalSectionsPort {
  abstract list(choirId: number, activeOnly?: boolean): Observable<VocalSection[]>;
  abstract create(choirId: number, command: VocalSectionCommand): Observable<VocalSection>;
  abstract update(
    choirId: number,
    sectionId: number,
    command: UpdateVocalSectionCommand
  ): Observable<VocalSection>;
  abstract deactivate(choirId: number, sectionId: number): Observable<void>;
}
