import {
  ChangeDetectionStrategy,
  Component,
  type ElementRef,
  viewChild,
} from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { TranslatePipe } from '@ngx-translate/core';

import { FooterComponent } from '@shared/components/footer/footer.component';
import { HeaderComponent } from '@shared/components/header/header.component';

/** Shell of the app: skip link, header, routed content and footer. */
@Component({
  selector: 'app-root',
  imports: [RouterOutlet, TranslatePipe, HeaderComponent, FooterComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppComponent {
  // ViewChilds
  private readonly mainContent =
    viewChild.required<ElementRef<HTMLElement>>('mainContent');

  // Methods
  /** Keyboard users jump over the header straight to the content (WCAG 2.4.1). */
  public handleSkipToContent(): void {
    this.mainContent().nativeElement.focus();
  }
}
