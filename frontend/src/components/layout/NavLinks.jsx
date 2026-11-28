import { NavLink } from 'react-router-dom';

/** Exactly three destinations (FR-037). No admin, reports, analytics, or dashboard pages. */
export const NAV_ITEMS = [
  { to: '/calendar', label: 'Calendar', icon: '📅' },
  { to: '/my-tasks', label: 'My Tasks', icon: '✓' },
  { to: '/previous', label: 'Previous Meetings', shortLabel: 'Previous', icon: '🕘' },
];

export default function NavLinks({ className, linkClassName, activeClassName, compact = false }) {
  return (
    <ul className={className}>
      {NAV_ITEMS.map((item) => (
        <li key={item.to}>
          <NavLink
            to={item.to}
            className={({ isActive }) =>
              [linkClassName, isActive ? activeClassName : ''].filter(Boolean).join(' ')
            }
          >
            {compact && (
              <span aria-hidden="true" data-icon>
                {item.icon}
              </span>
            )}
            <span>{compact ? (item.shortLabel ?? item.label) : item.label}</span>
          </NavLink>
        </li>
      ))}
    </ul>
  );
}
