import {
  ChangeDetectionStrategy,
  Component,
  inject,
  resource,
} from '@angular/core';

import { TranslatePipe } from '@ngx-translate/core';

import { ExampleService } from '@core/api/example-api/example/example.service';

/**
 * Template example page: the full flow API service (`core/api/`) → `resource()`
 * (loading, error and value states) → template with i18n. Replace it with the
 * first real screen of the application.
 */
@Component({
  selector: 'app-main',
  imports: [TranslatePipe],
  templateUrl: './main.component.html',
  styleUrl: './main.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export default class MainComponent {
  // Injections
  private readonly exampleService = inject(ExampleService);

  // Data
  public readonly example = resource({
    loader: () => this.exampleService.getExample(),
  });

  // Methods
  public handleRetry(): void {
    this.example.reload();
  }
}
