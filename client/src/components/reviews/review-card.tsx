import { Review } from "@shared/schema";
import { Star, Check } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface ReviewCardProps {
  review: Review;
}

export default function ReviewCard({ review }: ReviewCardProps) {
  const formatDate = (date: Date | string | null) => {
    if (!date) return "fecha no disponible";
    
    // Convert to Date object if it's a string
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    
    // Check if it's a valid date
    if (!(dateObj instanceof Date) || isNaN(dateObj.getTime())) {
      return "fecha no disponible";
    }
    
    const now = new Date();
    const diff = now.getTime() - dateObj.getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    
    if (days === 0) return "hoy";
    if (days === 1) return "ayer";
    if (days < 7) return `hace ${days} días`;
    if (days < 30) return `hace ${Math.floor(days / 7)} semanas`;
    return `hace ${Math.floor(days / 30)} meses`;
  };

  return (
    <Card className="shadow-lg" data-testid={`review-card-${review.id}`}>
      <CardContent className="p-6">
        {/* Stars */}
        <div className="flex items-center space-x-1 mb-4">
          {Array.from({ length: 5 }, (_, i) => (
            <Star
              key={i}
              className={`w-4 h-4 ${
                i < review.rating ? "text-yellow-400 fill-current" : "text-gray-300"
              }`}
            />
          ))}
        </div>
        
        {/* Comment */}
        <p className="text-foreground mb-4" data-testid={`text-review-comment-${review.id}`}>
          {review.comment}
        </p>
        
        {/* Footer */}
        <div className="flex items-center justify-between">
          <div>
            <p className="font-semibold text-foreground" data-testid={`text-reviewer-name-${review.id}`}>
              {review.customerName}
            </p>
            <p className="text-sm text-muted-foreground" data-testid={`text-review-date-${review.id}`}>
              {formatDate(review.createdAt)}
            </p>
          </div>
          {review.verified && (
            <Badge variant="secondary" className="flex items-center space-x-1">
              <Check className="w-3 h-3" />
              <span>Verificado</span>
            </Badge>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
