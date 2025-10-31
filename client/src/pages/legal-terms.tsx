import { Link } from "wouter";
import { useMemo } from "react";
import { useSEO } from "@/hooks/use-seo";
import { useRegion } from "@/hooks/use-region";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { FileText, Shield, Package, CreditCard, Truck, RotateCcw, AlertCircle, Mail } from "lucide-react";
import { generateOrganizationSchema, generateBreadcrumbSchema } from "@/lib/schema-org";
import { SchemaOrg } from "@/components/seo/schema-org";

export default function LegalTerms() {
  const { region } = useRegion();
  
  useSEO({
    title: "Términos y Condiciones | RefurbSwap",
    description: "Términos y condiciones de uso de RefurbSwap. Información legal conforme a la LSSI y legislación española de comercio electrónico.",
    keywords: "términos y condiciones, legal, LSSI, comercio electrónico, RefurbSwap",
  });

  // Schema.org
  const organizationSchema = useMemo(() => generateOrganizationSchema(window.location.origin), []);
  const breadcrumbSchema = useMemo(() => generateBreadcrumbSchema([
    { name: 'Inicio', url: window.location.origin },
    { name: 'Términos y Condiciones', url: `${window.location.origin}/legal-terms` }
  ]), []);

  return (
    <div className="min-h-screen bg-gradient-to-b from-background via-background to-muted/20">
      {/* Schema.org JSON-LD */}
      <SchemaOrg schema={organizationSchema} />
      <SchemaOrg schema={breadcrumbSchema} />
      {/* Hero Section */}
      <section className="relative py-16 sm:py-20 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-secondary/5" />
        <div className="container mx-auto px-4 relative z-10">
          <div className="max-w-4xl mx-auto text-center">
            <Badge className="mb-4 text-sm px-4 py-1.5">
              <FileText className="w-3.5 h-3.5 mr-1.5" />
              Información Legal
            </Badge>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-foreground mb-6">
              Términos y <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-secondary">Condiciones</span>
            </h1>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              {region === 'spain' 
                ? 'Lee nuestros términos legales conforme a la legislación española vigente'
                : 'Lee nuestros términos legales conforme a la legislación mexicana vigente'}
            </p>
          </div>
        </div>
      </section>

      {/* Content */}
      <section className="py-12 sm:py-16">
        <div className="container mx-auto px-4">
          <div className="max-w-5xl mx-auto">
            <Card className="shadow-xl border-2">
              <CardContent className="p-6 sm:p-10 space-y-8">
                
                {/* Introducción */}
                <div>
                  <h2 className="text-2xl font-bold text-foreground mb-4 flex items-center">
                    <Shield className="w-6 h-6 mr-2 text-primary" />
                    1. Introducción
                  </h2>
                  <p className="text-muted-foreground leading-relaxed">
                    Estos Términos y Condiciones regulan el uso del sitio web <strong className="text-foreground">RefurbSwap</strong> y la compra de productos a través del mismo, conforme a la legislación {region === 'spain' ? 'española' : 'mexicana'} vigente, en particular:
                  </p>
                  {region === 'spain' ? (
                    <ul className="list-disc list-inside mt-4 space-y-2 text-muted-foreground ml-4">
                      <li><strong className="text-foreground">Ley 34/2002 (LSSI):</strong> Ley de Servicios de la Sociedad de la Información y de Comercio Electrónico</li>
                      <li><strong className="text-foreground">RDL 1/2007 (TRLGDCU):</strong> Texto Refundido de la Ley General para la Defensa de los Consumidores y Usuarios</li>
                      <li><strong className="text-foreground">Reglamento (UE) 2016/679 (RGPD):</strong> Protección de Datos Personales</li>
                      <li><strong className="text-foreground">LO 3/2018 (LOPDGDD):</strong> Protección de Datos y garantía de derechos digitales</li>
                    </ul>
                  ) : (
                    <ul className="list-disc list-inside mt-4 space-y-2 text-muted-foreground ml-4">
                      <li><strong className="text-foreground">Ley Federal de Protección al Consumidor:</strong> Protección de derechos del consumidor</li>
                      <li><strong className="text-foreground">Código de Comercio:</strong> Regulación de actos de comercio</li>
                      <li><strong className="text-foreground">Ley Federal de Protección de Datos Personales:</strong> En posesión de particulares (LFPDPPP)</li>
                      <li><strong className="text-foreground">NOM-151-SCFI-2016:</strong> Requisitos de información comercial para productos reacondicionados</li>
                    </ul>
                  )}
                </div>

                {/* Identificación */}
                <div className="bg-muted/50 p-6 rounded-lg border border-border">
                  <h2 className="text-2xl font-bold text-foreground mb-4">2. Identificación del Responsable</h2>
                  <div className="space-y-2 text-muted-foreground">
                    <p><strong className="text-foreground">Denominación social:</strong> RefurbSwap S.L.</p>
                    <p><strong className="text-foreground">NIF:</strong> B-12345678</p>
                    <p><strong className="text-foreground">Domicilio social:</strong> Calle Ejemplo, 123, 28001 Madrid, España</p>
                    <p><strong className="text-foreground">Correo electrónico:</strong> legal@refurbswap.com</p>
                    <p><strong className="text-foreground">Teléfono:</strong> +34 900 123 456</p>
                  </div>
                  <p className="text-sm text-muted-foreground mt-4 italic">
                    RefurbSwap está inscrita en el Registro Mercantil de Madrid y cumple con toda la normativa española aplicable al comercio electrónico.
                  </p>
                </div>

                {/* Objeto y Ámbito */}
                <div>
                  <h2 className="text-2xl font-bold text-foreground mb-4 flex items-center">
                    <Package className="w-6 h-6 mr-2 text-primary" />
                    3. Objeto y Ámbito de Aplicación
                  </h2>
                  <p className="text-muted-foreground leading-relaxed mb-4">
                    RefurbSwap es una plataforma de comercio electrónico especializada en la venta de dispositivos Apple reacondicionados, incluyendo:
                  </p>
                  <ul className="list-disc list-inside space-y-2 text-muted-foreground ml-4">
                    <li>iPhones de diversos modelos y generaciones</li>
                    <li>Dispositivos clasificados por condición (Grado A, B, C)</li>
                    <li>Productos con garantía legal de 2 años y comercial de 12 meses</li>
                  </ul>
                  <div className="mt-4 p-4 bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 rounded-lg">
                    <p className="text-sm text-amber-900 dark:text-amber-200">
                      <strong>Importante:</strong> Los productos Apple vendidos en RefurbSwap no están afiliados, autorizados ni respaldados por Apple Inc. Apple y iPhone son marcas registradas de Apple Inc.
                    </p>
                  </div>
                </div>

                {/* Proceso de Compra */}
                <div>
                  <h2 className="text-2xl font-bold text-foreground mb-4 flex items-center">
                    <CreditCard className="w-6 h-6 mr-2 text-primary" />
                    4. Proceso de Compra
                  </h2>
                  
                  <h3 className="text-lg font-semibold text-foreground mt-6 mb-3">4.1 Registro de pedidos</h3>
                  <ol className="list-decimal list-inside space-y-2 text-muted-foreground ml-4">
                    <li>Selección de productos y adición al carrito</li>
                    <li>Revisión del pedido con resumen de precios</li>
                    <li>Introducción de datos de envío y facturación</li>
                    <li>Selección de método de pago</li>
                    <li>Confirmación final del pedido</li>
                    <li>Recepción de email de confirmación</li>
                  </ol>

                  <h3 className="text-lg font-semibold text-foreground mt-6 mb-3">4.2 Disponibilidad y precios</h3>
                  <p className="text-muted-foreground leading-relaxed">
                    Todas las ofertas de productos están sujetas a disponibilidad. RefurbSwap se reserva el derecho a limitar las cantidades vendidas y a retirar productos de la venta en cualquier momento. En caso de falta de stock después de la confirmación del pedido, se te notificará inmediatamente y se procederá al reembolso íntegro.
                  </p>
                  <p className="text-muted-foreground leading-relaxed mt-4">
                    Los precios mostrados incluyen IVA ({region === 'spain' ? '21%' : '16%'}) y están expresados en {region === 'spain' ? 'euros (€)' : 'pesos mexicanos (MX$)'}. Los precios pueden variar sin previo aviso.
                  </p>

                  <ul className="list-disc list-inside mt-4 space-y-2 text-muted-foreground ml-4">
                    <li>RefurbSwap se reserva el derecho a realizar promociones y ofertas especiales</li>
                    <li>Los descuentos no son acumulables salvo indicación expresa</li>
                    <li>Los gastos de envío se calculan según destino (ver <Link href="/shipping" className="text-primary hover:underline">Política de Envíos</Link>)</li>
                  </ul>
                </div>

                {/* Métodos de Pago */}
                <div>
                  <h2 className="text-2xl font-bold text-foreground mb-4">5. Métodos de Pago</h2>
                  <p className="text-muted-foreground leading-relaxed mb-4">
                    RefurbSwap acepta los siguientes métodos de pago a través de <strong className="text-foreground">Stripe</strong>, plataforma de pagos certificada PCI DSS Level 1:
                  </p>
                  <ul className="list-disc list-inside space-y-2 text-muted-foreground ml-4">
                    <li>Tarjetas de crédito y débito (Visa, Mastercard, American Express)</li>
                    <li>Bizum</li>
                    <li>Transferencia bancaria (previa solicitud)</li>
                  </ul>
                  <p className="text-sm text-muted-foreground mt-4 italic">
                    El pago se procesará en el momento de la confirmación del pedido. RefurbSwap no almacena datos de tarjetas de pago; toda la información sensible es gestionada por Stripe conforme a los más altos estándares de seguridad.
                  </p>
                </div>

                {/* Envío y Entrega */}
                <div>
                  <h2 className="text-2xl font-bold text-foreground mb-4 flex items-center">
                    <Truck className="w-6 h-6 mr-2 text-primary" />
                    6. Envío y Entrega
                  </h2>
                  <p className="text-muted-foreground leading-relaxed mb-4">
                    Para información detallada sobre plazos, costes y zonas de envío, consulta nuestra <Link href="/shipping" className="text-primary hover:underline font-semibold">Política de Envíos</Link>.
                  </p>
                  <p className="text-muted-foreground leading-relaxed">
                    <strong className="text-foreground">Resumen:</strong>
                  </p>
                  <ul className="list-disc list-inside mt-2 space-y-2 text-muted-foreground ml-4">
                    <li><strong className="text-foreground">Península:</strong> Envío GRATIS en 24-48h</li>
                    <li><strong className="text-foreground">Baleares:</strong> Envío GRATIS en 48-72h</li>
                    <li><strong className="text-foreground">Canarias:</strong> €9.95 en 5-7 días laborables</li>
                    <li><strong className="text-foreground">Ceuta/Melilla:</strong> €9.95 en 5-7 días laborables</li>
                  </ul>
                  <p className="text-sm text-muted-foreground mt-4">
                    RefurbSwap no se hace responsable de retrasos causados por el transportista, direcciones incorrectas proporcionadas por el cliente, o ausencias del destinatario en el momento de la entrega.
                  </p>
                </div>

                {/* Derecho de Desistimiento */}
                <div className="bg-blue-50 dark:bg-blue-950/20 p-6 rounded-lg border-2 border-blue-200 dark:border-blue-800">
                  <h2 className="text-2xl font-bold text-foreground mb-4 flex items-center">
                    <RotateCcw className="w-6 h-6 mr-2 text-blue-600 dark:text-blue-400" />
                    7. Derecho de Desistimiento (14 días)
                  </h2>
                  <p className="text-muted-foreground leading-relaxed mb-4">
                    Conforme al artículo 102 del TRLGDCU, tienes derecho a desistir del contrato en un plazo de <strong className="text-foreground">14 días naturales</strong> desde la recepción del producto, sin necesidad de justificación.
                  </p>
                  
                  <h3 className="text-lg font-semibold text-foreground mt-6 mb-3">Procedimiento:</h3>
                  <ol className="list-decimal list-inside space-y-2 text-muted-foreground ml-4">
                    <li>Notificar la decisión antes de que transcurran los 14 días</li>
                    <li>Enviar el producto en perfecto estado con todos sus accesorios y embalaje original</li>
                    <li>Recibir confirmación de recepción</li>
                    <li>Reembolso en un máximo de 14 días desde la devolución</li>
                  </ol>

                  <div className="mt-4 p-4 bg-white dark:bg-slate-900 rounded-lg">
                    <p className="text-sm font-semibold text-foreground mb-2">Contacto para devoluciones:</p>
                    <p><strong className="text-foreground">Email:</strong> devoluciones@refurbswap.com</p>
                    <p><strong className="text-foreground">Dirección postal:</strong> RefurbSwap S.L., C/ Ejemplo 123, 28001 Madrid</p>
                  </div>

                  <div className="mt-4 p-4 bg-amber-50 dark:bg-amber-950/30 rounded-lg border border-amber-300 dark:border-amber-700">
                    <p className="text-sm text-amber-900 dark:text-amber-200">
                      <AlertCircle className="w-4 h-4 inline mr-1" />
                      <strong>Excepciones:</strong> El producto debe estar sin usar, con el precinto original intacto y en su embalaje original. No se aceptan devoluciones de productos dañados por uso indebido.
                    </p>
                  </div>

                  <p className="text-sm text-muted-foreground mt-4">
                    Los gastos de devolución corren por cuenta del cliente, salvo que el producto sea defectuoso o no se corresponda con lo solicitado. Para más información, consulta nuestra <Link href="/returns" className="text-primary hover:underline font-semibold">Política de Devoluciones</Link>.
                  </p>
                </div>

                {/* Garantías */}
                <div>
                  <h2 className="text-2xl font-bold text-foreground mb-4 flex items-center">
                    <Shield className="w-6 h-6 mr-2 text-primary" />
                    8. Garantías
                  </h2>
                  
                  <h3 className="text-lg font-semibold text-foreground mb-3">8.1 Garantía legal (2 años)</h3>
                  <p className="text-muted-foreground leading-relaxed mb-4">
                    Conforme al artículo 119 del TRLGDCU, todos los productos tienen una <strong className="text-foreground">garantía legal de 2 años</strong> contra defectos de conformidad. Durante los primeros 6 meses, se presume que el defecto ya existía en el momento de la entrega.
                  </p>

                  <h3 className="text-lg font-semibold text-foreground mt-6">8.2 Garantía comercial de RefurbSwap</h3>
                  <p className="text-muted-foreground leading-relaxed mb-4">
                    Adicionalmente a la garantía legal, RefurbSwap ofrece una <strong className="text-foreground">garantía comercial de 12 meses</strong> que cubre:
                  </p>
                  <ul className="list-disc list-inside space-y-2 text-muted-foreground ml-4">
                    <li>Defectos de fabricación</li>
                    <li>Fallos de batería (si la salud es inferior al 80%)</li>
                    <li>Problemas de hardware no causados por el usuario</li>
                    <li>Reparación o sustitución sin coste adicional</li>
                  </ul>

                  <p className="text-sm text-muted-foreground mt-4">
                    <strong className="text-foreground">Exclusiones:</strong> Daños por caídas, líquidos, manipulación no autorizada o uso indebido.
                  </p>

                  <p className="text-sm text-muted-foreground mt-4">
                    Para hacer uso de la garantía, contacta con nuestro servicio de atención al cliente en <strong className="text-foreground">garantia@refurbswap.com</strong>
                  </p>
                </div>

                {/* Propiedad Intelectual */}
                <div>
                  <h2 className="text-2xl font-bold text-foreground mb-4">9. Propiedad Intelectual e Industrial</h2>
                  <p className="text-muted-foreground leading-relaxed">
                    Todos los contenidos de este sitio web (textos, imágenes, logotipos, diseños, código fuente, etc.) son propiedad de RefurbSwap o de sus proveedores de contenido y están protegidos por las leyes españolas e internacionales de propiedad intelectual e industrial.
                  </p>
                  <p className="text-muted-foreground leading-relaxed mt-4">
                    Queda prohibida la reproducción, distribución, comunicación pública y transformación de cualquier contenido sin autorización expresa de RefurbSwap.
                  </p>
                  <div className="mt-4 p-4 bg-muted/50 rounded-lg">
                    <p className="text-sm text-muted-foreground">
                      <strong>Marcas comerciales:</strong> Apple, iPhone, iPad y otros productos Apple son marcas registradas de Apple Inc. RefurbSwap no está afiliado con Apple Inc.
                    </p>
                  </div>
                </div>

                {/* Responsabilidad */}
                <div>
                  <h2 className="text-2xl font-bold text-foreground mb-4">10. Limitación de Responsabilidad</h2>
                  <p className="text-muted-foreground leading-relaxed mb-4">
                    RefurbSwap actuará con la diligencia debida en la prestación de sus servicios. No obstante:
                  </p>
                  <p className="text-muted-foreground leading-relaxed mb-4">
                    RefurbSwap no será responsable de:
                  </p>
                  <ul className="list-disc list-inside space-y-2 text-muted-foreground ml-4">
                    <li>Interrupciones del servicio por mantenimiento o causas ajenas</li>
                    <li>Errores en la información proporcionada por terceros</li>
                    <li>Daños causados por virus informáticos</li>
                    <li>Uso indebido de los productos por parte del usuario</li>
                  </ul>
                  <p className="text-muted-foreground leading-relaxed mt-4">
                    RefurbSwap se compromete a ejercer la máxima diligencia en el cumplimiento de sus obligaciones contractuales, pero no puede garantizar la disponibilidad continua del sitio web ni la ausencia de errores técnicos.
                  </p>
                </div>

                {/* Protección de Datos */}
                <div className="bg-purple-50 dark:bg-purple-950/20 p-6 rounded-lg border-2 border-purple-200 dark:border-purple-800">
                  <h2 className="text-2xl font-bold text-foreground mb-4">11. Protección de Datos Personales</h2>
                  <p className="text-muted-foreground leading-relaxed mb-4">
                    RefurbSwap trata tus datos personales conforme al Reglamento (UE) 2016/679 (RGPD) y la Ley Orgánica 3/2018 de Protección de Datos Personales y garantía de los derechos digitales (LOPDGDD).
                  </p>
                  <p className="text-muted-foreground leading-relaxed mb-4">
                    <strong className="text-foreground">Responsable del tratamiento:</strong> RefurbSwap S.L.
                  </p>
                  <p className="text-muted-foreground leading-relaxed mb-4">
                    <strong className="text-foreground">Finalidades:</strong> Gestión de pedidos, atención al cliente, envío de comunicaciones comerciales (con tu consentimiento).
                  </p>
                  <p className="text-muted-foreground leading-relaxed">
                    <strong className="text-foreground">Tus derechos:</strong> Acceso, rectificación, supresión, limitación, portabilidad y oposición al tratamiento de tus datos. Contacto: <strong className="text-foreground">privacidad@refurbswap.com</strong>
                  </p>
                  <p className="text-sm text-muted-foreground mt-4">
                    Para más información, consulta nuestra <Link href="/privacy" className="text-primary hover:underline font-semibold">Política de Privacidad</Link> completa.
                  </p>
                </div>

                {/* Modificaciones */}
                <div>
                  <h2 className="text-2xl font-bold text-foreground mb-4">12. Modificaciones</h2>
                  <p className="text-muted-foreground leading-relaxed">
                    RefurbSwap se reserva el derecho a modificar estos Términos y Condiciones en cualquier momento. Las modificaciones entrarán en vigor desde su publicación en el sitio web.
                  </p>
                  <p className="text-muted-foreground leading-relaxed mt-4">
                    Se recomienda revisar periódicamente esta página para estar informado de cualquier cambio.
                  </p>
                </div>

                {/* Ley Aplicable */}
                <div>
                  <h2 className="text-2xl font-bold text-foreground mb-4">13. Ley Aplicable y Jurisdicción</h2>
                  <p className="text-muted-foreground leading-relaxed mb-4">
                    Estos Términos y Condiciones se rigen por la legislación española.
                  </p>
                  <p className="text-muted-foreground leading-relaxed">
                    Para la resolución de cualquier controversia, las partes se someten, con renuncia expresa a cualquier otro fuero, a los Juzgados y Tribunales de Madrid (España).
                  </p>
                  <p className="text-sm text-muted-foreground mt-4">
                    Los consumidores podrán presentar sus reclamaciones ante las plataformas de resolución de litigios en línea de la Unión Europea: <a href="https://ec.europa.eu/consumers/odr" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">https://ec.europa.eu/consumers/odr</a>
                  </p>
                </div>

                {/* Contacto */}
                <div className="bg-gradient-to-r from-primary/10 to-secondary/10 p-6 rounded-lg border-2 border-primary/20">
                  <h2 className="text-2xl font-bold text-foreground mb-4 flex items-center">
                    <Mail className="w-6 h-6 mr-2 text-primary" />
                    14. Contacto
                  </h2>
                  <p className="text-muted-foreground mb-4">
                    Para cualquier consulta sobre estos Términos y Condiciones, puedes contactarnos:
                  </p>
                  <div className="space-y-2 text-muted-foreground">
                    <p><strong className="text-foreground">Email general:</strong> info@refurbswap.com</p>
                    <p><strong className="text-foreground">Devoluciones:</strong> devoluciones@refurbswap.com</p>
                    <p><strong className="text-foreground">Garantía:</strong> garantia@refurbswap.com</p>
                    <p><strong className="text-foreground">Teléfono:</strong> +34 900 123 456 (L-V 9:00-18:00)</p>
                  </div>
                </div>

                {/* Fecha */}
                <div className="text-center pt-6 border-t border-border">
                  <p className="text-sm text-muted-foreground">
                    Última actualización: 14 de octubre de 2025
                  </p>
                </div>

              </CardContent>
            </Card>

            {/* Quick Links */}
            <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Link href="/privacy">
                <Card className="hover:shadow-lg transition-all duration-200 cursor-pointer border-2 hover:border-primary/50">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base flex items-center">
                      <Shield className="w-5 h-5 mr-2 text-primary" />
                      Privacidad
                    </CardTitle>
                  </CardHeader>
                </Card>
              </Link>
              <Link href="/shipping">
                <Card className="hover:shadow-lg transition-all duration-200 cursor-pointer border-2 hover:border-primary/50">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base flex items-center">
                      <Truck className="w-5 h-5 mr-2 text-primary" />
                      Envíos
                    </CardTitle>
                  </CardHeader>
                </Card>
              </Link>
              <Link href="/returns">
                <Card className="hover:shadow-lg transition-all duration-200 cursor-pointer border-2 hover:border-primary/50">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base flex items-center">
                      <RotateCcw className="w-5 h-5 mr-2 text-primary" />
                      Devoluciones
                    </CardTitle>
                  </CardHeader>
                </Card>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
