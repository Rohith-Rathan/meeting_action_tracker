import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { listMeetings } from '../../services/meetingsApi';
import { renderWithProviders } from '../../test/renderWithProviders';
import PreviousMeetingsPage from './PreviousMeetingsPage';

vi.mock('../../services/meetingsApi', () => ({ listMeetings: vi.fn() }));

const MEETINGS = [
  {
    id: 'M001',
    title: 'Project Discussion',
    date: '2026-09-10',
    created_by: 'Sheba',
    attendees: ['Sheba', 'Rahul', 'John'],
    task_count: 3,
    is_creator: true,
  },
  {
    id: 'M002',
    title: 'Sprint Planning',
    date: '2026-09-07',
    created_by: 'Rahul',
    attendees: ['Sheba', 'Rahul'],
    task_count: 1,
    is_creator: false,
  },
];

function renderPage() {
  return renderWithProviders(<PreviousMeetingsPage />, {
    route: '/previous',
    path: '/previous',
  });
}

describe('PreviousMeetingsPage', () => {
  beforeEach(() => {
    listMeetings.mockReset();
  });

  it('lists every visible meeting with title, date and task count', async () => {
    listMeetings.mockResolvedValue(MEETINGS);
    renderPage();
    const rows = await screen.findAllByRole('link');
    expect(rows).toHaveLength(2);
    expect(within(rows[0]).getByText('Project Discussion')).toBeInTheDocument();
    expect(within(rows[0]).getByText(/10 September 2026/)).toBeInTheDocument();
    expect(within(rows[0]).getByText('3 tasks')).toBeInTheDocument();
    expect(within(rows[1]).getByText('1 task')).toBeInTheDocument();
    expect(listMeetings).toHaveBeenCalledWith();
  });

  it('opens a meeting when its row is selected', async () => {
    const user = userEvent.setup();
    listMeetings.mockResolvedValue(MEETINGS);
    renderPage();
    await user.click(await screen.findByRole('link', { name: /Sprint Planning/ }));
    expect(screen.getByTestId('location')).toHaveTextContent('/meetings/M002');
  });

  it('shows an empty state when there are no meetings', async () => {
    listMeetings.mockResolvedValue([]);
    renderPage();
    expect(await screen.findByText('No meetings yet.')).toBeInTheDocument();
  });

  it('renders user-entered titles as plain text, never as HTML (FR-041)', async () => {
    listMeetings.mockResolvedValue([
      { ...MEETINGS[0], title: '<b>x</b><img src=x onerror="alert(1)">' },
    ]);
    const { container } = renderPage();
    expect(await screen.findByText('<b>x</b><img src=x onerror="alert(1)">')).toBeInTheDocument();
    expect(container.querySelector('b')).toBeNull();
    expect(container.querySelector('img')).toBeNull();
  });
});
