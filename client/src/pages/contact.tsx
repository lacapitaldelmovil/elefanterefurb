import { useState, useMemo } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Mail, Phone, MapPin, Clock, MessageCircle, Send, CheckCircle } from "lucide-react";
import { useRegion } from "@/hooks/use-region";
import { useSEO, SEOTemplates } from "@/hooks/use-seo";
import { useToast } from "@/hooks/use-toast";
import { generateOrganizationSchema, generateFAQSchema, generateBreadcrumbSchema } from "@/lib/schema-org";
import { SchemaOrg } from "@/components/seo/schema-org";

export default function Contact() {
  const { region } = useRegion();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  // SEO configuration
  useSEO(SEOTemplates.contact());

  // Contact information based on region
  const contactInfo = {
    spain: {
      phone: "+34 608 67 12 19",
      whatsapp: "34608671219",
      email: "contacto@refurbswap.com",
      address: "Madrid, España",
      hours: "Lun - Vie: 9:00 - 18:00 CET",
    },
    mexico: {
      phone: "+52 56 5910 6090",
      whatsapp: "525659106090",
      email: "contacto@refurbswap.com",
      address: "Ciudad de México, México",
      hours: "Lun - Vie: 9:00 - 18:00 CST",
    },
  };

  const currentContact = region === "mexico" ? contactInfo.mexico : contactInfo.spain;

  // Schema.org para SEO
  const organizationSchema = useMemo(() => {
    return generateOrganizationSchema(window.location.origin);
  }, []);

  const faqSchema = useMemo(() => {
    return generateFAQSchema([
      {
        question: "¿Cómo puedo contactar con RefurbSwap?",
        answer: `Puedes contactarnos por teléfono al ${currentContact.phone}, por email a ${currentContact.email}, o a través de WhatsApp. También puedes usar nuestro formulario de contacto en esta página.`
      },
      {
        question: "¿Cuál es el horario de atención al cliente?",
        answer: `Nuestro horario de atención es ${currentContact.hours}. Fuera de este horario, puedes enviarnos un mensaje y te responderemos lo antes posible.`
      },
      {
        question: "¿Cuánto tardan en responder?",
        answer: "Generalmente respondemos en menos de 24 horas laborables. Para consultas urgentes, recomendamos contactar por WhatsApp."
      },
      {
        question: "¿Tienen tienda física?",
        answer: "Somos una tienda online, pero ofrecemos envío rápido a toda España y México. También disponemos de servicio de recogida en algunas ciudades."
      },
      {
        question: "¿Puedo hacer una consulta antes de comprar?",
        answer: "¡Por supuesto! Estamos aquí para ayudarte. Puedes preguntarnos sobre cualquier producto, garantías, envíos o financiación antes de realizar tu compra."
      }
    ]);
  }, [currentContact]);

  const breadcrumbSchema = useMemo(() => {
    return generateBreadcrumbSchema([
      { name: 'Inicio', url: window.location.origin },
      { name: 'Contacto', url: `${window.location.origin}/contact` }
    ]);
  }, []);

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    subject: "general",
    message: "",
  });

  const handleChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    // Simulate form submission
    setTimeout(() => {
      setIsSubmitting(false);
      setIsSubmitted(true);
      toast({
        title: "¡Mensaje enviado!",
        description: "Te responderemos lo antes posible.",
      });
      
      // Reset form after 3 seconds
      setTimeout(() => {
        setFormData({
          name: "",
          email: "",
          phone: "",
          subject: "general",
          message: "",
        });
        setIsSubmitted(false);
      }, 3000);
    }, 1500);
  };

  const openWhatsApp = () => {
    const message = encodeURIComponent("Hola, me gustaría obtener información sobre RefurbSwap");
    window.open(`https://wa.me/${currentContact.whatsapp}?text=${message}`, "_blank");
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/20">
      {/* Schema.org JSON-LD */}
      <SchemaOrg schema={organizationSchema} />
      <SchemaOrg schema={faqSchema} />
      <SchemaOrg schema={breadcrumbSchema} />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl sm:text-5xl font-bold text-foreground mb-4">
            Contáctanos
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            ¿Tienes alguna pregunta? Estamos aquí para ayudarte. Escríbenos o llámanos.
          </p>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Contact Information Cards */}
          <div className="lg:col-span-1 space-y-6">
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
                <p className="text-sm text-center text-green-700 mt-3 font-medium">
                  {currentContact.phone}
                </p>
              </CardContent>
            </Card>

            {/* Phone Card */}
            <Card className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-primary">
                  <Phone className="w-5 h-5" />
                  Teléfono
                </CardTitle>
                <CardDescription>
                  Llámanos directamente
                </CardDescription>
              </CardHeader>
              <CardContent>
                <a
                  href={`tel:${currentContact.phone.replace(/\s/g, "")}`}
                  className="block text-center"
                >
                  <Button variant="outline" className="w-full" size="lg">
                    <Phone className="w-4 h-4 mr-2" />
                    {currentContact.phone}
                  </Button>
                </a>
                <div className="flex items-center gap-2 mt-4 text-sm text-muted-foreground">
                  <Clock className="w-4 h-4" />
                  <span>{currentContact.hours}</span>
                </div>
              </CardContent>
            </Card>

            {/* Email Card */}
            <Card className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-primary">
                  <Mail className="w-5 h-5" />
                  Email
                </CardTitle>
                <CardDescription>
                  Escríbenos un correo
                </CardDescription>
              </CardHeader>
              <CardContent>
                <a
                  href={`mailto:${currentContact.email}`}
                  className="block text-center"
                >
                  <Button variant="outline" className="w-full" size="lg">
                    <Mail className="w-4 h-4 mr-2" />
                    Enviar Email
                  </Button>
                </a>
                <p className="text-sm text-center text-muted-foreground mt-3">
                  {currentContact.email}
                </p>
              </CardContent>
            </Card>

            {/* Location Card */}
            <Card className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-primary">
                  <MapPin className="w-5 h-5" />
                  Ubicación
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  {currentContact.address}
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Contact Form */}
          <div className="lg:col-span-2">
            <Card className="hover:shadow-xl transition-shadow">
              <CardHeader>
                <CardTitle className="text-2xl">Envíanos un mensaje</CardTitle>
                <CardDescription>
                  Completa el formulario y te responderemos en menos de 24 horas
                </CardDescription>
              </CardHeader>
              <CardContent>
                {isSubmitted ? (
                  <div className="py-12 text-center">
                    <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-green-100 mb-4">
                      <CheckCircle className="w-10 h-10 text-green-600" />
                    </div>
                    <h3 className="text-2xl font-bold text-foreground mb-2">
                      ¡Mensaje enviado!
                    </h3>
                    <p className="text-muted-foreground">
                      Hemos recibido tu mensaje. Te responderemos pronto.
                    </p>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="space-y-6">
                    {/* Name */}
                    <div>
                      <Label htmlFor="name">Nombre completo *</Label>
                      <Input
                        id="name"
                        type="text"
                        placeholder="Tu nombre"
                        value={formData.name}
                        onChange={(e) => handleChange("name", e.target.value)}
                        required
                        className="mt-1"
                      />
                    </div>

                    {/* Email and Phone */}
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="email">Email *</Label>
                        <Input
                          id="email"
                          type="email"
                          placeholder="tu@email.com"
                          value={formData.email}
                          onChange={(e) => handleChange("email", e.target.value)}
                          required
                          className="mt-1"
                        />
                      </div>
                      <div>
                        <Label htmlFor="phone">Teléfono</Label>
                        <Input
                          id="phone"
                          type="tel"
                          placeholder={region === "mexico" ? "+52 ..." : "+34 ..."}
                          value={formData.phone}
                          onChange={(e) => handleChange("phone", e.target.value)}
                          className="mt-1"
                        />
                      </div>
                    </div>

                    {/* Subject */}
                    <div>
                      <Label htmlFor="subject">Asunto *</Label>
                      <Select
                        value={formData.subject}
                        onValueChange={(value) => handleChange("subject", value)}
                      >
                        <SelectTrigger id="subject" className="mt-1">
                          <SelectValue placeholder="Selecciona un asunto" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="general">Consulta general</SelectItem>
                          <SelectItem value="order">Sobre mi pedido</SelectItem>
                          <SelectItem value="product">Información de producto</SelectItem>
                          <SelectItem value="warranty">Garantía y devoluciones</SelectItem>
                          <SelectItem value="enterprise">Soluciones empresariales</SelectItem>
                          <SelectItem value="partnership">Colaboración/Partnership</SelectItem>
                          <SelectItem value="other">Otro</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Message */}
                    <div>
                      <Label htmlFor="message">Mensaje *</Label>
                      <Textarea
                        id="message"
                        placeholder="Cuéntanos cómo podemos ayudarte..."
                        value={formData.message}
                        onChange={(e) => handleChange("message", e.target.value)}
                        required
                        rows={6}
                        className="mt-1 resize-none"
                      />
                    </div>

                    {/* Submit Button */}
                    <Button
                      type="submit"
                      size="lg"
                      className="w-full"
                      disabled={isSubmitting}
                    >
                      {isSubmitting ? (
                        <>
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                          Enviando...
                        </>
                      ) : (
                        <>
                          <Send className="w-4 h-4 mr-2" />
                          Enviar mensaje
                        </>
                      )}
                    </Button>

                    <p className="text-xs text-muted-foreground text-center">
                      Al enviar este formulario, aceptas nuestra{" "}
                      <a href="/privacy" className="text-primary hover:underline">
                        Política de Privacidad
                      </a>
                    </p>
                  </form>
                )}
              </CardContent>
            </Card>

            {/* FAQ Quick Links */}
            <Card className="mt-6">
              <CardHeader>
                <CardTitle className="text-lg">Respuestas rápidas</CardTitle>
                <CardDescription>
                  Consulta estas páginas antes de contactarnos
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid sm:grid-cols-2 gap-3">
                  <a href="/shipping" className="text-sm text-primary hover:underline flex items-center gap-2">
                    📦 Política de envíos
                  </a>
                  <a href="/returns" className="text-sm text-primary hover:underline flex items-center gap-2">
                    🔄 Devoluciones y garantías
                  </a>
                  <a href="/terms" className="text-sm text-primary hover:underline flex items-center gap-2">
                    📋 Términos y condiciones
                  </a>
                  <a href="/privacy" className="text-sm text-primary hover:underline flex items-center gap-2">
                    🔒 Política de privacidad
                  </a>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Additional Contact Methods */}
        <div className="mt-12 grid md:grid-cols-3 gap-6">
          <Card className="text-center hover:shadow-lg transition-shadow">
            <CardContent className="pt-6">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-primary/10 mb-4">
                <MessageCircle className="w-6 h-6 text-primary" />
              </div>
              <h3 className="font-semibold text-foreground mb-2">Chat en vivo</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Disponible de lunes a viernes durante horario laboral
              </p>
              <Button variant="outline" size="sm" onClick={openWhatsApp}>
                Iniciar chat
              </Button>
            </CardContent>
          </Card>

          <Card className="text-center hover:shadow-lg transition-shadow">
            <CardContent className="pt-6">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-primary/10 mb-4">
                <Mail className="w-6 h-6 text-primary" />
              </div>
              <h3 className="font-semibold text-foreground mb-2">Soporte por email</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Respuesta en menos de 24 horas
              </p>
              <Button variant="outline" size="sm" asChild>
                <a href={`mailto:${currentContact.email}`}>
                  Enviar email
                </a>
              </Button>
            </CardContent>
          </Card>

          <Card className="text-center hover:shadow-lg transition-shadow">
            <CardContent className="pt-6">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-primary/10 mb-4">
                <Phone className="w-6 h-6 text-primary" />
              </div>
              <h3 className="font-semibold text-foreground mb-2">Atención telefónica</h3>
              <p className="text-sm text-muted-foreground mb-4">
                {currentContact.hours}
              </p>
              <Button variant="outline" size="sm" asChild>
                <a href={`tel:${currentContact.phone.replace(/\s/g, "")}`}>
                  Llamar ahora
                </a>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
