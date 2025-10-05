import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Check, Smartphone, Shield, RefreshCw, Headphones } from "lucide-react";
import { useSEO } from "@/hooks/use-seo";
import type { RentingPlan } from "@shared/schema";

export default function Renting() {
  useSEO({
    title: "Renting de iPhones | ElefanteRefurb",
    description: "Alquila el último iPhone con nuestra modalidad de renting flexible. Cambio de dispositivo, seguro incluido y sin permanencia.",
    keywords: "renting iphone, alquiler iphone, suscripción iphone, iphone mensual",
  });

  const { data: plans, isLoading } = useQuery<RentingPlan[]>({
    queryKey: ["/api/renting/plans"],
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4" />
          <p className="text-muted-foreground">Cargando planes...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/20">
      {/* Hero Section */}
      <div className="bg-primary text-primary-foreground">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">
          <div className="text-center">
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold mb-4 sm:mb-6" data-testid="text-renting-title">
              Renting de iPhones
            </h1>
            <p className="text-lg sm:text-xl md:text-2xl mb-6 sm:mb-8 text-primary-foreground/90 max-w-3xl mx-auto">
              Disfruta del último iPhone con total flexibilidad. Paga mensualmente y cambia de dispositivo cuando quieras.
            </p>
          </div>
        </div>
      </div>

      {/* Benefits Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8 mb-12 sm:mb-16">
          <div className="text-center">
            <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
              <Smartphone className="w-8 h-8 text-primary" />
            </div>
            <h3 className="font-semibold text-lg mb-2">Dispositivo Premium</h3>
            <p className="text-sm text-muted-foreground">
              iPhones reacondicionados en perfecto estado, revisados y garantizados
            </p>
          </div>

          <div className="text-center">
            <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
              <RefreshCw className="w-8 h-8 text-primary" />
            </div>
            <h3 className="font-semibold text-lg mb-2">Cambio Flexible</h3>
            <p className="text-sm text-muted-foreground">
              Cambia a un modelo más nuevo cada 12 meses sin coste adicional
            </p>
          </div>

          <div className="text-center">
            <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
              <Shield className="w-8 h-8 text-primary" />
            </div>
            <h3 className="font-semibold text-lg mb-2">Seguro Incluido</h3>
            <p className="text-sm text-muted-foreground">
              Protección completa contra daños accidentales y averías
            </p>
          </div>

          <div className="text-center">
            <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
              <Headphones className="w-8 h-8 text-primary" />
            </div>
            <h3 className="font-semibold text-lg mb-2">Soporte Prioritario</h3>
            <p className="text-sm text-muted-foreground">
              Atención técnica preferente y asistencia inmediata
            </p>
          </div>
        </div>

        {/* Pricing Plans */}
        <div className="mb-12">
          <h2 className="text-2xl sm:text-3xl font-bold text-center mb-8 sm:mb-12">Planes disponibles</h2>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
            {plans?.map((plan, index) => (
              <Card 
                key={plan.id} 
                className={`relative overflow-hidden transition-transform hover:scale-105 ${index === 0 ? 'border-primary shadow-lg' : ''}`}
                data-testid={`card-plan-${plan.id}`}
              >
                {index === 0 && (
                  <div className="absolute top-0 right-0 bg-primary text-primary-foreground px-3 py-1 text-xs font-semibold">
                    MÁS POPULAR
                  </div>
                )}
                
                <CardHeader>
                  <CardTitle className="text-2xl" data-testid={`text-plan-name-${plan.id}`}>
                    {plan.name}
                  </CardTitle>
                  <CardDescription>{plan.description}</CardDescription>
                </CardHeader>

                <CardContent className="space-y-6">
                  <div className="border-t border-b border-border py-4">
                    <div className="text-4xl font-bold text-primary" data-testid={`text-plan-price-${plan.id}`}>
                      €{plan.priceMonthly}
                      <span className="text-base font-normal text-muted-foreground">/mes</span>
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">
                      Mínimo {plan.minimumMonths} meses
                    </p>
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-start gap-2">
                      <Badge variant="secondary" className={`condition-${plan.condition.toLowerCase()}`}>
                        Grado {plan.condition}
                      </Badge>
                      <span className="text-sm">
                        {plan.storage} • {plan.color}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-3">
                    {Array.isArray(plan.features) && plan.features.map((feature: string, idx: number) => (
                      <div key={idx} className="flex items-start space-x-2">
                        <Check className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
                        <span className="text-sm">{feature}</span>
                      </div>
                    ))}
                  </div>

                  <Button 
                    className="w-full" 
                    variant={index === 0 ? "default" : "outline"}
                    data-testid={`button-subscribe-${plan.id}`}
                  >
                    Suscribirme ahora
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* FAQ Section */}
        <div className="max-w-3xl mx-auto mt-12 sm:mt-16 lg:mt-20">
          <h2 className="text-2xl sm:text-3xl font-bold text-center mb-8 sm:mb-12">Preguntas frecuentes</h2>
          
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">¿Cómo funciona el renting?</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  Eliges el iPhone que quieres, pagas una cuota mensual fija y lo disfrutas con todas las ventajas incluidas. 
                  Después del periodo mínimo de 6 meses, puedes cambiar a un modelo más nuevo, continuar con el mismo o devolverlo.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">¿Qué incluye el seguro?</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  Cobertura completa contra roturas de pantalla, daños por líquidos, fallos técnicos y averías. 
                  Con franquicia reducida y reparación o sustitución en 24-48 horas.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">¿Puedo cambiar de modelo?</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  Sí, cada 12 meses puedes actualizar a un modelo más reciente sin coste adicional. 
                  Solo devuelves tu iPhone actual en buen estado y recibes el nuevo.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">¿Hay permanencia?</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  El periodo mínimo es de 6 meses. Después, puedes cancelar cuando quieras con un preaviso de 30 días.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
