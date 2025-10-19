import { useState, useEffect, useRef, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search, X, TrendingUp, Smartphone, HardDrive, Palette, Star, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { SearchSuggestion } from "@shared/schema";

interface EnhancedSearchBarProps {
  value: string;
  onChange: (value: string) => void;
  onSearch: (query: string) => void;
  onSuggestionClick?: (suggestion: SearchSuggestion) => void;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
  showPopular?: boolean;
}

export function EnhancedSearchBar({
  value,
  onChange,
  onSearch,
  onSuggestionClick,
  placeholder = "Buscar iPhone, modelo, almacenamiento...",
  className,
  disabled = false,
  showPopular = true
}: EnhancedSearchBarProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const [debouncedValue, setDebouncedValue] = useState(value);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  
  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedValue(value);
    }, 300);

    return () => clearTimeout(timer);
  }, [value]);

  // Load recent searches from localStorage
  useEffect(() => {
    const stored = localStorage.getItem('recentSearches');
    if (stored) {
      try {
        setRecentSearches(JSON.parse(stored));
      } catch {
        // Ignore errors
      }
    }
  }, []);

  // Get search suggestions
  const { data: suggestions = [], isLoading: suggestionsLoading } = useQuery<SearchSuggestion[]>({
    queryKey: ["/api/search/suggestions", debouncedValue],
    enabled: debouncedValue.length >= 2,
  });

  // Get popular search terms
  const { data: popularTerms = [] } = useQuery<Array<{ term: string; count: number }>>({
    queryKey: ["/api/search/popular"],
    enabled: showPopular,
  });

  const addToRecentSearches = useCallback((query: string) => {
    if (!query.trim()) return;
    
    const updated = [query, ...recentSearches.filter(s => s !== query)].slice(0, 5);
    setRecentSearches(updated);
    localStorage.setItem('recentSearches', JSON.stringify(updated));
  }, [recentSearches]);

  const handleSearch = useCallback((query: string) => {
    if (query.trim()) {
      addToRecentSearches(query.trim());
      onSearch(query.trim());
      setIsOpen(false);
      inputRef.current?.blur();
    }
  }, [onSearch, addToRecentSearches]);

  const handleSuggestionClick = useCallback((suggestion: SearchSuggestion) => {
    onChange(suggestion.value);
    addToRecentSearches(suggestion.value);
    
    if (onSuggestionClick) {
      onSuggestionClick(suggestion);
    } else {
      onSearch(suggestion.value);
    }
    
    setIsOpen(false);
    inputRef.current?.blur();
  }, [onChange, onSearch, onSuggestionClick, addToRecentSearches]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    onChange(newValue);
    setIsOpen(true);
    setSelectedIndex(-1);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isOpen) {
      if (e.key === 'ArrowDown') {
        setIsOpen(true);
        setSelectedIndex(0);
        e.preventDefault();
      }
      return;
    }

    const canShowRecent = value.length < 2;
    const recentItems = canShowRecent ? recentSearches : [];
    const popularItems = canShowRecent ? popularTerms.slice(0, 5) : [];
    const totalItems = suggestions.length + recentItems.length + popularItems.length;

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        if (totalItems === 0) {
          return;
        }
        setSelectedIndex(prev => (prev < totalItems - 1 ? prev + 1 : prev));
        break;
      case 'ArrowUp':
        e.preventDefault();
        setSelectedIndex(prev => (prev > 0 ? prev - 1 : -1));
        break;
      case 'Enter':
        e.preventDefault();
        if (selectedIndex >= 0 && selectedIndex < totalItems) {
          if (selectedIndex < suggestions.length) {
            const suggestion = suggestions[selectedIndex];
            handleSuggestionClick(suggestion);
          } else if (selectedIndex < suggestions.length + recentItems.length) {
            const recentTerm = recentItems[selectedIndex - suggestions.length];
            handleSearch(recentTerm);
          } else {
            const popularTerm = popularItems[selectedIndex - suggestions.length - recentItems.length];
            handleSearch(popularTerm.term);
          }
        } else {
          handleSearch(value);
        }
        break;
      case 'Escape':
        setIsOpen(false);
        setSelectedIndex(-1);
        inputRef.current?.blur();
        break;
    }
  };

  const clearSearch = () => {
    onChange('');
    setIsOpen(false);
    inputRef.current?.focus();
  };

  const clearRecentSearches = () => {
    setRecentSearches([]);
    localStorage.removeItem('recentSearches');
  };

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node) &&
        !inputRef.current?.contains(event.target as Node)
      ) {
        setIsOpen(false);
        setSelectedIndex(-1);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const getSuggestionIcon = (type: SearchSuggestion['type']) => {
    switch (type) {
      case 'model':
        return <Smartphone className="w-4 h-4 text-blue-500" />;
      case 'storage':
        return <HardDrive className="w-4 h-4 text-green-500" />;
      case 'color':
        return <Palette className="w-4 h-4 text-purple-500" />;
      case 'condition':
        return <Star className="w-4 h-4 text-yellow-500" />;
      case 'product':
        return <Smartphone className="w-4 h-4 text-gray-500" />;
      default:
        return <Search className="w-4 h-4 text-gray-400" />;
    }
  };

  const highlightMatch = (text: string, query: string) => {
    if (!query.trim()) return text;
    
    const regex = new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
    const parts = text.split(regex);
    
    return parts.map((part, index) =>
      regex.test(part) ? (
        <mark key={index} className="bg-yellow-200 text-yellow-900 font-medium">
          {part}
        </mark>
      ) : (
        part
      )
    );
  };

  const showDropdown = isOpen && (
    suggestions.length > 0 || 
    (value.length < 2 && (recentSearches.length > 0 || popularTerms.length > 0))
  );

  return (
    <div className={cn("relative w-full", className)}>
      {/* Search Input */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
        <Input
          ref={inputRef}
          type="text"
          placeholder={placeholder}
          value={value}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          onFocus={() => setIsOpen(true)}
          disabled={disabled}
          className="pl-10 pr-10 py-3 text-sm w-full"
          data-testid="enhanced-search-input"
        />
        {value && (
          <Button
            variant="ghost"
            size="sm"
            onClick={clearSearch}
            className="absolute right-2 top-1/2 transform -translate-y-1/2 h-6 w-6 p-0 hover:bg-muted"
            data-testid="clear-search-button"
          >
            <X className="w-4 h-4" />
          </Button>
        )}
      </div>

      {/* Suggestions Dropdown */}
      {showDropdown && (
        <Card 
          ref={dropdownRef}
          className="absolute top-full left-0 right-0 z-50 mt-1 max-h-96 overflow-y-auto border shadow-lg bg-background"
          data-testid="search-suggestions-dropdown"
        >
          <CardContent className="p-0">
            {/* Loading State */}
            {suggestionsLoading && value.length >= 2 && (
              <div className="p-3 text-sm text-muted-foreground text-center">
                Buscando sugerencias...
              </div>
            )}

            {/* Search Suggestions */}
            {suggestions.length > 0 && (
              <div>
                <div className="px-3 py-2 text-xs font-medium text-muted-foreground bg-muted/50">
                  Sugerencias
                </div>
                {suggestions.map((suggestion, index) => (
                  <button
                    key={`suggestion-${index}`}
                    onClick={() => handleSuggestionClick(suggestion)}
                    className={cn(
                      "w-full flex items-center gap-3 px-3 py-2 text-left hover:bg-muted/50 transition-colors",
                      selectedIndex === index && "bg-muted"
                    )}
                    data-testid={`search-suggestion-${suggestion.type}-${index}`}
                  >
                    {getSuggestionIcon(suggestion.type)}
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium">
                        {highlightMatch(suggestion.value, value)}
                      </div>
                      {suggestion.category && (
                        <div className="text-xs text-muted-foreground">
                          {suggestion.category}
                        </div>
                      )}
                    </div>
                    {suggestion.count && (
                      <Badge variant="secondary" className="text-xs">
                        {suggestion.count}
                      </Badge>
                    )}
                  </button>
                ))}
              </div>
            )}

            {/* Recent Searches */}
            {value.length < 2 && recentSearches.length > 0 && (
              <div>
                <Separator />
                <div className="flex items-center justify-between px-3 py-2">
                  <span className="text-xs font-medium text-muted-foreground">
                    Búsquedas recientes
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={clearRecentSearches}
                    className="h-6 text-xs"
                    data-testid="clear-recent-searches"
                  >
                    Limpiar
                  </Button>
                </div>
                {recentSearches.map((term, index) => (
                  <button
                    key={`recent-${index}`}
                    onClick={() => handleSearch(term)}
                    className={cn(
                      "w-full flex items-center gap-3 px-3 py-2 text-left hover:bg-muted/50 transition-colors",
                      selectedIndex === suggestions.length + index && "bg-muted"
                    )}
                    data-testid={`recent-search-${index}`}
                  >
                    <Clock className="w-4 h-4 text-gray-400" />
                    <span className="text-sm">{term}</span>
                  </button>
                ))}
              </div>
            )}

            {/* Popular Searches */}
            {value.length < 2 && popularTerms.length > 0 && showPopular && (
              <div>
                <Separator />
                <div className="px-3 py-2 text-xs font-medium text-muted-foreground bg-muted/50">
                  Búsquedas populares
                </div>
                {popularTerms.slice(0, 5).map((term, index) => (
                  <button
                    key={`popular-${index}`}
                    onClick={() => handleSearch(term.term)}
                    className={cn(
                      "w-full flex items-center gap-3 px-3 py-2 text-left hover:bg-muted/50 transition-colors",
                      selectedIndex === suggestions.length + recentSearches.length + index && "bg-muted"
                    )}
                    data-testid={`popular-search-${index}`}
                  >
                    <TrendingUp className="w-4 h-4 text-orange-500" />
                    <div className="flex-1">
                      <span className="text-sm">{term.term}</span>
                    </div>
                    <Badge variant="outline" className="text-xs">
                      {term.count}
                    </Badge>
                  </button>
                ))}
              </div>
            )}

            {/* No Results */}
            {value.length >= 2 && suggestions.length === 0 && !suggestionsLoading && (
              <div className="p-4 text-center text-sm text-muted-foreground">
                <Search className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p>No se encontraron sugerencias</p>
                <p className="text-xs mt-1">Intenta con otras palabras clave</p>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}