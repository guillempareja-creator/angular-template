import { TestBed } from '@angular/core/testing';

import { provideTranslateService } from '@ngx-translate/core';

import { ExampleService } from '@core/api/example-api/example/example.service';

import MainComponent from './main.component';

describe('MainComponent', () => {
  const exampleService = { getExample: vi.fn() };

  beforeEach(() => {
    vi.resetAllMocks();
    TestBed.configureTestingModule({
      providers: [
        provideTranslateService(),
        { provide: ExampleService, useValue: exampleService },
      ],
    });
  });

  it('renders the data returned by the API', async () => {
    exampleService.getExample.mockResolvedValue({ example: 'API data' });
    const fixture = TestBed.createComponent(MainComponent);

    await fixture.whenStable();

    const host = fixture.nativeElement as HTMLElement;
    expect(exampleService.getExample).toHaveBeenCalledTimes(1);
    expect(host.textContent).toContain('API data');
    expect(host.textContent).not.toContain('main.exampleLoading');
  });

  it('keeps the status live region rendered, empty, once the data arrives', async () => {
    exampleService.getExample.mockResolvedValue({ example: 'API data' });
    const fixture = TestBed.createComponent(MainComponent);

    await fixture.whenStable();

    const status = (fixture.nativeElement as HTMLElement).querySelector(
      '[role="status"]',
    );
    expect(status).not.toBeNull();
    expect(status?.textContent.trim()).toBe('');
  });

  it('shows the loading text until the API answers', () => {
    exampleService.getExample.mockReturnValue(new Promise(() => undefined));
    const fixture = TestBed.createComponent(MainComponent);

    // A pending resource keeps the app unstable: render once instead of whenStable()
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      'main.exampleLoading',
    );
  });

  it('shows the error and a retry button when the API fails', async () => {
    exampleService.getExample.mockRejectedValue(new Error('Server error'));
    const fixture = TestBed.createComponent(MainComponent);

    await fixture.whenStable();

    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('[role="alert"]')?.textContent).toContain(
      'main.exampleError',
    );
    expect(host.querySelector('#main-btn-retry')?.textContent).toContain(
      'common.retry',
    );
  });

  it('loads the data again on retry', async () => {
    exampleService.getExample
      .mockRejectedValueOnce(new Error('Server error'))
      .mockResolvedValueOnce({ example: 'API data' });
    const fixture = TestBed.createComponent(MainComponent);
    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement;

    host.querySelector<HTMLButtonElement>('#main-btn-retry')?.click();
    await fixture.whenStable();

    expect(exampleService.getExample).toHaveBeenCalledTimes(2);
    expect(host.textContent).toContain('API data');
    expect(host.textContent).not.toContain('main.exampleError');
  });
});
