import MainLayout from './(main)/layout';
import PageNotFound from '@/components/PageNotFound';

// For addresses that match no page at all, which render outside the main layout.
export default function NotFound() {
  return (
    <MainLayout>
      <PageNotFound />
    </MainLayout>
  );
}
