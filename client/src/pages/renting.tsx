import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Check, Smartphone, Shield, RefreshCw, Headphones } from "lucide-react";
import { useSEO } from "@/hooks/use-seo";
import { useScrollToTop } from "@/hooks/use-scroll-to-top";
import { SubscriptionModal } from "@/components/renting/subscription-modal";
import { generateFAQSchema, generateBreadcrumbSchema } from "@/lib/schema-org";
import { SchemaOrg } from "@/components/seo/schema-org";
import type { RentingPlan } from "@shared/schema";

export default function Renting() {
  useScrollToTop();
  const [selectedPlan, setSelectedPlan] = useState<RentingPlan | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  
  useSEO({
    title: "Renting de iPhones | ElefanteRefurb",
    description: "Alquila el último iPhone con nuestra modalidad de renting flexible. Cambio de dispositivo, seguro incluido y sin permanencia.",
    keywords: "renting iphone, alquiler iphone, suscripción iphone, iphone mensual",
  });

  // Schema.org para SEO
  const faqSchema = useMemo(() => {
    return generateFAQSchema([
      {
        question: "¿Cómo funciona el renting de iPhones?",
        answer: "El renting te permite usar un iPhone pagando una cuota mensual fija. Incluye seguro contra daños, actualizaciones periódicas del dispositivo y asistencia técnica. No hay permanencia y puedes cancelar cuando quieras."
      },
      {
        question: "¿Qué incluye la cuota mensual?",
        answer: "La cuota incluye: uso del iPhone seleccionado, seguro contra daños y pérdida, soporte técnico prioritario, derecho a cambiar de modelo cada 12-24 meses (según plan), y mantenimiento del dispositivo."
      },
      {
        question: "¿Puedo cambiar de iPhone durante el contrato?",
        answer: "Sí, dependiendo del plan elegido, puedes cambiar de modelo cada 12 o 24 meses. Los planes Premium permiten actualizaciones más frecuentes."
      },
      {
        question: "¿Hay permanencia mínima?",
        answer: "Nuestros planes tienen una permanencia mínima de 3 meses. Después, puedes cancelar cuando quieras con 30 días de antelación, sin penalizaciones."
      },
      {
        question: "¿Qué pasa si el iPhone se daña?",
        answer: "Todos los planes incluyen seguro contra daños. En caso de rotura o avería, reparamos o reemplazamos el dispositivo sin coste adicional (sujeto a términos del seguro)."
      },
      {
        question: "¿Puedo comprar el iPhone al final del contrato?",
        answer: "Sí, al finalizar el periodo de renting tienes la opción de comprar el dispositivo a un precio residual competitivo, devolverlo, o renovar por un modelo más nuevo."
      }
    ]);
  }, []);

  const breadcrumbSchema = useMemo(() => {
    return generateBreadcrumbSchema([
      { name: 'Inicio', url: window.location.origin },
      { name: 'Renting', url: `${window.location.origin}/renting` }
    ]);
  }, []);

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
      {/* Schema.org JSON-LD */}
      <SchemaOrg schema={faqSchema} />
      <SchemaOrg schema={breadcrumbSchema} />
      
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
          <Card className="border-0 shadow-lg hover:shadow-xl transition-all duration-300 group overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
            <CardContent className="pt-8 pb-6 text-center relative">
              <div className="w-20 h-20 bg-gradient-to-br from-primary to-primary/70 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg group-hover:scale-110 transition-transform duration-300">
                <Smartphone className="w-10 h-10 text-white" />
              </div>
              <h3 className="font-bold text-xl mb-3 group-hover:text-primary transition-colors">Dispositivo Premium</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                iPhones reacondicionados en perfecto estado, completamente revisados y garantizados
              </p>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-lg hover:shadow-xl transition-all duration-300 group overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-secondary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
            <CardContent className="pt-8 pb-6 text-center relative">
              <div className="w-20 h-20 bg-gradient-to-br from-secondary to-secondary/70 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg group-hover:scale-110 transition-transform duration-300">
                <RefreshCw className="w-10 h-10 text-white" />
              </div>
              <h3 className="font-bold text-xl mb-3 group-hover:text-secondary transition-colors">Cambio Flexible</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Actualiza a un modelo más nuevo cada 12 meses sin coste adicional
              </p>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-lg hover:shadow-xl transition-all duration-300 group overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-accent/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
            <CardContent className="pt-8 pb-6 text-center relative">
              <div className="w-20 h-20 bg-gradient-to-br from-accent to-accent/70 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg group-hover:scale-110 transition-transform duration-300">
                <Shield className="w-10 h-10 text-white" />
              </div>
              <h3 className="font-bold text-xl mb-3 group-hover:text-accent transition-colors">Seguro Incluido</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Protección total contra daños accidentales, líquidos y averías técnicas
              </p>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-lg hover:shadow-xl transition-all duration-300 group overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
            <CardContent className="pt-8 pb-6 text-center relative">
              <div className="w-20 h-20 bg-gradient-to-br from-primary to-primary/70 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg group-hover:scale-110 transition-transform duration-300">
                <Headphones className="w-10 h-10 text-white" />
              </div>
              <h3 className="font-bold text-xl mb-3 group-hover:text-primary transition-colors">Soporte 24/7</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Atención técnica prioritaria y asistencia inmediata cuando lo necesites
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Pricing Plans */}
        <div className="mb-12">
          <div className="flex items-center space-x-2 mb-8 sm:mb-12">
            <div className="h-px flex-grow bg-gradient-to-r from-transparent via-border to-transparent"></div>
            <h2 className="text-2xl sm:text-3xl font-bold text-foreground px-4">Planes disponibles</h2>
            <div className="h-px flex-grow bg-gradient-to-r from-transparent via-border to-transparent"></div>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
            {plans?.map((plan, index) => (
              <Card 
                key={plan.id} 
                className={`relative overflow-hidden transition-all duration-300 hover:scale-105 hover:shadow-2xl border-0 ${index === 0 ? 'shadow-2xl ring-2 ring-primary' : 'shadow-lg'}`}
                data-testid={`card-plan-${plan.id}`}
              >
                {index === 0 && (
                  <div className="absolute top-0 right-0 bg-gradient-to-r from-primary to-secondary text-white px-4 py-1.5 text-xs font-bold rounded-bl-lg shadow-lg">
                    MÁS POPULAR
                  </div>
                )}

                <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-secondary/5 opacity-0 hover:opacity-100 transition-opacity duration-300"></div>
                
                <CardHeader className="relative pb-4">
                  <CardTitle className="text-2xl font-bold" data-testid={`text-plan-name-${plan.id}`}>
                    {plan.name}
                  </CardTitle>
                  <CardDescription className="text-base">{plan.description}</CardDescription>
                </CardHeader>

                <CardContent className="space-y-6 relative">
                  <div className="bg-gradient-to-br from-primary/10 to-secondary/10 rounded-2xl p-6 shadow-inner">
                    <div className="text-5xl font-bold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent" data-testid={`text-plan-price-${plan.id}`}>
                      €{plan.priceMonthly}
                    </div>
                    <div className="text-base font-medium text-muted-foreground mt-1">
                      por mes
                    </div>
                    <div className="text-sm text-muted-foreground mt-2 pt-2 border-t border-border/50">
                      Mínimo {plan.minimumMonths} meses
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="secondary" className={`condition-${plan.condition.toLowerCase()} font-semibold`}>
                        Grado {plan.condition}
                      </Badge>
                      <span className="text-sm font-medium text-muted-foreground">
                        {plan.storage} • {plan.color}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-3 pt-4 border-t border-border">
                    {Array.isArray(plan.features) && plan.features.map((feature: string, idx: number) => (
                      <div key={idx} className="flex items-start space-x-3">
                        <div className="flex-shrink-0 w-5 h-5 bg-gradient-to-br from-primary to-secondary rounded-full flex items-center justify-center mt-0.5">
                          <Check className="w-3 h-3 text-white" />
                        </div>
                        <span className="text-sm leading-relaxed">{feature}</span>
                      </div>
                    ))}
                  </div>

                  <Button 
                    className={`w-full py-6 text-base font-bold shadow-lg ${index === 0 ? 'bg-gradient-to-r from-primary to-secondary hover:opacity-90' : ''}`}
                    variant={index === 0 ? "default" : "outline"}
                    data-testid={`button-subscribe-${plan.id}`}
                    onClick={() => {
                      setSelectedPlan(plan);
                      setModalOpen(true);
                    }}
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
          <div className="flex items-center space-x-2 mb-8 sm:mb-12">
            <div className="h-px flex-grow bg-gradient-to-r from-transparent via-border to-transparent"></div>
            <h2 className="text-2xl sm:text-3xl font-bold text-foreground px-4">Preguntas frecuentes</h2>
            <div className="h-px flex-grow bg-gradient-to-r from-transparent via-border to-transparent"></div>
          </div>
          
          <div className="space-y-6">
            <Card className="border-0 shadow-lg hover:shadow-xl transition-shadow duration-300">
              <CardHeader className="pb-3">
                <CardTitle className="text-xl font-bold flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center text-white font-bold text-sm">
                    1
                  </div>
                  ¿Cómo funciona el renting?
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground leading-relaxed">
                  Eliges el iPhone que quieres, pagas una cuota mensual fija y lo disfrutas con todas las ventajas incluidas. 
                  Después del periodo mínimo de 6 meses, puedes cambiar a un modelo más nuevo, continuar con el mismo o devolverlo sin complicaciones.
                </p>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-lg hover:shadow-xl transition-shadow duration-300">
              <CardHeader className="pb-3">
                <CardTitle className="text-xl font-bold flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center text-white font-bold text-sm">
                    2
                  </div>
                  ¿Qué incluye el seguro?
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground leading-relaxed">
                  Cobertura completa contra roturas de pantalla, daños por líquidos, fallos técnicos y averías. 
                  Con franquicia reducida y reparación o sustitución en 24-48 horas. Tu iPhone siempre protegido.
                </p>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-lg hover:shadow-xl transition-shadow duration-300">
              <CardHeader className="pb-3">
                <CardTitle className="text-xl font-bold flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center text-white font-bold text-sm">
                    3
                  </div>
                  ¿Puedo cambiar de modelo?
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground leading-relaxed">
                  Sí, cada 12 meses puedes actualizar a un modelo más reciente sin coste adicional. 
                  Solo devuelves tu iPhone actual en buen estado y recibes el nuevo. Así siempre tendrás la última tecnología.
                </p>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-lg hover:shadow-xl transition-shadow duration-300">
              <CardHeader className="pb-3">
                <CardTitle className="text-xl font-bold flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center text-white font-bold text-sm">
                    4
                  </div>
                  ¿Hay permanencia?
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground leading-relaxed">
                  El periodo mínimo es de 6 meses. Después, puedes cancelar cuando quieras con un preaviso de 30 días. 
                  Sin compromisos a largo plazo, total flexibilidad.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Subscription Modal */}
      <SubscriptionModal 
        plan={selectedPlan}
        open={modalOpen}
        onOpenChange={setModalOpen}
      />
    </div>
  );
}
