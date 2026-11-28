import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../services/apiClient';
import TaskForm from './TaskForm';

const ATTENDEES = ['Sheba', 'Rahul', 'John'];

describe('TaskForm', () => {
  it('offers only the meeting attendees as assignees', () => {
    render(<TaskForm attendees={ATTENDEES} onSubmit={vi.fn()} />);
    const options = within(screen.getByLabelText('Assign to')).getAllByRole('option');
    expect(options.map((option) => option.textContent)).toEqual(ATTENDEES);
  });

  it('requires a title', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<TaskForm attendees={ATTENDEES} onSubmit={onSubmit} />);
    await user.click(screen.getByRole('button', { name: 'Add Task' }));
    expect(screen.getByText('Task title is required.')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('submits a new task and clears the title', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue({});
    render(<TaskForm attendees={ATTENDEES} onSubmit={onSubmit} />);
    await user.type(screen.getByLabelText('Task title'), '  Prepare presentation ');
    await user.selectOptions(screen.getByLabelText('Assign to'), 'Rahul');
    await user.click(screen.getByRole('button', { name: 'Add Task' }));
    expect(onSubmit).toHaveBeenCalledWith({ title: 'Prepare presentation', assignee: 'Rahul' });
    await waitFor(() => expect(screen.getByLabelText('Task title')).toHaveValue(''));
  });

  it('pre-fills edit mode and sends only changed fields', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue({});
    render(
      <TaskForm
        mode="edit"
        attendees={ATTENDEES}
        initialTitle="Prepare presentation"
        initialAssignee="Rahul"
        onSubmit={onSubmit}
        onCancel={vi.fn()}
      />,
    );
    expect(screen.getByLabelText('Task title')).toHaveValue('Prepare presentation');
    expect(screen.getByLabelText('Assign to')).toHaveValue('Rahul');
    await user.selectOptions(screen.getByLabelText('Assign to'), 'John');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(onSubmit).toHaveBeenCalledWith({ assignee: 'John' });
  });

  it('closes without a request when nothing changed in edit mode', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    const onCancel = vi.fn();
    render(
      <TaskForm
        mode="edit"
        attendees={ATTENDEES}
        initialTitle="Task"
        initialAssignee="Rahul"
        onSubmit={onSubmit}
        onCancel={onCancel}
      />,
    );
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(onCancel).toHaveBeenCalled();
  });

  it('shows server validation errors inline and passes other errors on', async () => {
    const user = userEvent.setup();
    const onError = vi.fn();
    const onSubmit = vi
      .fn()
      .mockRejectedValueOnce(
        new ApiError({
          status: 422,
          code: 'ASSIGNEE_NOT_ATTENDEE',
          message: 'Not an attendee',
          details: [{ field: 'assignee', message: 'Must be one of: Sheba, Rahul, John' }],
        }),
      )
      .mockRejectedValueOnce(
        new ApiError({ status: 403, code: 'NOT_MEETING_CREATOR', message: 'Creator only' }),
      );
    render(<TaskForm attendees={ATTENDEES} onSubmit={onSubmit} onError={onError} />);
    await user.type(screen.getByLabelText('Task title'), 'Prepare');
    await user.click(screen.getByRole('button', { name: 'Add Task' }));
    expect(await screen.findByText('Must be one of: Sheba, Rahul, John')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Add Task' }));
    await waitFor(() => expect(onError).toHaveBeenCalledWith(expect.any(ApiError)));
  });

  it('explains that a meeting without attendees cannot have tasks', () => {
    render(<TaskForm attendees={[]} onSubmit={vi.fn()} />);
    expect(screen.getByText(/no attendees/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Add Task' })).not.toBeInTheDocument();
  });
});
