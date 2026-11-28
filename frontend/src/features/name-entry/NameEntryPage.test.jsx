import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PERSON_STORAGE_KEY } from '../../context/PersonContext';
import { ApiError } from '../../services/apiClient';
import { getMe } from '../../services/peopleApi';
import { renderWithProviders } from '../../test/renderWithProviders';
import NameEntryPage from './NameEntryPage';

vi.mock('../../services/peopleApi', () => ({ getMe: vi.fn() }));

function renderPage(options = {}) {
  return renderWithProviders(<NameEntryPage />, { person: null, ...options });
}

describe('NameEntryPage', () => {
  beforeEach(() => {
    getMe.mockClear();
  });

  it('tells people no password is needed and has no password or role field', () => {
    renderPage();
    expect(screen.getByText(/No password needed/)).toBeInTheDocument();
    expect(screen.getByLabelText('Your name')).toBeInTheDocument();
    expect(screen.queryByLabelText(/password/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/admin/i)).not.toBeInTheDocument();
  });

  it('requires a non-blank name', async () => {
    const user = userEvent.setup();
    renderPage();
    await user.type(screen.getByLabelText('Your name'), '   ');
    await user.click(screen.getByRole('button', { name: 'Continue' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Please enter your name');
    expect(getMe).not.toHaveBeenCalled();
    expect(screen.queryByTestId('location')).not.toBeInTheDocument();
  });

  it('validates the name with the server, stores it and opens the calendar', async () => {
    const user = userEvent.setup();
    getMe.mockResolvedValue({ name: 'Rahul', key: 'rahul' });
    renderPage();
    await user.type(screen.getByLabelText('Your name'), '  Rahul ');
    await user.click(screen.getByRole('button', { name: 'Continue' }));
    await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent('/calendar'));
    expect(getMe).toHaveBeenCalledWith('Rahul');
    expect(window.sessionStorage.getItem(PERSON_STORAGE_KEY)).toBe('Rahul');
  });

  it('returns to the page the person originally asked for', async () => {
    const user = userEvent.setup();
    getMe.mockResolvedValue({ name: 'John', key: 'john' });
    renderPage({ initialState: { from: '/my-tasks' } });
    await user.click(screen.getByRole('button', { name: /John/ }));
    await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent('/my-tasks'));
  });

  it('shows the server error when the name is rejected', async () => {
    const user = userEvent.setup();
    getMe.mockRejectedValue(
      new ApiError({ status: 0, code: 'NETWORK', message: "Can't reach the server." }),
    );
    renderPage();
    await user.type(screen.getByLabelText('Your name'), 'Sheba');
    await user.click(screen.getByRole('button', { name: 'Continue' }));
    expect(await screen.findByRole('alert')).toHaveTextContent("Can't reach the server.");
    expect(window.sessionStorage.getItem(PERSON_STORAGE_KEY)).toBeNull();
  });
});
