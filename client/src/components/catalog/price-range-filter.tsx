import { useState, useEffect } from "react";
import { Slider } from "@/components/ui/slider";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Euro } from "lucide-react";

interface PriceRangeFilterProps {
  minPrice: number;
  maxPrice: number;
  onPriceChange: (min: number, max: number) => void;
  disabled?: boolean;
}

export function PriceRangeFilter({ 
  minPrice, 
  maxPrice, 
  onPriceChange, 
  disabled = false 
}: PriceRangeFilterProps) {
  const [values, setValues] = useState<[number, number]>([minPrice, maxPrice]);
  const [minInput, setMinInput] = useState(minPrice.toString());
  const [maxInput, setMaxInput] = useState(maxPrice.toString());

  const MIN_PRICE = 50;
  const MAX_PRICE = 1200;

  useEffect(() => {
    setValues([minPrice, maxPrice]);
    setMinInput(minPrice.toString());
    setMaxInput(maxPrice.toString());
  }, [minPrice, maxPrice]);

  const handleSliderChange = (newValues: number[]) => {
    const [min, max] = newValues;
    setValues([min, max]);
    setMinInput(min.toString());
    setMaxInput(max.toString());
    onPriceChange(min, max);
  };

  const handleMinInputChange = (value: string) => {
    setMinInput(value);
    const numValue = parseInt(value) || MIN_PRICE;
    if (numValue >= MIN_PRICE && numValue <= values[1]) {
      setValues([numValue, values[1]]);
      onPriceChange(numValue, values[1]);
    }
  };

  const handleMaxInputChange = (value: string) => {
    setMaxInput(value);
    const numValue = parseInt(value) || MAX_PRICE;
    if (numValue <= MAX_PRICE && numValue >= values[0]) {
      setValues([values[0], numValue]);
      onPriceChange(values[0], numValue);
    }
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('es-ES', {
      style: 'currency',
      currency: 'EUR',
      minimumFractionDigits: 0,
    }).format(price);
  };

  return (
    <Card className={disabled ? "opacity-50" : ""}>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-medium flex items-center gap-2">
          <Euro className="w-4 h-4" />
          Rango de Precio
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Price Range Display */}
        <div className="text-center">
          <span className="text-sm font-medium">
            {formatPrice(values[0])} - {formatPrice(values[1])}
          </span>
        </div>

        {/* Slider */}
        <div className="px-2" data-testid="price-range-slider-container">
          <Slider
            value={values}
            onValueChange={handleSliderChange}
            max={MAX_PRICE}
            min={MIN_PRICE}
            step={25}
            className="w-full"
            disabled={disabled}
            data-testid="slider-price-range-desktop"
          />
        </div>

        {/* Min/Max Labels */}
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>{formatPrice(MIN_PRICE)}</span>
          <span>{formatPrice(MAX_PRICE)}+</span>
        </div>

        {/* Manual Input Fields */}
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <Label htmlFor="min-price" className="text-xs">Mínimo</Label>
            <div className="relative">
              <Euro className="absolute left-2 top-1/2 transform -translate-y-1/2 w-3 h-3 text-muted-foreground" />
              <Input
                id="min-price"
                type="number"
                value={minInput}
                onChange={(e) => handleMinInputChange(e.target.value)}
                min={MIN_PRICE}
                max={values[1]}
                className="pl-7 text-sm"
                disabled={disabled}
                data-testid="input-min-price"
              />
            </div>
          </div>
          <div className="space-y-1">
            <Label htmlFor="max-price" className="text-xs">Máximo</Label>
            <div className="relative">
              <Euro className="absolute left-2 top-1/2 transform -translate-y-1/2 w-3 h-3 text-muted-foreground" />
              <Input
                id="max-price"
                type="number"
                value={maxInput}
                onChange={(e) => handleMaxInputChange(e.target.value)}
                min={values[0]}
                max={MAX_PRICE}
                className="pl-7 text-sm"
                disabled={disabled}
                data-testid="input-max-price"
              />
            </div>
          </div>
        </div>

        {/* Popular Price Ranges */}
        <div className="space-y-2">
          <Label className="text-xs text-muted-foreground">Rangos populares:</Label>
          <div className="flex flex-wrap gap-1">
            {[
              { label: "Económico", min: 100, max: 300 },
              { label: "Medio", min: 300, max: 600 },
              { label: "Premium", min: 600, max: 1000 },
            ].map((range) => (
              <button
                key={range.label}
                onClick={() => handleSliderChange([range.min, range.max])}
                className="px-2 py-1 text-xs bg-muted hover:bg-muted-foreground/20 rounded-md transition-colors"
                disabled={disabled}
                data-testid={`button-price-range-${range.label.toLowerCase()}`}
              >
                {range.label}
              </button>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}