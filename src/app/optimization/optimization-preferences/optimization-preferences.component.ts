import {
  Component,
  Input,
  OnChanges,
  SimpleChanges,
  computed,
  inject,
  signal
} from '@angular/core';

import { OptimizationPreferencesPort } from '../../formations/application/ports/optimization-preferences.port';
import {
  DEFAULT_OPTIMIZATION_PREFERENCES,
  OptimizationPreferences
} from '../optimization-preferences.model';

@Component({
  selector: 'app-optimization-preferences',
  standalone: true,
  templateUrl: './optimization-preferences.component.html',
  styleUrl: './optimization-preferences.component.scss'
})
export class OptimizationPreferencesComponent implements OnChanges {
  @Input({ required: true }) choirId!: number;
  @Input({ required: true }) concertId!: number;

  private readonly preferencesPort = inject(OptimizationPreferencesPort);

  private requestVersion = 0;

  readonly draft = signal<OptimizationPreferences>({
    ...DEFAULT_OPTIMIZATION_PREFERENCES
  });
  readonly confirmed = signal<OptimizationPreferences | null>(null);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly loadError = signal<string | null>(null);
  readonly saveError = signal<string | null>(null);
  readonly saveSuccess = signal(false);

  readonly total = computed(() => {
    const value = this.draft();
    return value.distance + value.crossings
      + value.compactness + value.sectionContinuity;
  });

  readonly valid = computed(() => {
    const value = this.draft();
    const weights = [
      value.distance,
      value.crossings,
      value.compactness,
      value.sectionContinuity
    ];

    return weights.every(weight =>
      Number.isInteger(weight) && weight >= 0 && weight <= 100
    ) && this.total() === 100;
  });

  readonly hasChanges = computed(() => {
    const confirmed = this.confirmed();
    const draft = this.draft();

    return confirmed !== null && (
      confirmed.distance !== draft.distance
      || confirmed.crossings !== draft.crossings
      || confirmed.compactness !== draft.compactness
      || confirmed.sectionContinuity !== draft.sectionContinuity
    );
  });

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['choirId'] || changes['concertId']) {
      this.requestVersion++;
      this.confirmed.set(null);
      this.draft.set({ ...DEFAULT_OPTIMIZATION_PREFERENCES });
      this.saving.set(false);

      if (this.choirId > 0 && this.concertId > 0) {
        this.load();
      } else {
        this.loading.set(false);
      }
    }
  }

  load(): void {
    const choirId = this.choirId;
    const concertId = this.concertId;
    const version = ++this.requestVersion;

    this.loading.set(true);
    this.saving.set(false);
    this.loadError.set(null);
    this.saveError.set(null);
    this.saveSuccess.set(false);
    this.confirmed.set(null);

    this.preferencesPort.get(choirId, concertId).subscribe({
      next: preferences => {
        if (!this.isCurrentRequest(version, choirId, concertId)) {
          return;
        }

        const value = { ...preferences };
        this.draft.set(value);
        this.confirmed.set(value);
        this.loading.set(false);
      },
      error: () => {
        if (!this.isCurrentRequest(version, choirId, concertId)) {
          return;
        }

        this.loading.set(false);
        this.loadError.set(
          'No pudimos cargar las preferencias de este concierto.'
        );
      }
    });
  }

  updateWeight(
    key: keyof OptimizationPreferences,
    event: Event
  ): void {
    const rawValue = (event.target as HTMLInputElement).value;
    const value = rawValue === '' ? 0 : Number(rawValue);

    this.draft.update(current => ({
      ...current,
      [key]: value
    }));
    this.saveError.set(null);
    this.saveSuccess.set(false);
  }

  save(event: Event): void {
    event.preventDefault();

    if (!this.valid() || this.saving() || this.loading()
      || !this.hasChanges()) {
      return;
    }

    const choirId = this.choirId;
    const concertId = this.concertId;
    const version = ++this.requestVersion;
    const request = { ...this.draft() };

    this.saving.set(true);
    this.saveError.set(null);
    this.saveSuccess.set(false);

    this.preferencesPort.update(choirId, concertId, request).subscribe({
      next: saved => {
        if (!this.isCurrentRequest(version, choirId, concertId)) {
          return;
        }

        const value = { ...saved };
        this.draft.set(value);
        this.confirmed.set(value);
        this.saving.set(false);
        this.saveSuccess.set(true);
      },
      error: () => {
        if (!this.isCurrentRequest(version, choirId, concertId)) {
          return;
        }

        this.saving.set(false);
        this.saveError.set(
          'No pudimos guardar las preferencias. Tus últimos valores confirmados se mantienen.'
        );
      }
    });
  }

  private isCurrentRequest(
    version: number,
    choirId: number,
    concertId: number
  ): boolean {
    return version === this.requestVersion
      && this.choirId === choirId
      && this.concertId === concertId;
  }
}
