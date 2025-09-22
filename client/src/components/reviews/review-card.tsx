import { Review } from "@shared/schema";
import { Star, Check, ThumbsUp, ThumbsDown } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface ReviewCardProps {
  review: Review;
  showVoting?: boolean;
}

export default function ReviewCard({ review, showVoting = true }: ReviewCardProps) {
  const [isVoting, setIsVoting] = useState(false);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  // Get current user vote for this review
  const { data: userVote } = useQuery<{ isHelpful: boolean } | null>({
    queryKey: ['/api/reviews', review.id, 'vote'],
    enabled: showVoting,
    retry: false,
  });

  // Vote mutation
  const voteMutation = useMutation({
    mutationFn: async (isHelpful: boolean) => {
      return apiRequest(`/api/reviews/${review.id}/vote`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isHelpful }),
      });
    },
    onSuccess: () => {
      // Invalidate user vote query to refresh
      queryClient.invalidateQueries({ queryKey: ['/api/reviews', review.id, 'vote'] });
      // Invalidate reviews list to update vote counts
      queryClient.invalidateQueries({ queryKey: ['/api/reviews'] });
      toast({
        title: "¡Voto registrado!",
        description: "Gracias por tu feedback sobre esta reseña.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error al votar",
        description: error.message || "No se pudo registrar tu voto. Inténtalo de nuevo.",
        variant: "destructive",
      });
    },
    onSettled: () => {
      setIsVoting(false);
    },
  });

  const handleVote = async (isHelpful: boolean) => {
    if (isVoting) return;
    setIsVoting(true);
    voteMutation.mutate(isHelpful);
  };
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
        <div className="space-y-3">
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

          {/* Voting Section */}
          {showVoting && (
            <div className="flex items-center justify-between pt-2 border-t border-border">
              <div className="flex items-center space-x-4">
                <Button
                  variant={userVote?.isHelpful === true ? "default" : "ghost"}
                  size="sm"
                  className="h-8 px-3"
                  onClick={() => handleVote(true)}
                  disabled={isVoting}
                  data-testid={`button-helpful-${review.id}`}
                >
                  <ThumbsUp className="w-4 h-4 mr-1" />
                  <span className="text-sm">Útil</span>
                  {(review.helpfulVotes || 0) > 0 && (
                    <span className="ml-1 text-xs opacity-75">({review.helpfulVotes || 0})</span>
                  )}
                </Button>
                
                <Button
                  variant={userVote?.isHelpful === false ? "default" : "ghost"}
                  size="sm"
                  className="h-8 px-3"
                  onClick={() => handleVote(false)}
                  disabled={isVoting}
                  data-testid={`button-unhelpful-${review.id}`}
                >
                  <ThumbsDown className="w-4 h-4 mr-1" />
                  <span className="text-sm">No útil</span>
                  {((review.totalVotes || 0) - (review.helpfulVotes || 0)) > 0 && (
                    <span className="ml-1 text-xs opacity-75">({(review.totalVotes || 0) - (review.helpfulVotes || 0)})</span>
                  )}
                </Button>
              </div>
              
              {(review.totalVotes || 0) > 0 && (
                <p className="text-xs text-muted-foreground" data-testid={`text-votes-${review.id}`}>
                  {review.totalVotes || 0} {(review.totalVotes || 0) === 1 ? 'voto' : 'votos'}
                </p>
              )}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
