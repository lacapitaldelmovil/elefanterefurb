import { Link } from "wouter";
import ValuationForm from "@/components/trade-in/valuation-form";
import { Button } from "@/components/ui/button";
import { CheckCircle, ArrowLeft } from "lucide-react";
import { useSEO, SEOTemplates } from "@/hooks/use-seo";

export default function TradeIn() {
  // SEO optimization for trade-in page
  useSEO(SEOTemplates.tradeIn());

  const steps = [
    {
      number: 1,
      title: "Selecciona tu modelo",
      description: "Encuentra tu iPhone en nuestra lista"
    },
    {
      number: 2,
      title: "Evalúa su condición",
      description: "Responde unas preguntas simples"
    },
    {
      number: 3,
      title: "Recibe tu oferta",
      description: "Valoración instantánea y garantizada"
    }
  ];

  return (
    <div className="min-h-screen bg-background">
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
          <div className="space-y-4 sm:space-y-6">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-foreground mb-3 sm:mb-4" data-testid="text-trade-in-title">
                Intercambia tu iPhone
              </h1>
              <p className="text-base sm:text-lg text-muted-foreground">
                Obtén dinero instantáneo por tu iPhone actual. Nuestro proceso de evaluación es rápido, justo y transparente.
              </p>
            </div>

            {/* Steps */}
            <div className="space-y-4 sm:space-y-6">
              <h2 className="text-lg sm:text-xl font-semibold text-foreground">¿Cómo funciona?</h2>
              <div className="space-y-4">
                {steps.map((step) => (
                  <div key={step.number} className="flex items-start space-x-4" data-testid={`step-${step.number}`}>
                    <div className="flex-shrink-0 w-8 h-8 bg-accent rounded-full flex items-center justify-center text-accent-foreground font-semibold">
                      {step.number}
                    </div>
                    <div>
                      <h3 className="font-semibold text-foreground" data-testid={`text-step-title-${step.number}`}>
                        {step.title}
                      </h3>
                      <p className="text-muted-foreground" data-testid={`text-step-desc-${step.number}`}>
                        {step.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Benefits */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-foreground">¿Por qué elegir ElefanteRefurb?</h3>
              <div className="space-y-3">
                <div className="flex items-center space-x-3">
                  <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0" />
                  <span className="text-muted-foreground">Valoraciones justas y transparentes</span>
                </div>
                <div className="flex items-center space-x-3">
                  <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0" />
                  <span className="text-muted-foreground">Proceso rápido y seguro</span>
                </div>
                <div className="flex items-center space-x-3">
                  <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0" />
                  <span className="text-muted-foreground">Pago inmediato al recibir el dispositivo</span>
                </div>
                <div className="flex items-center space-x-3">
                  <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0" />
                  <span className="text-muted-foreground">Kit de envío gratuito incluido</span>
                </div>
                <div className="flex items-center space-x-3">
                  <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0" />
                  <span className="text-muted-foreground">Sin compromiso - cancela cuando quieras</span>
                </div>
              </div>
            </div>

            <div className="bg-muted p-6 rounded-lg">
              <h4 className="font-semibold text-foreground mb-2">¿Tienes preguntas?</h4>
              <p className="text-muted-foreground mb-4">
                Nuestro equipo de expertos está aquí para ayudarte con cualquier duda sobre el proceso de intercambio.
              </p>
              <Button variant="outline" data-testid="button-contact-support">
                Contactar soporte
              </Button>
            </div>
          </div>

          {/* Right side - Valuation Form */}
          <div>
            <ValuationForm />
          </div>
        </div>
      </div>
    </div>
  );
}
