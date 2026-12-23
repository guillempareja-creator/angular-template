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

  public get viewport() {
    return this.page.locator('iframe');
  }

  public get preview() {
    return this.viewport.contentFrame().getByRole('main');
  }

  public get destination() {
    return this.preview.getByRole('textbox', { name: texts.nexo.form.label });
  }

  public async skipNavigation(): Promise<void> {
    await this.viewport
      .contentFrame()
      .getByRole('link', { name: texts.nexo.nav.skip })
      .press('Enter');
  }

  public async customizeLink(): Promise<void> {
    await this.preview.getByText(texts.nexo.form.options).click();
    await this.preview
      .getByLabel(texts.nexo.form.alias)
      .fill(texts.nexo.form.example);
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

  public get copyLink() {
    return this.preview.getByRole('link', {
      name: texts.nexo.copy,
      exact: true,
    });
  }

  public get disabledSubmit() {
    return this.preview.getByRole('button', { name: texts.nexo.form.submit });
  }
}
