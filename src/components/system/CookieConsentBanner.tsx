import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';

const CONSENT_KEY = 'cookie_consent_v1';

export const CookieConsentBanner = () => {
  const [visible, setVisible] = useState(false);
  const barRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const hasConsent = localStorage.getItem(CONSENT_KEY);
    if (!hasConsent) setVisible(true);
  }, []);

  // The bar is fixed to the bottom edge, so on a narrow screen it would sit on
  // top of the last card. Reserve exactly its height at the end of the document
  // while it is showing, and put the page back the way it was when it closes.
  useEffect(() => {
    if (!visible) return;
    const bar = barRef.current;
    if (!bar) return;
    const previous = document.body.style.paddingBottom;
    const apply = () => {
      document.body.style.paddingBottom = `${bar.offsetHeight}px`;
    };
    apply();
    const observer = new ResizeObserver(apply);
    observer.observe(bar);
    return () => {
      observer.disconnect();
      document.body.style.paddingBottom = previous;
    };
  }, [visible]);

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
    <div ref={barRef} className="fixed bottom-0 left-0 right-0 z-50 border-t bg-background/95 backdrop-blur px-3 py-2">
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
