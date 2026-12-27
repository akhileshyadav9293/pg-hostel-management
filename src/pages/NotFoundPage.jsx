import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';

import { Button } from '@/components/ui/Button';

export function NotFoundPage() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      <p className="text-sm font-semibold text-primary">404</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">Page not found</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        The requested page is not part of this workspace.
      </p>
      <Button asChild className="mt-6">
        <Link to="/">
          <ArrowLeft />
          Back to dashboard
        </Link>
      </Button>
    </div>
  );
}
