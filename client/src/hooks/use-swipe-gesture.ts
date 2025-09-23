import { useRef, useCallback, useEffect } from 'react';

interface TouchInfo {
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  deltaX: number;
  deltaY: number;
}

interface SwipeConfig {
  minDistance?: number;
  maxTime?: number;
  minVelocity?: number;
  onSwipeLeft?: (touchInfo: TouchInfo) => void;
  onSwipeRight?: (touchInfo: TouchInfo) => void;
  onSwipeUp?: (touchInfo: TouchInfo) => void;
  onSwipeDown?: (touchInfo: TouchInfo) => void;
  preventDefault?: boolean;
}

interface TouchPoint {
  x: number;
  y: number;
  time: number;
}

export function useSwipeGesture<T extends HTMLElement = HTMLElement>(config: SwipeConfig = {}) {
  const {
    minDistance = 50,
    maxTime = 1000,
    minVelocity = 0.1,
    onSwipeLeft,
    onSwipeRight,
    onSwipeUp,
    onSwipeDown,
    preventDefault = true,
  } = config;

  const startTouch = useRef<TouchPoint | null>(null);
  const isSwipingRef = useRef(false);
  const elementRef = useRef<T>(null);

  const handleTouchStart = useCallback((event: TouchEvent) => {
    if (event.touches.length !== 1) return;
    
    const touch = event.touches[0];
    startTouch.current = {
      x: touch.clientX,
      y: touch.clientY,
      time: Date.now(),
    };
    isSwipingRef.current = false;
  }, []);

  const handleTouchMove = useCallback((event: TouchEvent) => {
    if (!startTouch.current || event.touches.length !== 1) return;

    const touch = event.touches[0];
    const deltaX = touch.clientX - startTouch.current.x;
    const deltaY = touch.clientY - startTouch.current.y;
    const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);

    // If movement exceeds minimum distance, we're potentially swiping
    if (distance > minDistance && !isSwipingRef.current) {
      isSwipingRef.current = true;
      
      // Axis-aware preventDefault: only prevent default for intended gesture direction
      if (preventDefault) {
        const absX = Math.abs(deltaX);
        const absY = Math.abs(deltaY);
        
        // Determine if this is a horizontal or vertical gesture
        const isHorizontalGesture = absX > absY;
        const isVerticalGesture = absY > absX;
        
        // Only preventDefault if we have gesture handlers for the dominant axis
        const shouldPreventHorizontal = isHorizontalGesture && (onSwipeLeft || onSwipeRight);
        const shouldPreventVertical = isVerticalGesture && (onSwipeUp || onSwipeDown);
        
        if (shouldPreventHorizontal || shouldPreventVertical) {
          event.preventDefault();
        }
      }
    }
  }, [minDistance, preventDefault, onSwipeLeft, onSwipeRight, onSwipeUp, onSwipeDown]);

  const handleTouchEnd = useCallback((event: TouchEvent) => {
    if (!startTouch.current) return;

    const touch = event.changedTouches[0];
    const endTime = Date.now();
    const deltaTime = endTime - startTouch.current.time;
    const deltaX = touch.clientX - startTouch.current.x;
    const deltaY = touch.clientY - startTouch.current.y;
    
    // Capture start position before resetting
    const startX = startTouch.current.x;
    const startY = startTouch.current.y;

    // Reset values
    startTouch.current = null;
    isSwipingRef.current = false;

    // Check if swipe meets time requirement
    if (deltaTime > maxTime) return;

    // Calculate distance and velocity
    const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);
    const velocity = distance / deltaTime;

    // Check if swipe meets minimum requirements
    if (distance < minDistance || velocity < minVelocity) return;

    // Determine swipe direction based on the larger delta
    const absX = Math.abs(deltaX);
    const absY = Math.abs(deltaY);

    const touchInfo: TouchInfo = {
      startX,
      startY,
      endX: touch.clientX,
      endY: touch.clientY,
      deltaX,
      deltaY,
    };

    if (absX > absY) {
      // Horizontal swipe
      if (deltaX > 0 && onSwipeRight) {
        onSwipeRight(touchInfo);
      } else if (deltaX < 0 && onSwipeLeft) {
        onSwipeLeft(touchInfo);
      }
    } else {
      // Vertical swipe
      if (deltaY > 0 && onSwipeDown) {
        onSwipeDown(touchInfo);
      } else if (deltaY < 0 && onSwipeUp) {
        onSwipeUp(touchInfo);
      }
    }
  }, [maxTime, minDistance, minVelocity, onSwipeLeft, onSwipeRight, onSwipeUp, onSwipeDown]);

  useEffect(() => {
    const element = elementRef.current;
    if (!element) return;

    // Use passive listeners for performance, except when we need to preventDefault
    const options = { passive: !preventDefault };
    const moveOptions = { passive: false }; // Move needs to be non-passive for preventDefault

    element.addEventListener('touchstart', handleTouchStart, options);
    element.addEventListener('touchmove', handleTouchMove, moveOptions);
    element.addEventListener('touchend', handleTouchEnd, options);

    return () => {
      element.removeEventListener('touchstart', handleTouchStart);
      element.removeEventListener('touchmove', handleTouchMove);
      element.removeEventListener('touchend', handleTouchEnd);
    };
  }, [handleTouchStart, handleTouchMove, handleTouchEnd, preventDefault]);

  return {
    ref: elementRef,
    isSwiping: isSwipingRef.current,
  };
}