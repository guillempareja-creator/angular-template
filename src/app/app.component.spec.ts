import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { provideTranslateService } from '@ngx-translate/core';

import { AppComponent } from './app.component';

describe('AppComponent', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideTranslateService()],
    });
  });

  async function render(): Promise<HTMLElement> {
    const fixture = TestBed.createComponent(AppComponent);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  it('renders the layout: header, routed content and footer', async () => {
    const host = await render();

    expect(host.querySelector('header app-header')).not.toBeNull();
    expect(host.querySelector('main router-outlet')).not.toBeNull();
    expect(host.querySelector('footer app-footer')).not.toBeNull();
  });

  it('starts with the skip link, before the header', async () => {
    const host = await render();

    const skipLink = host.querySelector('#app-btn-skipToContent');
    expect(skipLink?.textContent).toContain('app.skipToContent');
    expect(host.firstElementChild).toBe(skipLink);
  });

  it('moves the focus to the main content from the skip link', async () => {
    const host = await render();

    host.querySelector<HTMLButtonElement>('#app-btn-skipToContent')?.click();

    expect(document.activeElement).toBe(host.querySelector('main'));
  });
});
