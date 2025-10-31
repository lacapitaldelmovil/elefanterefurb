import { useState, useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Building2, Users, Shield, TrendingUp, Headphones, Check } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useSEO } from "@/hooks/use-seo";
import { useScrollToTop } from "@/hooks/use-scroll-to-top";
import { generateOrganizationSchema, generateFAQSchema, generateBreadcrumbSchema } from "@/lib/schema-org";
import { SchemaOrg } from "@/components/seo/schema-org";

const enterpriseSchema = z.object({
  companyName: z.string().min(2, "El nombre de la empresa debe tener al menos 2 caracteres"),
  contactName: z.string().min(2, "El nombre de contacto debe tener al menos 2 caracteres"),
  email: z.string().email("Introduce un email válido"),
  phone: z.string().min(9, "Introduce un teléfono válido"),
  employeeCount: z.string().min(1, "Selecciona el rango de empleados"),
  estimatedQuantity: z.string().min(1, "Indica la cantidad aproximada de dispositivos"),
  message: z.string().optional(),
});

type EnterpriseFormData = z.infer<typeof enterpriseSchema>;

export default function Enterprise() {
  useScrollToTop();
  
  useSEO({
    title: "Soluciones para Empresas | ElefanteRefurb",
    description: "Equipa a tu empresa con iPhones reacondicionados de calidad. Descuentos por volumen, gestión centralizada y soporte dedicado.",
    keywords: "iphones empresas, dispositivos empresariales, compra al por mayor, fleet management",
  });

  const [submitted, setSubmitted] = useState(false);
  const { toast } = useToast();

  const form = useForm<EnterpriseFormData>({
    resolver: zodResolver(enterpriseSchema),
    defaultValues: {
      companyName: "",
      contactName: "",
      email: "",
      phone: "",
      employeeCount: "",
      estimatedQuantity: "",
      message: "",
    },
  });

  const submitMutation = useMutation({
    mutationFn: async (data: EnterpriseFormData) => {
      const response = await apiRequest("POST", "/api/enterprise/requests", {
        ...data,
        estimatedQuantity: parseInt(data.estimatedQuantity),
      });
      return response.json();
    },
    onSuccess: () => {
      setSubmitted(true);
      toast({
        title: "Solicitud enviada",
        description: "Nos pondremos en contacto contigo en las próximas 24 horas",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Hubo un problema al enviar tu solicitud",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: EnterpriseFormData) => {
    submitMutation.mutate(data);
  };

  // Schema.org para SEO
  const organizationSchema = useMemo(() => {
    return generateOrganizationSchema(window.location.origin);
  }, []);

  const faqSchema = useMemo(() => {
    return generateFAQSchema([
      {
        question: "¿Qué beneficios ofrecen para empresas?",
        answer: "Ofrecemos descuentos por volumen, gestión centralizada de dispositivos, garantía extendida, soporte técnico dedicado y opciones de financiación flexibles para empresas."
      },
      {
        question: "¿Cuál es el pedido mínimo para empresas?",
        answer: "No tenemos un pedido mínimo estricto, pero los mejores descuentos comienzan a partir de 10 dispositivos. Contacta con nuestro equipo para una cotización personalizada."
      },
      {
        question: "¿Ofrecen garantía para pedidos corporativos?",
        answer: "Sí, todos nuestros dispositivos incluyen 12 meses de garantía estándar, con opción a extenderla hasta 24 meses para pedidos empresariales."
      },
      {
        question: "¿Tienen opciones de financiación?",
        answer: "Sí, ofrecemos planes de financiación flexibles adaptados a las necesidades de tu empresa, incluyendo opciones de pago a plazos y leasing."
      },
      {
        question: "¿Cuánto tiempo tarda el procesamiento de pedidos grandes?",
        answer: "Los pedidos de 10-50 dispositivos se procesan en 3-5 días laborables. Para cantidades mayores, te proporcionaremos un cronograma personalizado."
      }
    ]);
  }, []);

  const breadcrumbSchema = useMemo(() => {
    return generateBreadcrumbSchema([
      { name: 'Inicio', url: window.location.origin },
      { name: 'Empresas', url: `${window.location.origin}/enterprise` }
    ]);
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/20">
      {/* Schema.org JSON-LD */}
      <SchemaOrg schema={organizationSchema} />
      <SchemaOrg schema={faqSchema} />
      <SchemaOrg schema={breadcrumbSchema} />
      
      {/* Hero Section */}
      <div className="bg-primary text-primary-foreground">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">
          <div className="text-center">
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold mb-4 sm:mb-6" data-testid="text-enterprise-title">
              Soluciones para Empresas
            </h1>
            <p className="text-lg sm:text-xl md:text-2xl mb-6 sm:mb-8 text-primary-foreground/90 max-w-3xl mx-auto">
              Equipa a tu equipo con iPhones reacondicionados de alta calidad. Ahorro garantizado sin renunciar a la excelencia.
            </p>
          </div>
        </div>
      </div>

      {/* Benefits Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8 mb-12 sm:mb-16">
          <div className="text-center">
            <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
              <TrendingUp className="w-8 h-8 text-primary" />
            </div>
            <h3 className="font-semibold text-lg mb-2">Ahorro de hasta 60%</h3>
            <p className="text-sm text-muted-foreground">
              Reduce costes sin comprometer la calidad. Descuentos especiales por volumen.
            </p>
          </div>

          <div className="text-center">
            <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
              <Users className="w-8 h-8 text-primary" />
            </div>
            <h3 className="font-semibold text-lg mb-2">Gestión Centralizada</h3>
            <p className="text-sm text-muted-foreground">
              Panel de administración para gestionar todos los dispositivos de tu empresa.
            </p>
          </div>

          <div className="text-center">
            <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
              <Shield className="w-8 h-8 text-primary" />
            </div>
            <h3 className="font-semibold text-lg mb-2">Garantía Extendida</h3>
            <p className="text-sm text-muted-foreground">
              12 meses de garantía completa y opción de extensión hasta 36 meses.
            </p>
          </div>

          <div className="text-center">
            <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
              <Headphones className="w-8 h-8 text-primary" />
            </div>
            <h3 className="font-semibold text-lg mb-2">Soporte Dedicado</h3>
            <p className="text-sm text-muted-foreground">
              Cuenta manager asignado y soporte técnico prioritario 24/7.
            </p>
          </div>

          <div className="text-center">
            <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
              <Building2 className="w-8 h-8 text-primary" />
            </div>
            <h3 className="font-semibold text-lg mb-2">Facturación Flexible</h3>
            <p className="text-sm text-muted-foreground">
              Opciones de pago a medida: contado, plazos o renting mensual.
            </p>
          </div>

          <div className="text-center">
            <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
              <Check className="w-8 h-8 text-primary" />
            </div>
            <h3 className="font-semibold text-lg mb-2">Configuración Pre-instalada</h3>
            <p className="text-sm text-muted-foreground">
              Dispositivos listos para usar con tus apps y configuraciones corporativas.
            </p>
          </div>
        </div>

        {/* Stats Section */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 sm:gap-8 mb-12 sm:mb-16 text-center">
          <div className="bg-card p-6 sm:p-8 rounded-lg border border-border">
            <div className="text-3xl sm:text-4xl font-bold text-primary mb-2">500+</div>
            <p className="text-sm sm:text-base text-muted-foreground">Empresas confían en nosotros</p>
          </div>
          <div className="bg-card p-6 sm:p-8 rounded-lg border border-border">
            <div className="text-3xl sm:text-4xl font-bold text-primary mb-2">10,000+</div>
            <p className="text-sm sm:text-base text-muted-foreground">Dispositivos entregados</p>
          </div>
          <div className="bg-card p-6 sm:p-8 rounded-lg border border-border">
            <div className="text-3xl sm:text-4xl font-bold text-primary mb-2">98%</div>
            <p className="text-sm sm:text-base text-muted-foreground">Tasa de satisfacción</p>
          </div>
        </div>

        {/* Contact Form */}
        <div className="max-w-2xl mx-auto">
          <Card>
            <CardHeader>
              <CardTitle>Solicita un presupuesto personalizado</CardTitle>
              <CardDescription>
                Completa el formulario y nuestro equipo comercial te contactará en menos de 24 horas
              </CardDescription>
            </CardHeader>

            <CardContent>
              {submitted ? (
                <div className="text-center py-12">
                  <div className="w-16 h-16 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Check className="w-8 h-8 text-green-600" />
                  </div>
                  <h3 className="text-2xl font-semibold mb-2">¡Solicitud recibida!</h3>
                  <p className="text-muted-foreground mb-6">
                    Hemos recibido tu solicitud correctamente. Nuestro equipo se pondrá en contacto contigo en las próximas 24 horas.
                  </p>
                  <Button onClick={() => setSubmitted(false)} variant="outline">
                    Enviar otra solicitud
                  </Button>
                </div>
              ) : (
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                    <div className="grid md:grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="companyName"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Nombre de la empresa *</FormLabel>
                            <FormControl>
                              <Input {...field} data-testid="input-company-name" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="contactName"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Persona de contacto *</FormLabel>
                            <FormControl>
                              <Input {...field} data-testid="input-contact-name" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <div className="grid md:grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="email"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Email corporativo *</FormLabel>
                            <FormControl>
                              <Input type="email" {...field} data-testid="input-email" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="phone"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Teléfono *</FormLabel>
                            <FormControl>
                              <Input type="tel" {...field} data-testid="input-phone" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <div className="grid md:grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="employeeCount"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Número de empleados *</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl>
                                <SelectTrigger data-testid="select-employee-count">
                                  <SelectValue placeholder="Selecciona un rango" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="1-10">1-10</SelectItem>
                                <SelectItem value="11-50">11-50</SelectItem>
                                <SelectItem value="51-200">51-200</SelectItem>
                                <SelectItem value="201-500">201-500</SelectItem>
                                <SelectItem value="500+">Más de 500</SelectItem>
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="estimatedQuantity"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Cantidad de dispositivos *</FormLabel>
                            <FormControl>
                              <Input 
                                type="number" 
                                min="1" 
                                {...field} 
                                data-testid="input-quantity" 
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <FormField
                      control={form.control}
                      name="message"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Mensaje adicional (opcional)</FormLabel>
                          <FormControl>
                            <Textarea 
                              {...field} 
                              rows={4}
                              placeholder="Cuéntanos sobre tus necesidades específicas..."
                              data-testid="textarea-message"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <Button 
                      type="submit" 
                      className="w-full" 
                      disabled={submitMutation.isPending}
                      data-testid="button-submit-enterprise"
                    >
                      {submitMutation.isPending ? "Enviando..." : "Solicitar presupuesto"}
                    </Button>
                  </form>
                </Form>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
