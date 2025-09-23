import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { 
  Package, 
  Search, 
  Truck, 
  Clock, 
  CheckCircle, 
  MapPin, 
  Calendar, 
  Phone, 
  Mail,
  ArrowRight,
  AlertCircle
} from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription } from "@/components/ui/alert";

// Form schema for tracking lookup
const trackingFormSchema = z.object({
  trackingNumber: z.string().min(1, "Número de seguimiento requerido"),
});

type TrackingFormData = z.infer<typeof trackingFormSchema>;

// Progress status mapping
const getStatusProgress = (status: string) => {
  switch (status) {
    case 'pending': return { progress: 10, step: 1, label: 'Pedido Realizado' };
    case 'paid': return { progress: 25, step: 2, label: 'Pago Confirmado' };
    case 'processing': return { progress: 40, step: 3, label: 'Preparando Envío' };
    case 'shipped': return { progress: 70, step: 4, label: 'En Tránsito' };
    case 'out_for_delivery': return { progress: 90, step: 5, label: 'En Reparto' };
    case 'delivered': return { progress: 100, step: 6, label: 'Entregado' };
    case 'cancelled': return { progress: 0, step: 0, label: 'Cancelado' };
    default: return { progress: 0, step: 0, label: 'Desconocido' };
  }
};

const getStatusBadgeVariant = (status: string) => {
  switch (status) {
    case 'delivered': return 'default' as const;
    case 'shipped': 
    case 'out_for_delivery': return 'secondary' as const;
    case 'processing': return 'secondary' as const;
    case 'cancelled': return 'destructive' as const;
    default: return 'outline' as const;
  }
};

const getStatusText = (status: string) => {
  switch (status) {
    case 'pending': return 'Pendiente';
    case 'paid': return 'Pagado';
    case 'processing': return 'Procesando';
    case 'shipped': return 'Enviado';
    case 'out_for_delivery': return 'En Reparto';
    case 'delivered': return 'Entregado';
    case 'cancelled': return 'Cancelado';
    default: return status;
  }
};

const OrderProgressIndicator = ({ status, statusHistory }: { status: string, statusHistory: any[] }) => {
  const { progress, step } = getStatusProgress(status);
  
  const steps = [
    { id: 1, title: 'Pedido Realizado', icon: Package },
    { id: 2, title: 'Pago Confirmado', icon: CheckCircle },
    { id: 3, title: 'Preparando Envío', icon: Package },
    { id: 4, title: 'En Tránsito', icon: Truck },
    { id: 5, title: 'En Reparto', icon: MapPin },
    { id: 6, title: 'Entregado', icon: CheckCircle },
  ];

  if (status === 'cancelled') {
    return (
      <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-6" data-testid="progress-cancelled">
        <div className="flex items-center gap-2 text-destructive">
          <AlertCircle className="w-5 h-5" />
          <span className="font-medium">Pedido Cancelado</span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="progress-indicator">
      {/* Progress Bar */}
      <div className="space-y-2">
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Progreso del Pedido</span>
          <span className="font-medium">{progress}%</span>
        </div>
        <Progress value={progress} className="h-2" />
      </div>

      {/* Step Indicators */}
      <div className="relative">
        <div className="flex justify-between">
          {steps.map((stepInfo, index) => {
            const Icon = stepInfo.icon;
            const isCompleted = stepInfo.id <= step;
            const isCurrent = stepInfo.id === step;
            
            return (
              <div key={stepInfo.id} className="flex flex-col items-center space-y-2" data-testid={`step-${stepInfo.id}`}>
                <div className={`
                  w-10 h-10 rounded-full flex items-center justify-center border-2
                  ${isCompleted 
                    ? 'bg-primary text-primary-foreground border-primary' 
                    : isCurrent 
                    ? 'bg-primary/10 text-primary border-primary' 
                    : 'bg-muted text-muted-foreground border-muted'
                  }
                `}>
                  <Icon className="w-5 h-5" />
                </div>
                <div className="text-center">
                  <div className={`text-xs font-medium ${
                    isCompleted || isCurrent ? 'text-foreground' : 'text-muted-foreground'
                  }`}>
                    {stepInfo.title}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        
        {/* Connection Line */}
        <div className="absolute top-5 left-5 right-5 h-0.5 bg-muted -z-10">
          <div 
            className="h-full bg-primary transition-all duration-500"
            style={{ width: `${Math.max(0, (step - 1) / (steps.length - 1) * 100)}%` }}
          />
        </div>
      </div>
    </div>
  );
};

const StatusTimeline = ({ statusHistory }: { statusHistory: any[] }) => {
  if (!statusHistory || statusHistory.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground" data-testid="timeline-empty">
        <Clock className="w-8 h-8 mx-auto mb-2 opacity-50" />
        <p>Sin historial de estados disponible</p>
      </div>
    );
  }

  return (
    <div className="space-y-4" data-testid="status-timeline">
      {statusHistory.map((entry, index) => (
        <div key={entry.id || index} className="flex gap-4" data-testid={`timeline-entry-${index}`}>
          <div className="flex flex-col items-center">
            <div className="w-3 h-3 bg-primary rounded-full" />
            {index < statusHistory.length - 1 && (
              <div className="w-0.5 h-12 bg-border mt-2" />
            )}
          </div>
          <div className="flex-1 pb-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">{getStatusText(entry.status)}</p>
                {entry.statusMessage && (
                  <p className="text-sm text-muted-foreground mt-1">
                    {entry.statusMessage}
                  </p>
                )}
                {entry.location && (
                  <div className="flex items-center gap-1 mt-1 text-sm text-muted-foreground">
                    <MapPin className="w-3 h-3" />
                    <span>{entry.location}</span>
                  </div>
                )}
              </div>
              <div className="text-right text-sm text-muted-foreground">
                <div>{new Date(entry.timestamp).toLocaleDateString('es-ES')}</div>
                <div>{new Date(entry.timestamp).toLocaleTimeString('es-ES', { 
                  hour: '2-digit', 
                  minute: '2-digit' 
                })}</div>
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

export default function OrderTrackingPage() {
  const [trackingData, setTrackingData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const form = useForm<TrackingFormData>({
    resolver: zodResolver(trackingFormSchema),
    defaultValues: {
      trackingNumber: "",
    },
  });

  const handleTrackOrder = async (data: TrackingFormData) => {
    setIsLoading(true);
    setError(null);
    setTrackingData(null);

    try {
      const response = await fetch(`/api/orders/track/${data.trackingNumber}`);
      
      if (!response.ok) {
        if (response.status === 404) {
          throw new Error("No se encontró ningún pedido con este número de seguimiento");
        }
        throw new Error("Error al buscar el pedido");
      }

      const data_response = await response.json();
      setTrackingData(data_response);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error desconocido");
    } finally {
      setIsLoading(false);
    }
  };

  const calculateDeliveryCountdown = (estimatedDate: string) => {
    if (!estimatedDate) return null;
    
    const now = new Date();
    const estimated = new Date(estimatedDate);
    const diffTime = estimated.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays < 0) return "Fecha estimada pasada";
    if (diffDays === 0) return "Llegada estimada hoy";
    if (diffDays === 1) return "Llegada estimada mañana";
    return `Llegada estimada en ${diffDays} días`;
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-foreground flex items-center justify-center gap-3" data-testid="text-tracking-title">
            <Truck className="w-8 h-8" />
            Seguimiento de Pedido
          </h1>
          <p className="text-muted-foreground mt-2" data-testid="text-tracking-subtitle">
            Ingresa tu número de seguimiento para ver el estado de tu pedido
          </p>
        </div>

        {/* Tracking Form */}
        <Card className="mb-8" data-testid="card-tracking-form">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Search className="w-5 h-5" />
              Buscar Pedido
            </CardTitle>
            <CardDescription>
              Ingresa el número de seguimiento que recibiste por email
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(handleTrackOrder)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="trackingNumber"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Número de Seguimiento</FormLabel>
                      <FormControl>
                        <div className="flex gap-2">
                          <Input 
                            placeholder="Ej: ES1234567890" 
                            {...field} 
                            data-testid="input-tracking-number"
                            className="flex-1"
                          />
                          <Button 
                            type="submit" 
                            disabled={isLoading}
                            data-testid="button-track-order"
                          >
                            {isLoading ? (
                              <>
                                <Clock className="w-4 h-4 mr-2 animate-spin" />
                                Buscando...
                              </>
                            ) : (
                              <>
                                <Search className="w-4 h-4 mr-2" />
                                Buscar
                              </>
                            )}
                          </Button>
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </form>
            </Form>
          </CardContent>
        </Card>

        {/* Error Message */}
        {error && (
          <Alert variant="destructive" className="mb-8" data-testid="alert-error">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* Tracking Results */}
        {trackingData && (
          <div className="space-y-8">
            {/* Order Summary */}
            <Card data-testid="card-order-summary">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <Package className="w-5 h-5" />
                      Pedido #{trackingData.order.id}
                    </CardTitle>
                    <CardDescription className="flex items-center gap-2 mt-2">
                      <Calendar className="w-4 h-4" />
                      Realizado el {new Date(trackingData.order.createdAt).toLocaleDateString('es-ES', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                      })}
                    </CardDescription>
                  </div>
                  <Badge 
                    variant={getStatusBadgeVariant(trackingData.order.status)} 
                    className="text-sm"
                    data-testid="badge-order-status"
                  >
                    {getStatusText(trackingData.order.status)}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <h4 className="font-medium mb-2">Información del Pedido</h4>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Cliente:</span>
                        <span>{trackingData.order.customerName || 'N/A'}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Total:</span>
                        <span className="font-medium">€{trackingData.order.total}</span>
                      </div>
                    </div>
                  </div>
                  
                  {trackingData.tracking.trackingNumber && (
                    <div>
                      <h4 className="font-medium mb-2">Información de Envío</h4>
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Transportista:</span>
                          <span>{trackingData.tracking.carrier || 'N/A'}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Número de seguimiento:</span>
                          <span className="font-mono text-xs bg-muted px-2 py-1 rounded">
                            {trackingData.tracking.trackingNumber}
                          </span>
                        </div>
                        {trackingData.tracking.estimatedDeliveryDate && (
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Entrega estimada:</span>
                            <span>{calculateDeliveryCountdown(trackingData.tracking.estimatedDeliveryDate)}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Progress Indicator */}
            <Card data-testid="card-progress">
              <CardHeader>
                <CardTitle>Estado del Pedido</CardTitle>
                <CardDescription>
                  Seguimiento en tiempo real del progreso de tu pedido
                </CardDescription>
              </CardHeader>
              <CardContent>
                <OrderProgressIndicator 
                  status={trackingData.order.status} 
                  statusHistory={trackingData.statusHistory}
                />
              </CardContent>
            </Card>

            {/* Status Timeline */}
            <Card data-testid="card-timeline">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Clock className="w-5 h-5" />
                  Historial de Estados
                </CardTitle>
                <CardDescription>
                  Cronología detallada de todas las actualizaciones
                </CardDescription>
              </CardHeader>
              <CardContent>
                <StatusTimeline statusHistory={trackingData.statusHistory} />
              </CardContent>
            </Card>

            {/* Support Contact */}
            <Card data-testid="card-support">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Phone className="w-5 h-5" />
                  ¿Necesitas Ayuda?
                </CardTitle>
                <CardDescription>
                  Si tienes preguntas sobre tu pedido, no dudes en contactarnos
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex flex-col sm:flex-row gap-4">
                  <Button variant="outline" className="flex-1" data-testid="button-contact-email">
                    <Mail className="w-4 h-4 mr-2" />
                    Enviar Email
                  </Button>
                  <Button variant="outline" className="flex-1" data-testid="button-contact-phone">
                    <Phone className="w-4 h-4 mr-2" />
                    Llamar al Soporte
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}