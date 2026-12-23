import React, { useEffect } from 'react';
import { Link, isRouteErrorResponse, useNavigate, useRouteError } from 'react-router-dom';
import { AlertTriangle, RotateCcw, Home, ShieldX } from 'lucide-react';

export default function RouteErrorBoundary() {
  const error = useRouteError();
  const navigate = useNavigate();

  useEffect(() => {
    if (import.meta.env.DEV && error) {
    //   console.error('[RouteErrorBoundary]', error);
    }
  }, [error]);

  let status = 500;
  let title = 'Something went wrong';
  let message = 'Unable to load this page right now. Please try again.';

  if (isRouteErrorResponse(error)) {
    status = error.status;
    if (status === 403) {
      title = 'Unauthorized Access';
      message = 'Not allowed: you do not have permission to view this resource.';
    } else if (status === 404) {
      title = 'Page Not Found';
      message = 'The requested page is unavailable.';
    } else {
      title = 'Request Failed';
      message = 'Could not complete your request. Please try again.';
    }
  } else if (error instanceof Error) {
    const isChunkError =
      /Loading chunk|Importing a module script failed|Failed to fetch dynamically imported module/i.test(
        error.message
      );
    if (isChunkError) {
      status = 503;
      title = 'Update Available';
      message = 'A newer version is ready. Reload to continue.';
    }
  }

  const isForbidden = status === 403;

  return (
    <div className="mx-auto flex min-h-[65vh] max-w-xl items-center justify-center px-4 py-12">
      <div className="w-full rounded-3xl border border-error/30 bg-base-100 p-8 text-center shadow-sm">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-error/15 text-error">
          {isForbidden ? <ShieldX className="h-7 w-7" /> : <AlertTriangle className="h-7 w-7" />}
        </div>

        <p className="text-[11px] font-bold uppercase tracking-widest text-error">
          {status} · {isForbidden ? 'Not Allowed' : 'Error'}
        </p>
        <h1 className="mt-1 text-2xl font-bold">{title}</h1>
        <p className="mt-2 text-sm text-base-content/70">{message}</p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="btn btn-primary btn-sm gap-1.5 rounded-xl"
          >
            <RotateCcw className="h-4 w-4" />
            Reload
          </button>
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="btn btn-ghost btn-sm rounded-xl border border-base-300"
          >
            Go Back
          </button>
          <Link to="/" className="btn btn-ghost btn-sm gap-1.5 rounded-xl border border-base-300">
            <Home className="h-4 w-4" />
            Home
          </Link>
        </div>
      </div>
    </div>
  );
}
