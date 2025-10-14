import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useRegion } from "@/hooks/use-region";
import { regions, type Region } from "@/lib/i18n";
import { Globe } from "lucide-react";

export function RegionSwitcher() {
  const { region, setRegion } = useRegion();
  const currentRegion = regions[region];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm" className="gap-2">
          <Globe className="h-4 w-4" />
          <span className="hidden sm:inline">{currentRegion.flag} {currentRegion.name}</span>
          <span className="sm:hidden">{currentRegion.flag}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        {(Object.keys(regions) as Region[]).map((regionKey) => {
          const regionData = regions[regionKey];
          const isSelected = region === regionKey;
          
          return (
            <DropdownMenuItem
              key={regionKey}
              onClick={() => setRegion(regionKey)}
              className={isSelected ? "bg-primary/10" : ""}
            >
              <div className="flex items-start gap-3 w-full">
                <span className="text-2xl">{regionData.flag}</span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-medium">{regionData.name}</p>
                    {isSelected && (
                      <span className="text-xs text-primary">✓</span>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {regionData.currency} • IVA {regionData.taxRate}%
                  </p>
                </div>
              </div>
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
