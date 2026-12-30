import type { Page } from '@playwright/test';

import texts from '../../../design/es.json' with { type: 'json' };

export class StudioPage {
  public constructor(
    private readonly page: Page,
    private readonly url: string,
  ) {}

  public async goto(): Promise<void> {
    await this.page.goto(this.url);
  }

  public async open(name: string): Promise<void> {
    await this.page.getByRole('navigation').getByRole('link', { name }).click();
    // The hash change replaces the group and clears the previous token filter.
    await this.page.getByRole('heading', { level: 1, name }).waitFor();
  }

  public async filter(value: string): Promise<void> {
    await this.page.getByRole('searchbox').fill(value);
  }

  public async previewMobile(): Promise<void> {
    await this.page
      .getByRole('combobox')
      .selectOption({ label: texts.studio.mobile });
  }

  public async follow(name: string): Promise<void> {
    await this.viewport.contentFrame().getByRole('link', { name }).click();
  }

  public async showCode(): Promise<void> {
    await this.page.getByRole('button', { name: texts.studio.code }).click();
  }

  public async present(): Promise<void> {
    const link = this.page.getByRole('link', { name: texts.studio.present });
    const url = await link.getAttribute('href');
    if (!url) {
      throw new Error('Presentation URL is missing');
    }
    await this.page.goto(url);
  }

  public async setWidth(pixels: string): Promise<void> {
    await this.actions.selectOption({ label: texts.studio.custom });
    const input = this.page.getByRole('spinbutton', {
      name: texts.studio.pixels,
    });
    await input.fill(pixels);
    await input.press('Tab');
  }

  public get inspect() {
    return this.page.getByRole('button', { name: texts.studio.inspect });
  }

  public get grid() {
    return this.page.getByRole('button', { name: texts.studio.grid });
  }

  public get returnButton() {
    return this.page.getByRole('button', { name: texts.studio.back });
  }

  public get librarySearch() {
    return this.page.getByRole('textbox', { name: texts.studio.search });
  }

  public get typeSample() {
    return this.page.getByRole('textbox', { name: texts.studio.typeSample });
  }

  public get contrast() {
    return this.page.getByRole('checkbox', { name: texts.studio.compare });
  }

  public get viewport() {
    return this.page.locator('iframe');
  }

  public get preview() {
    return this.viewport.contentFrame().getByRole('main');
  }

  public get previewSelect() {
    return this.preview.getByRole('combobox', { name: texts.studio.width });
  }

  public get source() {
    return this.page.getByRole('dialog');
  }

  public get actions() {
    return this.page.getByRole('combobox');
  }

  public get samples() {
    return this.page.getByRole('main').getByRole('button');
  }

  public async sampleColor(label: string): Promise<string> {
    return this.samples
      .filter({ hasText: label })
      .locator('[data-token]')
      .evaluate((swatch) => getComputedStyle(swatch).backgroundColor);
  }

  public get primaryAction() {
    return this.preview.getByRole('link', {
      name: texts.studio.present,
      exact: true,
    });
  }

  public get disabledAction() {
    return this.preview.getByRole('button', { name: texts.studio.copy });
  }
}
