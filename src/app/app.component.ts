import {
  ChangeDetectionStrategy,
  Component,
  type ElementRef,
  viewChild,
} from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { TranslatePipe } from '@ngx-translate/core';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, TranslatePipe],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppComponent {
  // ViewChilds
  private readonly mainContent =
    viewChild.required<ElementRef<HTMLElement>>('mainContent');

  // Methods
  /** Keyboard users jump straight to the content (WCAG 2.4.1). */
  public handleSkipToContent(): void {
    this.mainContent().nativeElement.focus();
  }
}
