import { useMemo } from "react";
import { Link } from "wouter";
import EnhancedValuationForm from "@/components/trade-in/enhanced-valuation-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CheckCircle, ArrowLeft, Smartphone, DollarSign, Zap, Package, Shield, Clock } from "lucide-react";
import { useSEO, SEOTemplates } from "@/hooks/use-seo";
import { generateFAQSchema, generateBreadcrumbSchema } from "@/lib/schema-org";
import { SchemaOrg } from "@/components/seo/schema-org";

export default function TradeIn() {
  // SEO optimization for trade-in page
  useSEO(SEOTemplates.tradeIn());

  // Schema.org para SEO
  const faqSchema = useMemo(() => {
    return generateFAQSchema([
      {
        question: "¿Cómo funciona el programa de intercambio (trade-in)?",
        answer: "Selecciona tu modelo de iPhone, evalúa su condición respondiendo unas preguntas simples, y recibe una valoración instantánea. Si aceptas, envías tu dispositivo de forma gratuita y recibes el pago al confirmar su recepción."
      },
      {
        question: "¿Cuánto tiempo tarda el proceso de valoración?",
        answer: "La valoración online es instantánea, en menos de 2 minutos. Una vez recibimos tu dispositivo, verificamos su estado en 24-48 horas y procesamos el pago inmediatamente."
      },
      {
        question: "¿Qué modelos de iPhone aceptan?",
        answer: "Aceptamos iPhone desde el modelo 8 en adelante (iPhone 8, 8 Plus, X, XR, XS, 11, 12, 13, 14, 15, etc.). El valor depende del modelo, capacidad, condición y año."
      },
      {
        question: "¿El envío es gratuito?",
        answer: "Sí, proporcionamos una etiqueta de envío prepagada totalmente gratuita. Solo tienes que empaquetar bien tu iPhone y enviarlo."
      },
      {
        question: "¿Qué pasa si mi iPhone está dañado?",
        answer: "Aceptamos iPhones en diferentes condiciones, incluso con daños. La valoración será proporcional al estado del dispositivo. Si tiene daños graves, la oferta será menor pero seguimos interesados."
      },
      {
        question: "¿Cómo se determina el valor de mi iPhone?",
        answer: "El valor se basa en: modelo, capacidad de almacenamiento, año, condición física, estado de la batería y funcionalidad. Usamos precios de mercado actuales para ofrecer valoraciones justas."
      }
    ]);
  }, []);

  const breadcrumbSchema = useMemo(() => {
    return generateBreadcrumbSchema([
      { name: 'Inicio', url: window.location.origin },
      { name: 'Trade-in', url: `${window.location.origin}/trade-in` }
    ]);
  }, []);

  const steps = [
    {
      number: 1,
      icon: Smartphone,
      title: "Selecciona tu modelo",
      description: "Encuentra tu iPhone en nuestra lista de modelos compatibles"
    },
    {
      number: 2,
      icon: CheckCircle,
      title: "Evalúa su condición",
      description: "Responde unas preguntas simples sobre el estado de tu dispositivo"
    },
    {
      number: 3,
      icon: DollarSign,
      title: "Recibe tu oferta",
      description: "Valoración instantánea y garantizada en segundos"
    }
  ];

  const benefits = [
    {
      icon: DollarSign,
      title: "Valoraciones justas",
      description: "Precios transparentes basados en el mercado actual"
    },
    {
      icon: Zap,
      title: "Proceso rápido",
      description: "Valoración instantánea en menos de 2 minutos"
    },
    {
      icon: Shield,
      title: "100% Seguro",
      description: "Protección de datos y transacciones garantizadas"
    },
    {
      icon: Package,
      title: "Envío gratuito",
      description: "Kit de envío incluido sin costo adicional"
    },
    {
      icon: Clock,
      title: "Pago rápido",
      description: "Recibe tu dinero al recibir el dispositivo"
    },
    {
      icon: CheckCircle,
      title: "Sin compromiso",
      description: "Cancela en cualquier momento sin penalizaciones"
    }
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Schema.org JSON-LD */}
      <SchemaOrg schema={faqSchema} />
      <SchemaOrg schema={breadcrumbSchema} />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {/* Back button */}
        <Link href="/">
          <Button variant="ghost" className="mb-6 sm:mb-8" data-testid="button-back">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Volver al inicio
          </Button>
        </Link>

        <div className="grid lg:grid-cols-2 gap-8 sm:gap-12 items-start">
          {/* Left side - Information */}
          <div className="space-y-6 sm:space-y-8">
            {/* Hero Section */}
            <div className="relative">
              <div className="absolute -left-4 top-0 w-1 h-full bg-gradient-to-b from-secondary via-accent to-secondary rounded-full"></div>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-foreground mb-4" data-testid="text-trade-in-title">
                Intercambia tu iPhone
              </h1>
              <p className="text-lg sm:text-xl text-muted-foreground leading-relaxed">
                Obtén <span className="text-secondary font-semibold">dinero instantáneo</span> por tu iPhone actual. Nuestro proceso es rápido, justo y totalmente transparente.
              </p>
            </div>

            {/* Steps */}
            <div className="space-y-6">
              <div className="flex items-center space-x-2">
                <div className="h-px flex-grow bg-gradient-to-r from-transparent via-border to-transparent"></div>
                <h2 className="text-xl sm:text-2xl font-bold text-foreground px-4">¿Cómo funciona?</h2>
                <div className="h-px flex-grow bg-gradient-to-r from-transparent via-border to-transparent"></div>
              </div>
              
              <div className="space-y-4">
                {steps.map((step) => {
                  const Icon = step.icon;
                  return (
                    <Card key={step.number} className="border-0 shadow-lg hover:shadow-xl transition-all duration-300 overflow-hidden group" data-testid={`step-${step.number}`}>
                      <div className="absolute inset-0 bg-gradient-to-r from-secondary/5 to-accent/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"></div>
                      <CardContent className="p-6 relative">
                        <div className="flex items-start space-x-4">
                          <div className="flex-shrink-0">
                            <div className="w-14 h-14 bg-gradient-to-br from-secondary to-accent rounded-2xl flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform duration-300">
                              <Icon className="w-7 h-7 text-white" />
                            </div>
                          </div>
                          <div className="flex-grow">
                            <div className="flex items-center space-x-2 mb-2">
                              <span className="text-xs font-bold text-secondary">PASO {step.number}</span>
                            </div>
                            <h3 className="text-lg font-bold text-foreground mb-2 group-hover:text-secondary transition-colors" data-testid={`text-step-title-${step.number}`}>
                              {step.title}
                            </h3>
                            <p className="text-muted-foreground leading-relaxed" data-testid={`text-step-desc-${step.number}`}>
                              {step.description}
                            </p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </div>

            {/* Benefits */}
            <div className="space-y-6">
              <div className="flex items-center space-x-2">
                <div className="h-px flex-grow bg-gradient-to-r from-transparent via-border to-transparent"></div>
                <h2 className="text-xl sm:text-2xl font-bold text-foreground px-4">¿Por qué elegirnos?</h2>
                <div className="h-px flex-grow bg-gradient-to-r from-transparent via-border to-transparent"></div>
              </div>
              
              <div className="grid sm:grid-cols-2 gap-4">
                {benefits.map((benefit, index) => {
                  const Icon = benefit.icon;
                  return (
                    <Card key={index} className="border-0 shadow-md hover:shadow-lg transition-all duration-300 group overflow-hidden">
                      <div className="absolute inset-0 bg-gradient-to-br from-secondary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"></div>
                      <CardContent className="p-5 relative">
                        <div className="flex items-start space-x-3">
                          <div className="flex-shrink-0 w-10 h-10 bg-gradient-to-br from-secondary/10 to-accent/10 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                            <Icon className="w-5 h-5 text-secondary" />
                          </div>
                          <div>
                            <h3 className="font-bold text-foreground mb-1 group-hover:text-secondary transition-colors">
                              {benefit.title}
                            </h3>
                            <p className="text-sm text-muted-foreground leading-relaxed">
                              {benefit.description}
                            </p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </div>

            {/* Help Section */}
            <Card className="border-0 shadow-lg bg-gradient-to-br from-secondary/10 via-background to-accent/10 overflow-hidden">
              <CardContent className="p-8 relative">
                <div className="absolute top-0 right-0 w-32 h-32 bg-secondary/10 rounded-full blur-3xl pointer-events-none"></div>
                <div className="absolute bottom-0 left-0 w-32 h-32 bg-accent/10 rounded-full blur-3xl pointer-events-none"></div>
                <div className="relative">
                  <div className="flex items-center space-x-3 mb-4">
                    <div className="w-12 h-12 bg-gradient-to-br from-secondary to-accent rounded-2xl flex items-center justify-center shadow-lg">
                      <Shield className="w-6 h-6 text-white" />
                    </div>
                    <h4 className="text-xl font-bold text-foreground">¿Tienes preguntas?</h4>
                  </div>
                  <p className="text-muted-foreground mb-6 leading-relaxed">
                    Nuestro equipo de expertos está disponible 24/7 para ayudarte con cualquier duda sobre el proceso de intercambio.
                  </p>
                  <Button 
                    variant="default" 
                    className="bg-gradient-to-r from-secondary to-accent hover:opacity-90 text-white shadow-lg"
                    data-testid="button-contact-support"
                  >
                    <Package className="w-4 h-4 mr-2" />
                    Contactar soporte
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right side - Enhanced Valuation Form */}
          <div>
            <EnhancedValuationForm />
          </div>
        </div>
      </div>
    </div>
  );
}
