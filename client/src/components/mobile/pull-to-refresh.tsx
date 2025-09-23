import { ReactNode, forwardRef, TouchEvent } from 'react';
import { RotateCcw, ArrowDown, Loader2, Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { usePullToRefresh, PullToRefreshOptions } from '@/hooks/use-pull-to-refresh';

interface PullToRefreshProps extends Omit<PullToRefreshOptions, 'onRefresh'> {
  children: ReactNode;
  onRefresh: () => Promise<void>;
  className?: string;
  refreshIconColor?: string;
  disabled?: boolean;
}

export const PullToRefresh = forwardRef<HTMLDivElement, PullToRefreshProps>(
  ({ children, onRefresh, className, refreshIconColor = "text-primary", disabled = false, ...options }, ref) => {
    const { pullDistance, isRefreshing, canRefresh, pullToRefreshProps } = usePullToRefresh({
      onRefresh,
      enabled: !disabled,
      ...options,
    });

    // Calculate visual states based on pull distance and threshold
    const threshold = options.threshold || 60;
    const pullProgress = Math.min(pullDistance / threshold, 1);
    const showIndicator = pullDistance > 10; // Show indicator after minimal pull
    
    // Icon rotation based on pull progress
    const iconRotation = canRefresh ? 180 : pullProgress * 180;
    const iconScale = Math.min(0.8 + (pullProgress * 0.4), 1.2);
    const iconOpacity = Math.min(0.3 + (pullProgress * 0.7), 1);

    // Determine which icon to show
    const getIcon = () => {
      if (isRefreshing) {
        return <Loader2 className="w-5 h-5 animate-spin" />;
      }
      if (canRefresh) {
        return <RotateCcw className="w-5 h-5" />;
      }
      return <ArrowDown className="w-5 h-5" />;
    };

    // Accessibility announcements
    const getAriaLabel = () => {
      if (isRefreshing) return "Refreshing content";
      if (canRefresh) return "Release to refresh";
      if (pullDistance > 0) return "Pull down to refresh";
      return "";
    };

    return (
      <div 
        ref={ref}
        className={cn("relative overflow-hidden", className)}
        {...pullToRefreshProps}
        role="region"
        aria-label="Pull to refresh"
        data-testid="pull-to-refresh-container"
      >
        {/* Pull-to-refresh indicator */}
        <div
          className={cn(
            "absolute top-0 left-0 right-0 flex items-center justify-center transition-all duration-200 ease-out z-10",
            showIndicator ? "opacity-100" : "opacity-0"
          )}
          style={{
            height: Math.max(pullDistance, 0),
            transform: `translateY(${Math.max(pullDistance - threshold, -threshold)}px)`,
          }}
          aria-live="polite"
          aria-label={getAriaLabel()}
          data-testid="pull-refresh-indicator"
        >
          <div
            className={cn(
              "flex flex-col items-center justify-center p-2 rounded-full transition-all duration-200",
              refreshIconColor,
              canRefresh && "bg-background/80 backdrop-blur-sm shadow-lg",
              isRefreshing && "bg-background/90 backdrop-blur-sm shadow-lg"
            )}
            style={{
              transform: `scale(${iconScale}) rotate(${iconRotation}deg)`,
              opacity: iconOpacity,
            }}
            data-testid="pull-refresh-icon"
          >
            {getIcon()}
          </div>
          
          {/* Status text */}
          {(canRefresh || isRefreshing) && (
            <div 
              className="absolute top-full mt-2 text-xs font-medium text-center text-muted-foreground whitespace-nowrap"
              data-testid="pull-refresh-status"
            >
              {isRefreshing ? "Refreshing..." : "Release to refresh"}
            </div>
          )}
        </div>

        {/* Content area */}
        <div
          className="relative"
          style={{
            transform: pullDistance > 0 ? `translateY(${Math.min(pullDistance, threshold * 1.2)}px)` : undefined,
            transition: pullDistance === 0 && !isRefreshing ? 'transform 0.3s cubic-bezier(0.25, 0.46, 0.45, 0.94)' : undefined,
          }}
          data-testid="pull-refresh-content"
        >
          {children}
        </div>

        {/* Loading overlay for accessibility */}
        {isRefreshing && (
          <div 
            className="sr-only" 
            aria-live="assertive"
            data-testid="pull-refresh-announcement"
          >
            Content is being refreshed
          </div>
        )}
      </div>
    );
  }
);

PullToRefresh.displayName = 'PullToRefresh';

// Alternative refresh button for non-touch users or accessibility
interface RefreshButtonProps {
  onRefresh: () => Promise<void>;
  isRefreshing?: boolean;
  className?: string;
  label?: string;
}

export function RefreshButton({ 
  onRefresh, 
  isRefreshing = false, 
  className,
  label = "Refresh content"
}: RefreshButtonProps) {
  return (
    <button
      onClick={onRefresh}
      disabled={isRefreshing}
      className={cn(
        "inline-flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-md",
        "bg-background border border-border hover:bg-muted/50",
        "disabled:opacity-50 disabled:cursor-not-allowed",
        "focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2",
        className
      )}
      aria-label={label}
      data-testid="button-refresh-alternative"
    >
      {isRefreshing ? (
        <Loader2 className="w-4 h-4 animate-spin" />
      ) : (
        <RotateCcw className="w-4 h-4" />
      )}
      <span className="hidden sm:inline">
        {isRefreshing ? "Refreshing..." : "Refresh"}
      </span>
    </button>
  );
}