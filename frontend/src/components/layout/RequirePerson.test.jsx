import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderWithProviders } from '../../test/renderWithProviders';
import RequirePerson from './RequirePerson';

const guarded = (
  <RequirePerson>
    <p>Secret calendar</p>
  </RequirePerson>
);

describe('RequirePerson', () => {
  it('redirects to the name screen when no person is set', () => {
    renderWithProviders(guarded, { person: null, route: '/calendar', path: '/calendar' });
    expect(screen.queryByText('Secret calendar')).not.toBeInTheDocument();
    expect(screen.getByTestId('location')).toHaveTextContent(/^\/$/);
  });

  it('renders its children when a person is set', () => {
    renderWithProviders(guarded, { person: 'Rahul', route: '/calendar', path: '/calendar' });
    expect(screen.getByText('Secret calendar')).toBeInTheDocument();
  });
});
