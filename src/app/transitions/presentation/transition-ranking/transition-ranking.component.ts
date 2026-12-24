import { Component, Input } from '@angular/core';

import { TransitionAlternativeRankingResult } from '../../domain/transition.model';

@Component({
  selector: 'app-transition-ranking',
  standalone: true,
  templateUrl: './transition-ranking.component.html',
  styleUrl: './transition-ranking.component.scss'
})
export class TransitionRankingComponent {
  @Input({ required: true })
  results: TransitionAlternativeRankingResult[] = [];
}
