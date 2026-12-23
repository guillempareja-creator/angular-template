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
    await this.page.frameLocator('iframe').getByRole('link', { name }).click();
  }

  public async showCode(): Promise<void> {
    await this.page.getByRole('button', { name: texts.studio.code }).click();
  }

  public get preview() {
    return this.page.frameLocator('iframe').getByRole('main');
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
}
