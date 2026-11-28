import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../services/apiClient';
import { createMeeting } from '../../services/meetingsApi';
import { renderWithProviders } from '../../test/renderWithProviders';
import CreateMeetingModal from './CreateMeetingModal';

vi.mock('../../services/meetingsApi', () => ({ createMeeting: vi.fn() }));

function renderModal(props = {}) {
  const onCreated = vi.fn();
  const onClose = vi.fn();
  renderWithProviders(
    <CreateMeetingModal
      initialDate="2026-09-10"
      onCreated={onCreated}
      onClose={onClose}
      {...props}
    />,
    { person: 'Sheba' },
  );
  return { onCreated, onClose };
}

const attendeeTags = () =>
  within(screen.getByRole('list', { name: 'Attendees added' }))
    .getAllByRole('listitem')
    .map((item) => item.textContent.replace('×', '').trim());

describe('CreateMeetingModal', () => {
  beforeEach(() => {
    createMeeting.mockClear();
  });

  it('pre-fills the selected date and the current person as an attendee', () => {
    renderModal();
    expect(screen.getByLabelText('Date')).toHaveValue('2026-09-10');
    expect(attendeeTags()).toEqual(['Sheba']);
  });

  it('adds attendees and ignores duplicates regardless of case or spaces', async () => {
    const user = userEvent.setup();
    renderModal();
    const input = screen.getByPlaceholderText('Add a name');
    await user.type(input, 'Rahul{Enter}');
    await user.type(input, '  rahul {Enter}');
    await user.type(input, 'SHEBA{Enter}');
    await user.type(input, 'John');
    await user.click(screen.getByRole('button', { name: 'Add' }));
    expect(attendeeTags()).toEqual(['Sheba', 'Rahul', 'John']);
  });

  it('removes an attendee tag', async () => {
    const user = userEvent.setup();
    renderModal();
    await user.click(screen.getByRole('button', { name: 'Remove Sheba' }));
    expect(screen.queryByRole('list', { name: 'Attendees added' })).not.toBeInTheDocument();
    expect(screen.getByText('No attendees yet.')).toBeInTheDocument();
  });

  it('shows hints instead of submitting when title or date is missing', async () => {
    const user = userEvent.setup();
    renderModal({ initialDate: '' });
    await user.click(screen.getByRole('button', { name: 'Create Meeting' }));
    expect(screen.getByText('Meeting title is required.')).toBeInTheDocument();
    expect(screen.getByText('Date is required.')).toBeInTheDocument();
    expect(createMeeting).not.toHaveBeenCalled();
  });

  it('maps server validation details onto the fields', async () => {
    const user = userEvent.setup();
    createMeeting.mockRejectedValue(
      new ApiError({
        status: 422,
        code: 'VALIDATION_ERROR',
        message: 'Some fields are invalid.',
        details: [
          { field: 'title', message: 'Title must be at most 120 characters.' },
          { field: 'attendees.1', message: 'Name is required.' },
        ],
      }),
    );
    renderModal();
    await user.type(screen.getByLabelText('Meeting title'), 'Sync');
    await user.click(screen.getByRole('button', { name: 'Create Meeting' }));
    expect(await screen.findByText('Title must be at most 120 characters.')).toBeInTheDocument();
    expect(screen.getByText('Name is required.')).toBeInTheDocument();
  });

  it('creates the meeting and hands it to onCreated', async () => {
    const user = userEvent.setup();
    const meeting = { id: 'M007', title: 'Project Discussion' };
    createMeeting.mockResolvedValue(meeting);
    const { onCreated } = renderModal();
    await user.type(screen.getByLabelText('Meeting title'), '  Project Discussion ');
    await user.type(screen.getByPlaceholderText('Add a name'), 'Rahul{Enter}');
    await user.click(screen.getByRole('button', { name: 'Create Meeting' }));
    await waitFor(() => expect(onCreated).toHaveBeenCalledWith(meeting));
    expect(createMeeting).toHaveBeenCalledWith({
      title: 'Project Discussion',
      date: '2026-09-10',
      attendees: ['Sheba', 'Rahul'],
    });
  });

  it('closes on Cancel', async () => {
    const user = userEvent.setup();
    const { onClose } = renderModal();
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onClose).toHaveBeenCalled();
  });
});
