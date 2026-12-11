import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';

const CONSENT_KEY = 'cookie_consent_v1';

export const CookieConsentBanner = () => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const hasConsent = localStorage.getItem(CONSENT_KEY);
    if (!hasConsent) setVisible(true);
  }, []);

  if (!visible) return null;

  const accept = () => {
    localStorage.setItem(CONSENT_KEY, JSON.stringify({ acceptedAt: new Date().toISOString(), choice: 'accepted' }));
    setVisible(false);
  };

  const reject = () => {
    localStorage.setItem(CONSENT_KEY, JSON.stringify({ acceptedAt: new Date().toISOString(), choice: 'essential-only' }));
    setVisible(false);
  };

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 border-t bg-background/95 backdrop-blur px-3 py-2">
      <div className="mx-auto max-w-5xl flex items-center justify-between gap-3">
        <p className="text-xs leading-snug text-muted-foreground">
          Essential cookies run the app. Analytics cookies are optional.
        </p>
        <div className="flex shrink-0 gap-2">
          <Button variant="outline" size="sm" className="h-8 px-3 text-xs max-md:min-h-[44px]" onClick={reject}>Essential only</Button>
          <Button size="sm" className="h-8 px-3 text-xs max-md:min-h-[44px]" onClick={accept}>Accept all</Button>
        </div>
      </div>
    </div>
  );
};
