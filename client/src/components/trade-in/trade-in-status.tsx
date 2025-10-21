import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Package, Clock, CheckCircle2, XCircle, Truck, Eye } from "lucide-react";
import type { TradeIn } from "@shared/schema";

const statusConfig = {
  pending: {
    label: "Pendiente",
    color: "bg-yellow-500/10 text-yellow-700 border-yellow-500/20",
    icon: Clock,
  },
  approved: {
    label: "Aprobado",
    color: "bg-green-500/10 text-green-700 border-green-500/20",
    icon: CheckCircle2,
  },
  rejected: {
    label: "Rechazado",
    color: "bg-red-500/10 text-red-700 border-red-500/20",
    icon: XCircle,
  },
  shipped: {
    label: "Enviado",
    color: "bg-blue-500/10 text-blue-700 border-blue-500/20",
    icon: Truck,
  },
  received: {
    label: "Recibido",
    color: "bg-purple-500/10 text-purple-700 border-purple-500/20",
    icon: Package,
  },
  completed: {
    label: "Completado",
    color: "bg-secondary/10 text-secondary border-secondary/20",
    icon: CheckCircle2,
  },
};

export default function TradeInStatus() {
  const { data: tradeIns, isLoading } = useQuery<TradeIn[]>({
    queryKey: ["/api/trade-ins"],
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <Card key={i}>
            <CardContent className="p-6">
              <Skeleton className="h-20 w-full" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (!tradeIns || tradeIns.length === 0) {
    return (
      <Card className="border-dashed">
        <CardContent className="flex flex-col items-center justify-center py-12 space-y-4">
          <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center">
            <Package className="w-8 h-8 text-muted-foreground" />
          </div>
          <div className="text-center space-y-2">
            <h3 className="text-lg font-semibold text-foreground">
              No tienes intercambios registrados
            </h3>
            <p className="text-sm text-muted-foreground max-w-md">
              Una vez que solicites la valoración de tu dispositivo y la aceptes, 
              aparecerá aquí el seguimiento del proceso.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {tradeIns.map((tradeIn) => {
        const status = statusConfig[tradeIn.status as keyof typeof statusConfig] || statusConfig.pending;
        const StatusIcon = status.icon;

        return (
          <Card key={tradeIn.id} className="overflow-hidden hover:shadow-lg transition-shadow">
            <CardHeader className="bg-muted/30 pb-4">
              <div className="flex items-start justify-between">
                <div className="space-y-1">
                  <CardTitle className="text-lg">
                    {tradeIn.deviceModel.replace(/-/g, " ").toUpperCase()}
                  </CardTitle>
                  <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                    <span>{tradeIn.deviceStorage}</span>
                    <span>•</span>
                    <span className="capitalize">{tradeIn.deviceCondition}</span>
                  </div>
                </div>
                <Badge className={`${status.color} border`}>
                  <StatusIcon className="w-3 h-3 mr-1" />
                  {status.label}
                </Badge>
              </div>
            </CardHeader>

            <CardContent className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Valor estimado</p>
                  <p className="text-2xl font-bold text-secondary">
                    €{tradeIn.estimatedValue || "0.00"}
                  </p>
                </div>
                
                {tradeIn.approvedValue && (
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">Valor aprobado</p>
                    <p className="text-2xl font-bold text-green-600">
                      €{tradeIn.approvedValue}
                    </p>
                  </div>
                )}

                <div>
                  <p className="text-sm text-muted-foreground mb-1">Fecha de solicitud</p>
                  <p className="text-sm font-medium text-foreground">
                    {new Date(tradeIn.createdAt || "").toLocaleDateString("es-ES", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    })}
                  </p>
                </div>

                {tradeIn.completedAt && (
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">Fecha de completado</p>
                    <p className="text-sm font-medium text-foreground">
                      {new Date(tradeIn.completedAt).toLocaleDateString("es-ES", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}
                    </p>
                  </div>
                )}
              </div>

              {tradeIn.trackingNumber && (
                <div className="p-3 bg-blue-50 dark:bg-blue-950/20 rounded-lg">
                  <p className="text-sm text-muted-foreground mb-1">Número de seguimiento</p>
                  <p className="text-sm font-mono font-semibold text-blue-700 dark:text-blue-400">
                    {tradeIn.trackingNumber}
                  </p>
                </div>
              )}

              {tradeIn.rejectionReason && (
                <div className="p-3 bg-red-50 dark:bg-red-950/20 rounded-lg">
                  <p className="text-sm text-muted-foreground mb-1">Razón del rechazo</p>
                  <p className="text-sm text-red-700 dark:text-red-400">
                    {tradeIn.rejectionReason}
                  </p>
                </div>
              )}

              {tradeIn.adminNotes && (
                <div className="p-3 bg-muted rounded-lg">
                  <p className="text-sm text-muted-foreground mb-1">Notas del equipo</p>
                  <p className="text-sm text-foreground">
                    {tradeIn.adminNotes}
                  </p>
                </div>
              )}

              <div className="flex gap-2 pt-2">
                <Button variant="outline" size="sm" className="flex-1">
                  <Eye className="w-4 h-4 mr-2" />
                  Ver detalles
                </Button>
                
                {tradeIn.status === "approved" && !tradeIn.trackingNumber && (
                  <Button size="sm" className="flex-1 bg-secondary hover:bg-secondary/90">
                    <Truck className="w-4 h-4 mr-2" />
                    Solicitar envío
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
