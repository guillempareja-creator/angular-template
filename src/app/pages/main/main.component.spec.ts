import { TestBed } from '@angular/core/testing';

import { provideTranslateService } from '@ngx-translate/core';

import MainComponent from './main.component';

describe('MainComponent', () => {
  it('renders the welcome heading without a backend provider', async () => {
    TestBed.configureTestingModule({ providers: [provideTranslateService()] });
    const fixture = TestBed.createComponent(MainComponent);

    await fixture.whenStable();

    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('h1')?.textContent).toContain(
      'main.welcomeMessage',
    );
  });
});
