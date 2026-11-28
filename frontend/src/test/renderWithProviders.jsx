import { render } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { PERSON_STORAGE_KEY, PersonProvider } from '../context/PersonContext';
import { ToastProvider } from '../components/ui/Toast';
import { ROUTER_FUTURE } from '../routerConfig';

/** Shows the current location so tests can assert navigation. */
export function LocationProbe() {
  const location = useLocation();
  return <div data-testid="location">{`${location.pathname}${location.search}`}</div>;
}

/**
 * Render `ui` at `path` (route pattern) inside the app's providers.
 * `person` pre-sets the current person's name, as a refresh would.
 */
export function renderWithProviders(
  ui,
  { person = 'Sheba', route = '/', path = '/', initialState, extraRoutes = null } = {},
) {
  const [routePath, query = ''] = route.split('?');
  const routeSearch = query ? `?${query}` : '';
  if (person) window.sessionStorage.setItem(PERSON_STORAGE_KEY, person);
  else window.sessionStorage.removeItem(PERSON_STORAGE_KEY);

  return render(
    <PersonProvider>
      <ToastProvider>
        <MemoryRouter
          initialEntries={[{ pathname: routePath, search: routeSearch, state: initialState }]}
          future={ROUTER_FUTURE}
        >
          <Routes>
            <Route path={path} element={ui} />
            {extraRoutes}
            <Route path="*" element={<LocationProbe />} />
          </Routes>
        </MemoryRouter>
      </ToastProvider>
    </PersonProvider>,
  );
}
