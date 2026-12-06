// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import { cleanup, render } from '@testing-library/react';
import axe from 'axe-core';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import { BottomNav, ConfirmDialog } from '../components';
import { AddMedicine } from '../pages/AddMedicine';
import { Medicines } from '../pages/Medicines';
import { NotFound } from '../pages/NotFound';
import { Report } from '../pages/Report';
import { Settings } from '../pages/Settings';
import { Today } from '../pages/Today';

async function expectNoAxeViolations(ui: React.ReactElement) {
  const { container } = render(
    <MemoryRouter>
      <main>{ui}</main>
    </MemoryRouter>,
  );

  const results = await axe.run(container);
  expect(results.violations).toEqual([]);
}

describe('accessibility audit (axe-core)', () => {
  afterEach(() => {
    cleanup();
  });

  it('Today page has zero axe violations', async () => {
    await expectNoAxeViolations(<Today />);
  });

  it('Medicines page has zero axe violations', async () => {
    await expectNoAxeViolations(<Medicines />);
  });

  it('AddMedicine page has zero axe violations', async () => {
    await expectNoAxeViolations(<AddMedicine />);
  });

  it('Report page has zero axe violations', async () => {
    await expectNoAxeViolations(<Report />);
  });

  it('Settings page has zero axe violations', async () => {
    await expectNoAxeViolations(
      <Settings
        remindersEnabled
        onToggleReminders={() => {}}
        permissionStatus="default"
        onRequestPermission={async () => 'default'}
        onSendTestReminder={async () => false}
        canInstall={false}
        isInstalled={false}
        onInstallApp={async () => false}
      />,
    );
  });

  it('NotFound page has zero axe violations', async () => {
    await expectNoAxeViolations(<NotFound />);
  });

  it('BottomNav and ConfirmDialog have zero axe violations', async () => {
    await expectNoAxeViolations(
      <>
        <BottomNav />
        <ConfirmDialog
          open
          title="Delete medicine?"
          description="This cannot be undone."
          onConfirm={() => {}}
          onCancel={() => {}}
        />
      </>,
    );
  });
});
