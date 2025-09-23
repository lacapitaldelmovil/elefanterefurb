import { useComparisonStore } from "@/lib/comparison-store";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { GitCompareArrows } from "lucide-react";
import { cn } from "@/lib/utils";
import ComparisonDrawer from "./comparison-drawer";

interface ComparisonBadgeProps {
  variant?: "header" | "floating";
  className?: string;
}

export default function ComparisonBadge({ variant = "header", className }: ComparisonBadgeProps) {
  const { getComparisonCount, setDrawerOpen } = useComparisonStore();
  const count = getComparisonCount();

  if (count === 0) {
    return null;
  }

  const handleClick = () => {
    setDrawerOpen(true);
  };

  if (variant === "floating") {
    return (
      <ComparisonDrawer>
        <div 
          className={cn(
            "fixed bottom-6 right-6 z-50 md:bottom-8 md:right-8",
            className
          )}
        >
          <Button
            size="lg"
            className="rounded-full shadow-lg hover:shadow-xl transition-all duration-300 bg-blue-600 hover:bg-blue-700 text-white relative"
            onClick={handleClick}
            data-testid="floating-comparison-badge"
          >
            <GitCompareArrows className="w-5 h-5 mr-2" />
            Comparar ({count})
            {count > 0 && (
              <Badge 
                variant="secondary" 
                className="absolute -top-2 -right-2 h-6 w-6 flex items-center justify-center p-0 bg-red-500 text-white border-2 border-white"
              >
                {count}
              </Badge>
            )}
          </Button>
        </div>
      </ComparisonDrawer>
    );
  }

  return (
    <ComparisonDrawer>
      <Button
        variant="ghost"
        size="sm"
        className={cn(
          "relative h-9 px-2 hover:bg-accent/50 transition-colors",
          className
        )}
        onClick={handleClick}
        data-testid="header-comparison-badge"
      >
        <GitCompareArrows className="w-4 h-4 mr-1" />
        <span className="hidden sm:inline text-sm">Comparar</span>
        {count > 0 && (
          <Badge 
            variant="secondary" 
            className="ml-1 h-5 w-5 flex items-center justify-center p-0 bg-blue-600 text-white text-xs"
          >
            {count}
          </Badge>
        )}
      </Button>
    </ComparisonDrawer>
  );
}