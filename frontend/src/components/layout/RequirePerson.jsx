import { Navigate, useLocation } from 'react-router-dom';
import { usePerson } from '../../context/PersonContext';

/** Sends people without a current name to the name screen, remembering where they were going. */
export default function RequirePerson({ children }) {
  const { personName } = usePerson();
  const location = useLocation();
  if (!personName) {
    return <Navigate to="/" replace state={{ from: `${location.pathname}${location.search}` }} />;
  }
  return children;
}
