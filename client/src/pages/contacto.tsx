
import { useRegion } from "@/hooks/use-region";
import { Mail, MessageCircle, Phone, Clock, MapPin } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

const WHATSAPP_ES = "https://wa.me/34608671219";
const WHATSAPP_MX = "https://wa.me/525659106090";
const EMAIL = "contacto@refurbswap.com";

export default function Contacto() {
  const { region } = useRegion();
  const isSpain = region === "spain";
  const whatsappUrl = isSpain ? WHATSAPP_ES : WHATSAPP_MX;
  const whatsappNumber = isSpain ? "+34 608 671 219" : "+52 5659 106090";
  const whatsappLabel = isSpain ? "España" : "México";
  const hours = isSpain ? "Lun - Vie: 9:00 - 18:00 CET" : "Lun - Vie: 9:00 - 18:00 CST";
  const location = isSpain ? "Madrid, España" : "Ciudad de México, México";

  const openWhatsApp = () => {
    const message = encodeURIComponent("Hola, me gustaría obtener información sobre RefurbSwap");
    window.open(`${whatsappUrl}?text=${message}`, "_blank");
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/20">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl sm:text-5xl font-bold text-foreground mb-4">
            Contáctanos
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            ¿Tienes dudas, necesitas ayuda o quieres hablar con nuestro equipo? Estamos aquí para ayudarte.
          </p>
        </div>

        {/* Contact Cards */}
        <div className="space-y-6">
          {/* WhatsApp Card */}
          <Card className="border-green-200 bg-green-50/50 hover:shadow-lg transition-shadow">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-green-700">
                <MessageCircle className="w-5 h-5" />
                WhatsApp
              </CardTitle>
              <CardDescription className="text-green-600">
                Respuesta rápida por chat
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button
                onClick={openWhatsApp}
                className="w-full bg-green-600 hover:bg-green-700 text-white"
                size="lg"
              >
                <MessageCircle className="w-4 h-4 mr-2" />
                Abrir WhatsApp
              </Button>
              <div className="flex items-center justify-center gap-2 mt-3 text-sm text-green-700 font-medium">
                <Phone className="w-4 h-4" />
                <span>{whatsappNumber} ({whatsappLabel})</span>
              </div>
            </CardContent>
          </Card>

          {/* Email Card */}
          <Card className="hover:shadow-lg transition-shadow">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-primary">
                <Mail className="w-5 h-5" />
                Correo electrónico
              </CardTitle>
              <CardDescription>
                Escríbenos y te responderemos en menos de 24 horas
              </CardDescription>
            </CardHeader>
            <CardContent>
              <a href={`mailto:${EMAIL}`} className="block">
                <Button variant="outline" className="w-full" size="lg">
                  <Mail className="w-4 h-4 mr-2" />
                  {EMAIL}
                </Button>
              </a>
            </CardContent>
          </Card>

          {/* Business Hours Card */}
          <Card className="hover:shadow-lg transition-shadow">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-primary">
                <Clock className="w-5 h-5" />
                Horario de atención
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2 text-muted-foreground">
                <Clock className="w-4 h-4" />
                <span>{hours}</span>
              </div>
              <div className="flex items-center gap-2 text-muted-foreground mt-2">
                <MapPin className="w-4 h-4" />
                <span>{location}</span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Additional Info */}
        <div className="mt-12 text-center">
          <Card>
            <CardContent className="pt-6">
              <p className="text-muted-foreground mb-4">
                También puedes consultar nuestras páginas de ayuda:
              </p>
              <div className="flex flex-wrap justify-center gap-4">
                <a href="/shipping" className="text-sm text-primary hover:underline">
                  📦 Envíos
                </a>
                <a href="/returns" className="text-sm text-primary hover:underline">
                  🔄 Devoluciones
                </a>
                <a href="/terms" className="text-sm text-primary hover:underline">
                  📋 Términos
                </a>
                <a href="/privacy" className="text-sm text-primary hover:underline">
                  🔒 Privacidad
                </a>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="mt-8 text-center text-sm text-muted-foreground">
          Responderemos lo antes posible. ¡Gracias por confiar en RefurbSwap!
        </div>
      </div>
    </div>
  );
}
