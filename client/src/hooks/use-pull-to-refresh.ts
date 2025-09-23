import { useState, useRef, useCallback, useEffect, TouchEvent } from 'react';

export interface PullToRefreshOptions {
  onRefresh: () => Promise<void>;
  threshold?: number; // Distance to trigger refresh (default: 60px)
  resistance?: number; // Drag resistance factor (default: 2.5)
  enabled?: boolean; // Allow disabling
}

interface TouchPoint {
  x: number;
  y: number;
  time: number;
}

export function usePullToRefresh(options: PullToRefreshOptions) {
  const {
    onRefresh,
    threshold = 60,
    resistance = 2.5,
    enabled = true,
  } = options;

  const [pullDistance, setPullDistance] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [canRefresh, setCanRefresh] = useState(false);

  // Performance optimization: Add throttling for state updates
  const pullDistanceRef = useRef(0);
  const lastUpdateRef = useRef(0);
  const animationFrameRef = useRef<number>();

  const startTouch = useRef<TouchPoint | null>(null);
  const isPullingRef = useRef(false);
  const isRefreshingRef = useRef(false);

  // Check if user prefers reduced motion
  const prefersReducedMotion = typeof window !== 'undefined' ? window.matchMedia('(prefers-reduced-motion: reduce)').matches : false;

  // Check if element is at the top of scroll
  const isAtTop = useCallback((element: Element | null): boolean => {
    if (!element) return false;
    
    // Check if it's the body/document or a scrollable element
    if (element === document.body || element === document.documentElement) {
      return window.scrollY === 0;
    }
    
    return element.scrollTop === 0;
  }, []);

  // Get the scrollable parent element
  const getScrollableParent = useCallback((element: Element): Element => {
    if (!element.parentElement) return document.documentElement;
    
    const parent = element.parentElement;
    const style = window.getComputedStyle(parent);
    
    if (style.overflowY === 'auto' || style.overflowY === 'scroll') {
      return parent;
    }
    
    return getScrollableParent(parent);
  }, []);

  const handleTouchStart = useCallback((event: TouchEvent<HTMLElement>) => {
    if (!enabled || event.touches.length !== 1 || isRefreshingRef.current) return;

    const target = event.currentTarget as Element;
    const scrollableParent = getScrollableParent(target);
    
    // Only start pull if we're at the top
    if (!isAtTop(scrollableParent)) return;

    const touch = event.touches[0];
    startTouch.current = {
      x: touch.clientX,
      y: touch.clientY,
      time: Date.now(),
    };
    
    isPullingRef.current = false;
    setCanRefresh(false);
  }, [enabled, isAtTop, getScrollableParent]);

  const handleTouchMove = useCallback((event: TouchEvent<HTMLElement>) => {
    if (!enabled || !startTouch.current || event.touches.length !== 1 || isRefreshingRef.current) return;

    const touch = event.touches[0];
    const deltaY = touch.clientY - startTouch.current.y;
    const deltaX = touch.clientX - startTouch.current.x;
    
    // Only handle downward pulls
    if (deltaY <= 0) {
      if (isPullingRef.current) {
        pullDistanceRef.current = 0;
        // Only update state when necessary
        if (pullDistance !== 0 || canRefresh) {
          setPullDistance(0);
          setCanRefresh(false);
        }
        isPullingRef.current = false;
      }
      return;
    }

    // Check if this is primarily a vertical gesture
    const isVerticalGesture = Math.abs(deltaY) > Math.abs(deltaX);
    if (!isVerticalGesture && !isPullingRef.current) return;

    // Verify we're still at the top when pulling starts
    const target = event.currentTarget as Element;
    const scrollableParent = getScrollableParent(target);
    if (!isAtTop(scrollableParent) && !isPullingRef.current) return;

    // Start pulling
    if (!isPullingRef.current) {
      isPullingRef.current = true;
    }

    // Apply resistance to the pull distance
    const resistedDistance = deltaY / resistance;
    const finalDistance = Math.max(0, resistedDistance);
    
    // Performance optimization: Update refs immediately, throttle state updates
    pullDistanceRef.current = finalDistance;
    
    const newCanRefresh = finalDistance >= threshold;
    const now = Date.now();
    
    // Always update canRefresh state immediately when threshold is crossed
    if (newCanRefresh !== canRefresh) {
      setCanRefresh(newCanRefresh);
    }
    
    // Throttle pullDistance state updates to ~20fps to reduce re-renders
    if (now - lastUpdateRef.current > 50) {
      // Use requestAnimationFrame for smooth updates
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      
      animationFrameRef.current = requestAnimationFrame(() => {
        setPullDistance(pullDistanceRef.current);
        lastUpdateRef.current = now;
      });
    }

    // Prevent scrolling when pulling
    if (isPullingRef.current) {
      event.preventDefault();
    }
  }, [enabled, threshold, resistance, isAtTop, getScrollableParent, canRefresh, pullDistance]);

  const handleTouchEnd = useCallback(async (event: TouchEvent<HTMLElement>) => {
    if (!enabled || !startTouch.current || isRefreshingRef.current) return;

    const shouldTriggerRefresh = canRefresh && isPullingRef.current;
    
    // Reset touch state
    startTouch.current = null;
    isPullingRef.current = false;

    if (shouldTriggerRefresh) {
      // Start refresh
      setIsRefreshing(true);
      isRefreshingRef.current = true;
      setCanRefresh(false);
      // Sync the final state
      setPullDistance(pullDistanceRef.current);
      
      try {
        await onRefresh();
        
        // Brief delay to show completion state if motion is not reduced
        if (!prefersReducedMotion) {
          await new Promise(resolve => setTimeout(resolve, 200));
        }
      } catch (error) {
        console.error('Pull to refresh failed:', error);
      } finally {
        // Reset state
        setIsRefreshing(false);
        isRefreshingRef.current = false;
        pullDistanceRef.current = 0;
        setPullDistance(0);
        // Cancel any pending animation frame
        if (animationFrameRef.current) {
          cancelAnimationFrame(animationFrameRef.current);
        }
      }
    } else {
      // Animate back to 0 if motion is not reduced
      if (!prefersReducedMotion) {
        const startDistance = pullDistance;
        const duration = 200;
        const startTime = Date.now();
        
        const animate = () => {
          const elapsed = Date.now() - startTime;
          const progress = Math.min(elapsed / duration, 1);
          
          // Ease out animation
          const easeOut = 1 - Math.pow(1 - progress, 3);
          const currentDistance = startDistance * (1 - easeOut);
          
          setPullDistance(currentDistance);
          
          if (progress < 1) {
            requestAnimationFrame(animate);
          } else {
            setPullDistance(0);
            setCanRefresh(false);
          }
        };
        
        requestAnimationFrame(animate);
      } else {
        setPullDistance(0);
        setCanRefresh(false);
      }
    }
  }, [enabled, canRefresh, pullDistance, onRefresh, prefersReducedMotion]);

  // Add haptic feedback for supported devices
  const triggerHapticFeedback = useCallback(() => {
    if ('vibrate' in navigator && canRefresh && isPullingRef.current) {
      navigator.vibrate(10); // Light haptic feedback
    }
  }, [canRefresh]);

  // Trigger haptic feedback when threshold is reached
  useEffect(() => {
    if (canRefresh) {
      triggerHapticFeedback();
    }
  }, [canRefresh, triggerHapticFeedback]);

  const pullToRefreshProps = {
    onTouchStart: handleTouchStart,
    onTouchMove: handleTouchMove,
    onTouchEnd: handleTouchEnd,
  };

  return {
    pullDistance,
    isRefreshing,
    canRefresh,
    pullToRefreshProps,
  };
}