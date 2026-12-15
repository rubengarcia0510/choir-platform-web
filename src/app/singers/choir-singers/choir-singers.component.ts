import { Component, Input, OnInit, inject, signal } from '@angular/core';

import { SingersPort, SingerCommand } from '../application/ports/singers.port';
import { SingersRosterPort } from '../application/ports/singers-roster.port';
import { Singer } from '../domain/singer.model';
import { VocalSectionsPort } from '../../choirs/application/ports/vocal-sections.port';
import { VocalSection } from '../../choirs/domain/vocal-section.model';

interface SingerForm {
  displayName: string;
  email: string;
  voicePart: string;
  voiceSectionId: string;
  mobility: string;
  restrictions: string;
}

const emptyForm = (): SingerForm => ({
  displayName: '',
  email: '',
  voicePart: '',
  voiceSectionId: '',
  mobility: '',
  restrictions: ''
});

@Component({
  selector: 'app-choir-singers',
  standalone: true,
  templateUrl: './choir-singers.component.html',
  styleUrl: './choir-singers.component.scss'
})
export class ChoirSingersComponent implements OnInit {
  @Input({ required: true }) choirId!: number;
  @Input() choirName = '';

  private readonly singersPort = inject(SingersPort);
  private readonly roster = inject(SingersRosterPort);
  private readonly sectionsPort = inject(VocalSectionsPort);

  readonly singers = signal<Singer[]>([]);
  readonly sections = signal<VocalSection[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly success = signal<string | null>(null);
  readonly formError = signal<string | null>(null);
  readonly formOpen = signal(false);
  readonly editingId = signal<number | null>(null);
  readonly deactivationId = signal<number | null>(null);
  readonly form = signal<SingerForm>(emptyForm());

  ngOnInit(): void {
    this.load();
    this.loadSections();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);

    this.singersPort.list(this.choirId, true).subscribe({
      next: singers => {
        this.singers.set([...singers].sort((a, b) =>
          Number(b.active) - Number(a.active)
          || a.displayName.localeCompare(b.displayName)
        ));
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.error.set('No pudimos cargar los integrantes. Revisá la conexión e intentá nuevamente.');
      }
    });
  }

  private loadSections(): void {
    this.sectionsPort.list(this.choirId).subscribe({
      next: sections => this.sections.set(sections),
      error: () => this.error.set('No pudimos cargar las secciones vocales del coro.')
    });
  }

  private refreshFormationRoster(): void {
    this.roster.refreshSingers(this.choirId);
  }

  sectionName(sectionId: number | null): string {
    if (sectionId === null) return 'Sin sección vocal';
    return this.sections().find(section => section.id === sectionId)?.name
      ?? 'Sección no disponible';
  }

  beginCreate(): void {
    this.editingId.set(null);
    this.form.set(emptyForm());
    this.formError.set(null);
    this.success.set(null);
    this.formOpen.set(true);
  }

  beginEdit(singer: Singer): void {
    if (!singer.active) return;

    this.editingId.set(singer.id);
    this.form.set({
      displayName: singer.displayName,
      email: singer.email ?? '',
      voicePart: singer.voicePart ?? '',
      voiceSectionId: singer.voiceSectionId === null
        ? '' : String(singer.voiceSectionId),
      mobility: singer.mobility ?? '',
      restrictions: singer.restrictions ?? ''
    });
    this.formError.set(null);
    this.success.set(null);
    this.formOpen.set(true);
  }

  setField(field: keyof SingerForm, event: Event): void {
    const value = (event.target as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement).value;
    this.form.update(current => ({ ...current, [field]: value }));
    this.formError.set(null);
  }

  cancelForm(): void {
    this.formOpen.set(false);
    this.editingId.set(null);
    this.form.set(emptyForm());
    this.formError.set(null);
  }

  save(event: Event): void {
    event.preventDefault();

    const current = this.form();
    const displayName = current.displayName.trim();
    const email = current.email.trim();
    const voicePart = current.voicePart.trim();
    const mobility = current.mobility.trim();
    const restrictions = current.restrictions.trim();

    if (!displayName) {
      this.formError.set('El nombre del integrante es obligatorio.');
      return;
    }

    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      this.formError.set('Ingresá un email válido.');
      return;
    }

    const request: SingerCommand = {
      displayName,
      email: email || null,
      voicePart: voicePart || null,
      voiceSectionId: current.voiceSectionId
        ? Number(current.voiceSectionId) : null,
      mobility: mobility || null,
      restrictions: restrictions || null
    };

    const id = this.editingId();
    this.saving.set(true);
    this.formError.set(null);
    this.success.set(null);

    const operation = id === null
      ? this.singersPort.create(this.choirId, request)
      : this.singersPort.update(this.choirId, id, request);

    operation.subscribe({
      next: () => {
        this.saving.set(false);
        this.cancelForm();
        this.success.set(id === null
          ? 'Integrante agregado correctamente.'
          : 'Integrante actualizado correctamente.');
        this.refreshFormationRoster();
        this.load();
      },
      error: () => {
        this.saving.set(false);
        this.formError.set('No pudimos guardar los datos del integrante. Revisá la información e intentá nuevamente.');
      }
    });
  }

  deactivate(singer: Singer): void {
    if (!singer.active || this.deactivationId() !== singer.id) return;

    this.saving.set(true);
    this.error.set(null);

    this.singersPort.deactivate(this.choirId, singer.id).subscribe({
      next: () => {
        this.saving.set(false);
        this.deactivationId.set(null);
        this.success.set('Integrante dado de baja. Su historial se conserva.');
        this.refreshFormationRoster();
        this.load();
      },
      error: () => {
        this.saving.set(false);
        this.error.set('No pudimos dar de baja al integrante. Intentá nuevamente.');
      }
    });
  }

  reactivate(singer: Singer): void {
    if (singer.active) return;

    this.saving.set(true);
    this.error.set(null);

    this.singersPort.reactivate(this.choirId, singer.id).subscribe({
      next: () => {
        this.saving.set(false);
        this.success.set('Integrante reactivado correctamente.');
        this.refreshFormationRoster();
        this.load();
      },
      error: () => {
        this.saving.set(false);
        this.error.set('No pudimos reactivar al integrante. Intentá nuevamente.');
      }
    });
  }
}
