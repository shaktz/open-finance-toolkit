import { Link } from 'react-router';
import { usePageTitle } from '../app/usePageTitle';

export function NotFound() {
  usePageTitle('Page not found');
  return (
    <>
      <h1 className="text-4xl font-semibold">Page not found</h1>
      <p className="mt-4">
        Check the address, or{' '}
        <Link to="/" className="link">
          see all the tools
        </Link>
        .
      </p>
    </>
  );
}
