import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  LineChart as RechartsLineChart,
  Line,
  BarChart as RechartsBarChart,
  Bar,
  PieChart as RechartsPieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { format, addDays, startOfMonth, endOfMonth, startOfYear, endOfYear } from "date-fns";
import { Calendar as CalendarIcon, TrendingUp, TrendingDown } from "lucide-react";
import { cn } from "@/lib/utils";

// Types for analytics data
export interface KpiData {
  title: string;
  value: string | number;
  change?: string;
  changeType?: 'increase' | 'decrease' | 'neutral';
  icon?: React.ReactNode;
  loading?: boolean;
}

export interface ChartData {
  [key: string]: string | number;
}

export interface DateRange {
  from: Date;
  to: Date;
}

// KpiCard Component
interface KpiCardProps {
  data: KpiData;
  className?: string;
}

export function KpiCard({ data, className }: KpiCardProps) {
  const { title, value, change, changeType, icon, loading } = data;

  if (loading) {
    return (
      <Card className={className} data-testid={`kpi-card-${title.toLowerCase().replace(/\s+/g, '-')}`}>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-4 w-4" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-8 w-20 mb-2" />
          <Skeleton className="h-3 w-32" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={className} data-testid={`kpi-card-${title.toLowerCase().replace(/\s+/g, '-')}`}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        {icon}
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold" data-testid={`kpi-value-${title.toLowerCase().replace(/\s+/g, '-')}`}>
          {value}
        </div>
        {change && (
          <p className="text-xs text-muted-foreground flex items-center">
            {changeType === 'increase' && <TrendingUp className="w-3 h-3 mr-1 text-green-500" />}
            {changeType === 'decrease' && <TrendingDown className="w-3 h-3 mr-1 text-red-500" />}
            {change}
          </p>
        )}
      </CardContent>
    </Card>
  );
}

// DateRangePicker Component
interface DateRangePickerProps {
  dateRange: DateRange;
  onDateRangeChange: (range: DateRange) => void;
  className?: string;
}

export function DateRangePicker({ dateRange, onDateRangeChange, className }: DateRangePickerProps) {
  const [isOpen, setIsOpen] = useState(false);

  const presetRanges = [
    {
      label: "Últimos 7 días",
      range: {
        from: addDays(new Date(), -7),
        to: new Date(),
      },
    },
    {
      label: "Últimos 30 días",
      range: {
        from: addDays(new Date(), -30),
        to: new Date(),
      },
    },
    {
      label: "Últimos 90 días",
      range: {
        from: addDays(new Date(), -90),
        to: new Date(),
      },
    },
    {
      label: "Este mes",
      range: {
        from: startOfMonth(new Date()),
        to: endOfMonth(new Date()),
      },
    },
    {
      label: "Este año",
      range: {
        from: startOfYear(new Date()),
        to: endOfYear(new Date()),
      },
    },
  ];

  return (
    <div className={cn("flex items-center gap-2", className)}>
      <Popover open={isOpen} onOpenChange={setIsOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            size="sm"
            data-testid="button-date-range-picker"
            className={cn(
              "w-[240px] justify-start text-left font-normal",
              !dateRange.from && "text-muted-foreground"
            )}
          >
            <CalendarIcon className="mr-2 h-4 w-4" />
            {dateRange.from ? (
              dateRange.to ? (
                <>
                  {format(dateRange.from, "dd MMM")} - {format(dateRange.to, "dd MMM")}
                </>
              ) : (
                format(dateRange.from, "dd MMM yyyy")
              )
            ) : (
              "Seleccionar fechas"
            )}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <div className="p-3 border-b">
            <Select
              onValueChange={(value) => {
                const preset = presetRanges.find((p) => p.label === value);
                if (preset) {
                  onDateRangeChange(preset.range);
                  setIsOpen(false);
                }
              }}
            >
              <SelectTrigger data-testid="select-date-preset">
                <SelectValue placeholder="Rangos rápidos" />
              </SelectTrigger>
              <SelectContent>
                {presetRanges.map((preset) => (
                  <SelectItem key={preset.label} value={preset.label}>
                    {preset.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Calendar
            mode="range"
            selected={dateRange}
            onSelect={(range) => {
              if (range?.from && range?.to) {
                onDateRangeChange({ from: range.from, to: range.to });
                setIsOpen(false);
              }
            }}
            numberOfMonths={2}
            data-testid="calendar-date-picker"
          />
        </PopoverContent>
      </Popover>
    </div>
  );
}

// LineChart Component
interface LineChartProps {
  data: ChartData[];
  xAxisKey: string;
  yAxisKey: string;
  title?: string;
  description?: string;
  color?: string;
  loading?: boolean;
  height?: number;
  className?: string;
}

export function LineChart({
  data,
  xAxisKey,
  yAxisKey,
  title,
  description,
  color = "#2563eb",
  loading = false,
  height = 300,
  className,
}: LineChartProps) {
  if (loading) {
    return (
      <Card className={className}>
        {(title || description) && (
          <CardHeader>
            {title && <Skeleton className="h-6 w-40" />}
            {description && <Skeleton className="h-4 w-60 mt-2" />}
          </CardHeader>
        )}
        <CardContent>
          <Skeleton className={`w-full`} style={{ height }} />
        </CardContent>
      </Card>
    );
  }

  const chartContent = (
    <ResponsiveContainer width="100%" height={height}>
      <RechartsLineChart data={data} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
        <XAxis
          dataKey={xAxisKey}
          className="text-xs fill-muted-foreground"
          tick={{ fontSize: 12 }}
        />
        <YAxis className="text-xs fill-muted-foreground" tick={{ fontSize: 12 }} />
        <Tooltip
          contentStyle={{
            backgroundColor: "hsl(var(--card))",
            border: "1px solid hsl(var(--border))",
            borderRadius: "6px",
          }}
        />
        <Line
          type="monotone"
          dataKey={yAxisKey}
          stroke={color}
          strokeWidth={2}
          dot={{ r: 4 }}
          activeDot={{ r: 6 }}
        />
      </RechartsLineChart>
    </ResponsiveContainer>
  );

  if (title || description) {
    return (
      <Card className={className}>
        <CardHeader>
          {title && <CardTitle>{title}</CardTitle>}
          {description && <CardDescription>{description}</CardDescription>}
        </CardHeader>
        <CardContent>{chartContent}</CardContent>
      </Card>
    );
  }

  return <div className={className}>{chartContent}</div>;
}

// BarChart Component
interface BarChartProps {
  data: ChartData[];
  xAxisKey: string;
  yAxisKey: string;
  title?: string;
  description?: string;
  color?: string;
  loading?: boolean;
  height?: number;
  className?: string;
}

export function BarChart({
  data,
  xAxisKey,
  yAxisKey,
  title,
  description,
  color = "#2563eb",
  loading = false,
  height = 300,
  className,
}: BarChartProps) {
  if (loading) {
    return (
      <Card className={className}>
        {(title || description) && (
          <CardHeader>
            {title && <Skeleton className="h-6 w-40" />}
            {description && <Skeleton className="h-4 w-60 mt-2" />}
          </CardHeader>
        )}
        <CardContent>
          <Skeleton className={`w-full`} style={{ height }} />
        </CardContent>
      </Card>
    );
  }

  const chartContent = (
    <ResponsiveContainer width="100%" height={height}>
      <RechartsBarChart data={data} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
        <XAxis
          dataKey={xAxisKey}
          className="text-xs fill-muted-foreground"
          tick={{ fontSize: 12 }}
        />
        <YAxis className="text-xs fill-muted-foreground" tick={{ fontSize: 12 }} />
        <Tooltip
          contentStyle={{
            backgroundColor: "hsl(var(--card))",
            border: "1px solid hsl(var(--border))",
            borderRadius: "6px",
          }}
        />
        <Bar dataKey={yAxisKey} fill={color} />
      </RechartsBarChart>
    </ResponsiveContainer>
  );

  if (title || description) {
    return (
      <Card className={className}>
        <CardHeader>
          {title && <CardTitle>{title}</CardTitle>}
          {description && <CardDescription>{description}</CardDescription>}
        </CardHeader>
        <CardContent>{chartContent}</CardContent>
      </Card>
    );
  }

  return <div className={className}>{chartContent}</div>;
}

// PieChart Component
interface PieChartProps {
  data: ChartData[];
  dataKey: string;
  nameKey: string;
  title?: string;
  description?: string;
  colors?: string[];
  loading?: boolean;
  height?: number;
  className?: string;
}

const DEFAULT_COLORS = ["#2563eb", "#7c3aed", "#dc2626", "#ea580c", "#16a34a", "#ca8a04"];

export function PieChart({
  data,
  dataKey,
  nameKey,
  title,
  description,
  colors = DEFAULT_COLORS,
  loading = false,
  height = 300,
  className,
}: PieChartProps) {
  if (loading) {
    return (
      <Card className={className}>
        {(title || description) && (
          <CardHeader>
            {title && <Skeleton className="h-6 w-40" />}
            {description && <Skeleton className="h-4 w-60 mt-2" />}
          </CardHeader>
        )}
        <CardContent>
          <Skeleton className={`w-full`} style={{ height }} />
        </CardContent>
      </Card>
    );
  }

  const chartContent = (
    <ResponsiveContainer width="100%" height={height}>
      <RechartsPieChart>
        <Pie
          data={data}
          cx="50%"
          cy="50%"
          outerRadius={80}
          fill="#8884d8"
          dataKey={dataKey}
          label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
        >
          {data.map((entry, index) => (
            <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />
          ))}
        </Pie>
        <Tooltip
          contentStyle={{
            backgroundColor: "hsl(var(--card))",
            border: "1px solid hsl(var(--border))",
            borderRadius: "6px",
          }}
        />
        <Legend />
      </RechartsPieChart>
    </ResponsiveContainer>
  );

  if (title || description) {
    return (
      <Card className={className}>
        <CardHeader>
          {title && <CardTitle>{title}</CardTitle>}
          {description && <CardDescription>{description}</CardDescription>}
        </CardHeader>
        <CardContent>{chartContent}</CardContent>
      </Card>
    );
  }

  return <div className={className}>{chartContent}</div>;
}

// Analytics data fetching hooks helpers
export interface AnalyticsFilters {
  from?: Date;
  to?: Date;
  interval?: 'day' | 'week' | 'month';
}

// Utility function to convert date range to query parameters
export function dateRangeToQueryParams(filters: AnalyticsFilters): Record<string, string> {
  const params: Record<string, string> = {};
  
  if (filters.from) {
    params.from = filters.from.toISOString();
  }
  
  if (filters.to) {
    params.to = filters.to.toISOString();
  }
  
  if (filters.interval) {
    params.interval = filters.interval;
  }
  
  return params;
}

// CSV Export utility function
export function exportToCSV(data: any[], filename: string) {
  if (!data || data.length === 0) {
    return;
  }

  const headers = Object.keys(data[0]);
  const csvContent = [
    headers.join(','),
    ...data.map(row => 
      headers.map(header => {
        const value = row[header];
        // Handle values with commas, quotes, or newlines
        if (typeof value === 'string' && (value.includes(',') || value.includes('"') || value.includes('\n'))) {
          return `"${value.replace(/"/g, '""')}"`;
        }
        return value;
      }).join(',')
    )
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  
  link.setAttribute('href', url);
  link.setAttribute('download', `${filename}-${format(new Date(), 'yyyy-MM-dd')}.csv`);
  link.style.visibility = 'hidden';
  
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

// Loading state component for analytics sections
export function AnalyticsLoadingState() {
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <Skeleton className="h-8 w-48" />
        <div className="flex items-center gap-4">
          <Skeleton className="h-6 w-32" />
          <Skeleton className="h-8 w-24" />
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-32" />
        ))}
      </div>
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-80" />
        ))}
      </div>
    </div>
  );
}