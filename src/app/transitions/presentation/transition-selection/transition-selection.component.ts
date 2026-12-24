import { Component, Input, OnChanges, SimpleChanges, inject, signal } from '@angular/core';

import { ListTransitionAlternativesUseCase } from '../../application/list-transition-alternatives.use-case';
import { ListTransitionVersionsUseCase } from '../../application/list-transition-versions.use-case';
import { ListTransitionsUseCase } from '../../application/list-transitions.use-case';
import {
  TransitionAlternativeRankingResult,
  TransitionSummary,
  TransitionVersion
} from '../../domain/transition.model';
import { TransitionRankingComponent } from '../transition-ranking/transition-ranking.component';

@Component({
  selector: 'app-transition-selection',
  standalone: true,
  imports: [TransitionRankingComponent],
  templateUrl: './transition-selection.component.html',
  styleUrl: './transition-selection.component.scss'
})
export class TransitionSelectionComponent implements OnChanges {
  @Input({ required: true }) choirId: number | null = null;
  @Input({ required: true }) concertId: number | null = null;

  private readonly listTransitionsUseCase = inject(ListTransitionsUseCase);
  private readonly listVersionsUseCase = inject(ListTransitionVersionsUseCase);
  private readonly listAlternativesUseCase = inject(ListTransitionAlternativesUseCase);

  private transitionsRequest = 0;
  private versionsRequest = 0;
  private alternativesRequest = 0;

  readonly transitions = signal<TransitionSummary[]>([]);
  readonly selectedTransitionId = signal<number | null>(null);
  readonly transitionVersions = signal<TransitionVersion[]>([]);
  readonly selectedTransitionVersionId = signal<number | null>(null);
  readonly transitionAlternatives = signal<TransitionAlternativeRankingResult[]>([]);
  readonly transitionsLoading = signal(false);
  readonly transitionVersionsLoading = signal(false);
  readonly transitionAlternativesLoading = signal(false);
  readonly transitionsError = signal<string | null>(null);

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['choirId']) {
      this.resetForChoir();
      if (this.choirId !== null && this.choirId > 0) {
        this.loadTransitions();
      }
      return;
    }

    if (changes['concertId']) {
      this.resetAlternatives();
      this.transitionsError.set(null);
      if (this.selectedTransitionVersionId() !== null) {
        this.loadTransitionAlternatives();
      }
    }
  }

  selectTransition(event: Event): void {
    const transitionId = this.parseSelection(event);
    this.selectedTransitionId.set(transitionId);
    this.selectedTransitionVersionId.set(null);
    this.versionsRequest++;
    this.alternativesRequest++;
    this.transitionVersionsLoading.set(false);
    this.transitionAlternativesLoading.set(false);
    this.transitionVersions.set([]);
    this.transitionAlternatives.set([]);
    this.transitionsError.set(null);

    if (this.choirId === null || transitionId === null) {
      return;
    }

    const choirId = this.choirId;
    const request = ++this.versionsRequest;
    this.transitionVersionsLoading.set(true);
    this.listVersionsUseCase.execute(choirId, transitionId).subscribe({
      next: versions => {
        if (!this.isCurrentVersionsRequest(request, choirId, transitionId)) {
          return;
        }
        this.transitionVersions.set(versions);
        this.transitionVersionsLoading.set(false);
      },
      error: () => {
        if (!this.isCurrentVersionsRequest(request, choirId, transitionId)) {
          return;
        }
        this.transitionVersionsLoading.set(false);
        this.transitionsError.set('No se pudieron cargar las versiones de la transición.');
      }
    });
  }

  selectTransitionVersion(event: Event): void {
    this.selectedTransitionVersionId.set(this.parseSelection(event));
    this.alternativesRequest++;
    this.transitionAlternativesLoading.set(false);
    this.transitionAlternatives.set([]);
    this.transitionsError.set(null);
    if (this.selectedTransitionVersionId() !== null) {
      this.loadTransitionAlternatives();
    }
  }

  private loadTransitions(): void {
    const choirId = this.choirId;
    if (choirId === null) {
      return;
    }

    const request = ++this.transitionsRequest;
    this.transitionsLoading.set(true);
    this.transitionsError.set(null);
    this.listTransitionsUseCase.execute(choirId).subscribe({
      next: transitions => {
        if (request !== this.transitionsRequest || this.choirId !== choirId) {
          return;
        }
        this.transitions.set(transitions);
        this.transitionsLoading.set(false);
      },
      error: () => {
        if (request !== this.transitionsRequest || this.choirId !== choirId) {
          return;
        }
        this.transitionsLoading.set(false);
        this.transitionsError.set('No se pudieron cargar las transiciones del coro.');
      }
    });
  }

  private loadTransitionAlternatives(): void {
    const choirId = this.choirId;
    const concertId = this.concertId;
    const transitionId = this.selectedTransitionId();
    const versionId = this.selectedTransitionVersionId();
    if (choirId === null || concertId === null || transitionId === null || versionId === null) {
      return;
    }

    const request = ++this.alternativesRequest;
    this.transitionAlternativesLoading.set(true);
    this.transitionsError.set(null);
    this.listAlternativesUseCase
      .execute(choirId, transitionId, versionId, concertId)
      .subscribe({
        next: alternatives => {
          if (!this.isCurrentAlternativesRequest(
            request,
            choirId,
            concertId,
            transitionId,
            versionId
          )) {
            return;
          }
          this.transitionAlternatives.set(alternatives);
          this.transitionAlternativesLoading.set(false);
        },
        error: () => {
          if (!this.isCurrentAlternativesRequest(
            request,
            choirId,
            concertId,
            transitionId,
            versionId
          )) {
            return;
          }
          this.transitionAlternativesLoading.set(false);
          this.transitionsError.set('No se pudieron cargar las alternativas de la transición.');
        }
      });
  }

  private resetForChoir(): void {
    this.transitionsRequest++;
    this.versionsRequest++;
    this.alternativesRequest++;
    this.transitions.set([]);
    this.selectedTransitionId.set(null);
    this.transitionVersions.set([]);
    this.selectedTransitionVersionId.set(null);
    this.transitionAlternatives.set([]);
    this.transitionsLoading.set(false);
    this.transitionVersionsLoading.set(false);
    this.transitionAlternativesLoading.set(false);
    this.transitionsError.set(null);
  }

  private resetAlternatives(): void {
    this.alternativesRequest++;
    this.transitionAlternatives.set([]);
    this.transitionAlternativesLoading.set(false);
  }

  private isCurrentVersionsRequest(
    request: number,
    choirId: number,
    transitionId: number
  ): boolean {
    return request === this.versionsRequest
      && this.choirId === choirId
      && this.selectedTransitionId() === transitionId;
  }

  private isCurrentAlternativesRequest(
    request: number,
    choirId: number,
    concertId: number,
    transitionId: number,
    versionId: number
  ): boolean {
    return request === this.alternativesRequest
      && this.choirId === choirId
      && this.concertId === concertId
      && this.selectedTransitionId() === transitionId
      && this.selectedTransitionVersionId() === versionId;
  }

  private parseSelection(event: Event): number | null {
    const value = Number((event.target as HTMLSelectElement).value);
    return Number.isSafeInteger(value) && value > 0 ? value : null;
  }
}
