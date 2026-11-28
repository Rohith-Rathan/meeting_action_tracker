import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { PERSON_STORAGE_KEY } from '../../context/PersonContext';
import { renderWithProviders } from '../../test/renderWithProviders';
import AppShell from './AppShell';

function renderShell(route = '/my-tasks') {
  return renderWithProviders(<AppShell />, {
    person: 'Rahul',
    route,
    path: '/',
    extraRoutes: (
      <Route element={<AppShell />}>
        <Route path="/calendar" element={<p>Calendar page</p>} />
        <Route path="/my-tasks" element={<p>My tasks page</p>} />
        <Route path="/previous" element={<p>Previous page</p>} />
      </Route>
    ),
  });
}

describe('AppShell navigation', () => {
  it('offers exactly three destinations on desktop and on mobile (FR-037)', () => {
    renderShell();
    for (const navName of ['Main', 'Main mobile']) {
      const links = within(screen.getByRole('navigation', { name: navName })).getAllByRole('link');
      expect(links).toHaveLength(3);
      expect(links.map((link) => link.getAttribute('href'))).toEqual([
        '/calendar',
        '/my-tasks',
        '/previous',
      ]);
      links.forEach((link) => expect(link).toHaveAccessibleName());
    }
    expect(screen.queryByText(/admin|dashboard|reports|analytics/i)).not.toBeInTheDocument();
  });

  it('marks the current page with aria-current', () => {
    renderShell('/my-tasks');
    const desktop = within(screen.getByRole('navigation', { name: 'Main' }));
    expect(desktop.getByRole('link', { name: 'My Tasks' })).toHaveAttribute('aria-current', 'page');
    expect(desktop.getByRole('link', { name: 'Calendar' })).not.toHaveAttribute('aria-current');
    const mobile = within(screen.getByRole('navigation', { name: 'Main mobile' }));
    expect(mobile.getByRole('link', { name: /My Tasks/ })).toHaveAttribute('aria-current', 'page');
  });

  it('shows the current person and lets them switch using only the keyboard', async () => {
    const user = userEvent.setup();
    renderShell('/calendar');
    expect(screen.getByText('Rahul')).toBeInTheDocument();
    const switchButton = screen.getByRole('button', { name: 'Not you? Switch' });
    switchButton.focus();
    await user.keyboard('{Enter}');
    expect(window.sessionStorage.getItem(PERSON_STORAGE_KEY)).toBeNull();
    expect(screen.queryByText('Calendar page')).not.toBeInTheDocument();
  });
});
