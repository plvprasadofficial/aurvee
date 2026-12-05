import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

export function useScrollToTop() {
  const { pathname, search, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      let observer;
      let timeoutId;

      const scrollToHash = () => {
        let element;
        try {
          element = document.querySelector(hash);
        } catch {
          return false;
        }

        if (!element) return false;
        observer?.disconnect();
        window.clearTimeout(timeoutId);
        element.scrollIntoView({ behavior: 'smooth' });
        return true;
      };

      if (!scrollToHash()) {
        // A hash destination may be inside a lazy-loaded route. Watch for it
        // to mount so direct links such as /#discovery work reliably.
        observer = new MutationObserver(scrollToHash);
        observer.observe(document.body, { childList: true, subtree: true });
        timeoutId = window.setTimeout(() => observer.disconnect(), 5000);
      }

      return () => {
        observer?.disconnect();
        window.clearTimeout(timeoutId);
      };
    }

    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [pathname, search, hash]);
}
