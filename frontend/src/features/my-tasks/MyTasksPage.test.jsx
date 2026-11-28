import { createEvent, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../services/apiClient';
import { listMyTasks, setTaskStatus } from '../../services/tasksApi';
import { renderWithProviders } from '../../test/renderWithProviders';
import MyTasksPage from './MyTasksPage';
import { DRAG_MIME } from './TaskCard';

vi.mock('../../services/tasksApi', () => ({ listMyTasks: vi.fn(), setTaskStatus: vi.fn() }));

const TASKS = [
  {
    id: 'T001',
    title: 'Prepare presentation',
    status: 'todo',
    meeting_id: 'M001',
    meeting_title: 'Project Discussion',
    meeting_date: '2026-09-10',
  },
  {
    id: 'T004',
    title: 'Book meeting room',
    status: 'completed',
    meeting_id: 'M002',
    meeting_title: 'Sprint Planning',
    meeting_date: '2026-09-07',
  },
];

const column = (name) => screen.getByRole('region', { name: new RegExp(`^${name}`, 'i') });
const cardTitles = (name) =>
  within(column(name))
    .queryAllByRole('article')
    .map((card) => card.getAttribute('aria-label'));

async function renderPage() {
  renderWithProviders(<MyTasksPage />, { person: 'Rahul', route: '/my-tasks', path: '/my-tasks' });
  await screen.findByRole('article', { name: 'Prepare presentation' });
}

describe('MyTasksPage', () => {
  beforeEach(() => {
    listMyTasks.mockReset();
    listMyTasks.mockResolvedValue(TASKS.map((task) => ({ ...task })));
    setTaskStatus.mockReset();
  });

  it('shows the person name and puts each task in its status column', async () => {
    await renderPage();
    expect(screen.getByText(/Tasks assigned to Rahul/)).toBeInTheDocument();
    expect(cardTitles('to do')).toEqual(['Prepare presentation']);
    expect(cardTitles('in progress')).toEqual([]);
    expect(cardTitles('completed')).toEqual(['Book meeting room']);
    expect(within(column('in progress')).getByText('No tasks')).toBeInTheDocument();
  });

  it('changes status with the select and keeps the server result', async () => {
    const user = userEvent.setup();
    setTaskStatus.mockResolvedValue({ ...TASKS[0], status: 'in_progress' });
    await renderPage();
    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Status for Prepare presentation' }),
      'in_progress',
    );
    expect(setTaskStatus).toHaveBeenCalledWith('T001', 'in_progress');
    await waitFor(() => expect(cardTitles('in progress')).toEqual(['Prepare presentation']));
    expect(cardTitles('to do')).toEqual([]);
  });

  it('moves a card when it is dropped on another column', async () => {
    setTaskStatus.mockResolvedValue({ ...TASKS[0], status: 'completed' });
    await renderPage();
    const dataTransfer = {
      types: [DRAG_MIME],
      getData: (type) => (type === DRAG_MIME ? 'T001' : ''),
      dropEffect: 'none',
    };
    const target = column('completed');
    const dragOver = createEvent.dragOver(target);
    Object.defineProperty(dragOver, 'dataTransfer', { value: dataTransfer });
    fireEvent(target, dragOver);
    const drop = createEvent.drop(target);
    Object.defineProperty(drop, 'dataTransfer', { value: dataTransfer });
    fireEvent(target, drop);
    expect(setTaskStatus).toHaveBeenCalledWith('T001', 'completed');
    await waitFor(() =>
      expect(cardTitles('completed')).toEqual(['Prepare presentation', 'Book meeting room']),
    );
  });

  it('moves the card back and shows an error when saving fails', async () => {
    const user = userEvent.setup();
    setTaskStatus.mockRejectedValue(
      new ApiError({ status: 0, code: 'NETWORK', message: "Can't reach the server." }),
    );
    await renderPage();
    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Status for Prepare presentation' }),
      'completed',
    );
    expect(await screen.findByText("Can't reach the server.")).toBeInTheDocument();
    expect(cardTitles('to do')).toEqual(['Prepare presentation']);
    expect(cardTitles('completed')).toEqual(['Book meeting room']);
  });

  it('reloads the board when the task no longer exists', async () => {
    const user = userEvent.setup();
    setTaskStatus.mockRejectedValue(
      new ApiError({ status: 404, code: 'TASK_NOT_FOUND', message: 'Gone' }),
    );
    await renderPage();
    listMyTasks.mockResolvedValue([{ ...TASKS[1] }]);
    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Status for Prepare presentation' }),
      'completed',
    );
    expect(await screen.findByText('This task no longer exists.')).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.queryByRole('article', { name: 'Prepare presentation' })).toBeNull(),
    );
    expect(listMyTasks).toHaveBeenCalledTimes(2);
  });

  it('opens the meeting when a card is clicked', async () => {
    const user = userEvent.setup();
    await renderPage();
    await user.click(screen.getByRole('button', { name: /Prepare presentation — open meeting/ }));
    expect(screen.getByTestId('location')).toHaveTextContent('/meetings/M001');
  });

  it('shows an empty board for someone with no tasks', async () => {
    listMyTasks.mockResolvedValue([]);
    renderWithProviders(<MyTasksPage />, {
      person: 'Priya',
      route: '/my-tasks',
      path: '/my-tasks',
    });
    await waitFor(() => expect(screen.getAllByText('No tasks')).toHaveLength(3));
  });
});
