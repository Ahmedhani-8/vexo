import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import { resolveQrContext } from '../lib/api';
import { ApiError } from '../lib/api';
import { useRestaurantSession } from '../context/restaurant-session';
import { Card } from '../components/ui/Card';
import { Spinner } from '../components/ui/Spinner';
import { ErrorState } from '../components/ui/ErrorState';
import { Button } from '../components/ui/Button';

export function QrEntryPage(): JSX.Element | null {
  const { token } = useParams();
  const navigate = useNavigate();
  const { setSession } = useRestaurantSession();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      if (! token) {
        setError('Missing QR token.');
        setLoading(false);
        return;
      }

      try {
        const payload = await resolveQrContext(token);
        setSession({
          restaurant: payload.restaurant,
          table: payload.table,
          tableToken: payload.table.qr_token,
          orderType: 'dine_in',
          entryChosen: true,
        });
        navigate(`/r/${payload.restaurant.slug}?table=${payload.table.qr_token}`, { replace: true });
      } catch (loadError) {
        setError(loadError instanceof ApiError ? loadError.message : 'Unable to resolve this QR code.');
        setLoading(false);
      }
    };

    void load();
  }, [navigate, setSession, token]);

  if (loading) {
    return (
      <div className="page-shell flex min-h-screen items-center justify-center">
        <Card className="flex w-full max-w-md flex-col items-center gap-4 px-6 py-10 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-3xl bg-brand-100 text-brand-700">
            <Sparkles size={26} />
          </div>
          <Spinner />
          <p className="text-sm text-ink-600">Resolving restaurant and table...</p>
        </Card>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page-shell flex min-h-screen items-center justify-center">
        <div className="w-full max-w-md">
          <ErrorState title="QR entry unavailable" description={error} onRetry={() => window.location.reload()} />
          <div className="mt-4 text-center">
            <Button variant="secondary" onClick={() => navigate('/')}>Go home</Button>
          </div>
        </div>
      </div>
    );
  }

  return null;
}
