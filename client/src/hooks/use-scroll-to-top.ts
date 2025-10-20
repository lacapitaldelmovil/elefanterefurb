import { useEffect } from 'react';
import { useLocation } from 'wouter';

/**
 * Hook that scrolls to the top of the page when the component mounts
 * or when specified dependencies change
 */
export function useScrollToTop(dependencies: any[] = []) {
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, dependencies);
}

/**
 * Hook that scrolls to the top of the page whenever the route changes
 */
export function useScrollToTopOnRouteChange() {
  const [location] = useLocation();
  
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [location]);
}
