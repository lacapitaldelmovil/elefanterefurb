import { Link } from "wouter";
import { useMemo } from "react";
import { useSEO } from "@/hooks/use-seo";
import { useRegion } from "@/hooks/use-region";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { RotateCcw, Shield, Calendar, Package, Mail, AlertCircle, CheckCircle } from "lucide-react";
import { generateOrganizationSchema, generateBreadcrumbSchema } from "@/lib/schema-org";
import { SchemaOrg } from "@/components/seo/schema-org";

export default function Returns() {
  const { region } = useRegion();
  
  useSEO({
    title: "Devoluciones y Garantía | RefurbSwap",
    description: "Política de devoluciones de 14 días y garantía de 12 meses en RefurbSwap. Proceso simple y reembolso completo.",
    keywords: "devoluciones, garantía, reembolso, 14 días, desistimiento, RefurbSwap",
  });

  // Schema.org
  const organizationSchema = useMemo(() => generateOrganizationSchema(window.location.origin), []);
  const breadcrumbSchema = useMemo(() => generateBreadcrumbSchema([
    { name: 'Inicio', url: window.location.origin },
    { name: 'Devoluciones y Garantía', url: `${window.location.origin}/returns` }
  ]), []);

  return (
    <div className="min-h-screen bg-gradient-to-b from-background via-background to-muted/20">
      {/* Schema.org JSON-LD */}
      <SchemaOrg schema={organizationSchema} />
      <SchemaOrg schema={breadcrumbSchema} />
      {/* Hero */}
      <section className="relative py-16 sm:py-20 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-orange-500/5 via-transparent to-purple-500/5" />
        <div className="container mx-auto px-4 relative z-10">
          <div className="max-w-4xl mx-auto text-center">
            <Badge className="mb-4 text-sm px-4 py-1.5">
              <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
              Devoluciones y Garantía
            </Badge>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-foreground mb-6">
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-600 to-purple-600">14 días</span> para cambiar de opinión
            </h1>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Devolución fácil + Garantía de 12 meses. Compra con total confianza.
            </p>
          </div>
        </div>
      </section>

      {/* Content */}
      <section className="py-12 sm:py-16">
        <div className="container mx-auto px-4">
          <div className="max-w-5xl mx-auto space-y-8">
            
            {/* Derecho de Desistimiento */}
            <Card className="shadow-xl border-2 bg-gradient-to-br from-orange-50 to-amber-50 dark:from-orange-950/20 dark:to-amber-950/20">
              <CardContent className="p-6 sm:p-10">
                <h2 className="text-2xl font-bold text-foreground mb-4 flex items-center">
                  <Calendar className="w-6 h-6 mr-2 text-orange-600" />
                  1. Derecho de Desistimiento (14 días)
                </h2>
                <p className="text-muted-foreground leading-relaxed mb-4">
                  {region === 'spain' ? (
                    <>
                      Conforme al artículo 102 del <strong className="text-foreground">TRLGDCU</strong> (Texto Refundido de la Ley General para la Defensa de los Consumidores y Usuarios), tienes derecho a devolver tu compra en un plazo de <strong className="text-foreground">14 días naturales</strong> desde la recepción del producto, sin necesidad de justificación ni penalización.
                    </>
                  ) : (
                    <>
                      Conforme a la <strong className="text-foreground">Ley Federal de Protección al Consumidor</strong> y el artículo 56 de dicha ley, tienes derecho a devolver tu compra en un plazo de <strong className="text-foreground">5 días hábiles</strong> desde la recepción del producto, sin necesidad de justificación. Adicionalmente, RefurbSwap ofrece una garantía extendida de <strong className="text-foreground">14 días</strong> para mayor tranquilidad.
                    </>
                  )}
                </p>
                <div className="bg-white dark:bg-slate-900 p-4 rounded-lg mb-4">
                  <p className="text-sm font-semibold text-foreground">
                    ⏰ El plazo comienza a contar desde el día siguiente a la recepción física del producto
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Proceso de Devolución */}
            <Card className="shadow-xl border-2">
              <CardContent className="p-6 sm:p-10">
                <h2 className="text-2xl font-bold text-foreground mb-6 flex items-center">
                  <Package className="w-6 h-6 mr-2 text-orange-600" />
                  2. Proceso de Devolución
                </h2>
                <ol className="space-y-6">
                  <li className="flex items-start">
                    <div className="flex-shrink-0 w-10 h-10 rounded-full bg-orange-600 text-white flex items-center justify-center font-bold mr-4 text-lg">1</div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-foreground mb-2">Notifica tu decisión</h3>
                      <p className="text-sm text-muted-foreground mb-3">
                        Antes de que transcurran los 14 días, comunícanos tu intención de devolver el producto:
                      </p>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div className="bg-muted/50 p-3 rounded-lg">
                          <p className="text-xs font-semibold text-foreground mb-1">📧 Por email</p>
                          <p className="text-sm">Envía un correo a <strong className="text-foreground">devoluciones@refurbswap.com</strong> indicando:
                          </p>
                          <ul className="text-xs text-muted-foreground mt-2 space-y-1 ml-4 list-disc list-inside">
                            <li>Número de pedido</li>
                            <li>Producto a devolver</li>
                            <li>Motivo (opcional)</li>
                          </ul>
                        </div>
                        <div className="bg-muted/50 p-3 rounded-lg">
                          <p className="text-xs font-semibold text-foreground mb-1">✉️ Por correo postal</p>
                          <p className="text-sm">Envía una carta a: RefurbSwap S.L., Dpto. Devoluciones, C/ Ejemplo 123, 28001 Madrid</p>
                        </div>
                      </div>
                    </div>
                  </li>
                  
                  <li className="flex items-start">
                    <div className="flex-shrink-0 w-10 h-10 rounded-full bg-orange-600 text-white flex items-center justify-center font-bold mr-4 text-lg">2</div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-foreground mb-2">Recibe autorización</h3>
                      <p className="text-sm text-muted-foreground">
                        Te responderemos en un plazo máximo de <strong className="text-foreground">24 horas laborables</strong> con:
                      </p>
                      <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground ml-4 mt-2">
                        <li>Número de autorización de devolución (RMA)</li>
                        <li>Dirección de envío</li>
                        <li>Instrucciones de embalaje</li>
                      </ul>
                    </div>
                  </li>

                  <li className="flex items-start">
                    <div className="flex-shrink-0 w-10 h-10 rounded-full bg-orange-600 text-white flex items-center justify-center font-bold mr-4 text-lg">3</div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-foreground mb-2">Prepara el envío</h3>
                      <p className="text-sm text-muted-foreground mb-3">
                        El producto debe devolverse:
                      </p>
                      <div className="bg-amber-50 dark:bg-amber-950/20 p-4 rounded-lg border border-amber-200 dark:border-amber-800">
                        <ul className="space-y-2 text-sm text-amber-900 dark:text-amber-200">
                          <li className="flex items-start">
                            <CheckCircle className="w-4 h-4 mr-2 mt-0.5 flex-shrink-0" />
                            <span><strong>Sin usar:</strong> El iPhone debe estar en perfecto estado, sin marcas de uso</span>
                          </li>
                          <li className="flex items-start">
                            <CheckCircle className="w-4 h-4 mr-2 mt-0.5 flex-shrink-0" />
                            <span><strong>Embalaje original:</strong> Con todos los accesorios, manuales y cajas</span>
                          </li>
                          <li className="flex items-start">
                            <CheckCircle className="w-4 h-4 mr-2 mt-0.5 flex-shrink-0" />
                            <span><strong>Precinto intacto:</strong> Si el precinto de fábrica está roto, el producto no debe haber sido usado</span>
                          </li>
                          <li className="flex items-start">
                            <CheckCircle className="w-4 h-4 mr-2 mt-0.5 flex-shrink-0" />
                            <span><strong>Limpio:</strong> Sin datos personales (restaura el dispositivo de fábrica)</span>
                          </li>
                        </ul>
                      </div>
                    </div>
                  </li>

                  <li className="flex items-start">
                    <div className="flex-shrink-0 w-10 h-10 rounded-full bg-orange-600 text-white flex items-center justify-center font-bold mr-4 text-lg">4</div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-foreground mb-2">Envía el producto</h3>
                      <p className="text-sm text-muted-foreground mb-2">
                        Envía el paquete a la dirección indicada:
                      </p>
                      <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground ml-4">
                        <li>Usa un método de envío con seguimiento</li>
                        <li>Incluye el número RMA dentro del paquete</li>
                        <li>Conserva el justificante de envío</li>
                      </ul>
                      <div className="mt-3 p-3 bg-blue-50 dark:bg-blue-950/20 rounded-lg border border-blue-200 dark:border-blue-800">
                        <p className="text-xs text-blue-900 dark:text-blue-200">
                          💡 <strong>Importante:</strong> Los gastos de devolución corren por cuenta del cliente, salvo que el producto sea defectuoso o no se corresponda con lo solicitado.
                        </p>
                      </div>
                    </div>
                  </li>

                  <li className="flex items-start">
                    <div className="flex-shrink-0 w-10 h-10 rounded-full bg-orange-600 text-white flex items-center justify-center font-bold mr-4 text-lg">5</div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-foreground mb-2">Inspección</h3>
                      <p className="text-sm text-muted-foreground">
                        Una vez recibido el producto, nuestro equipo técnico realizará una inspección para verificar su estado. Este proceso tarda <strong className="text-foreground">24-48h laborables</strong>.
                      </p>
                    </div>
                  </li>

                  <li className="flex items-start">
                    <div className="flex-shrink-0 w-10 h-10 rounded-full bg-green-600 text-white flex items-center justify-center font-bold mr-4 text-lg">6</div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-foreground mb-2">Reembolso</h3>
                      <p className="text-sm text-muted-foreground mb-3">
                        Si todo está correcto, procesaremos el reembolso:
                      </p>
                      <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground ml-4">
                        <li><strong className="text-foreground">Método:</strong> Al mismo método de pago original</li>
                        <li><strong className="text-foreground">Plazo:</strong> 3-5 días laborables (depende de tu banco)</li>
                        <li><strong className="text-foreground">Importe:</strong> Importe total del producto (no incluye gastos de devolución)</li>
                      </ul>
                      <div className="mt-3 p-3 bg-green-50 dark:bg-green-950/20 rounded-lg border border-green-200 dark:border-green-800">
                        <p className="text-xs text-green-900 dark:text-green-200">
                          <strong>Nota:</strong> El plazo máximo legal para el reembolso es de 14 días naturales desde que recuperamos el producto. RefurbSwap se compromete a procesarlo en 24-48h laborables tras la inspección.
                        </p>
                      </div>
                    </div>
                  </li>
                </ol>
              </CardContent>
            </Card>

            {/* Garantía Legal */}
            <Card className="shadow-xl border-2 bg-gradient-to-br from-blue-50 to-purple-50 dark:from-blue-950/20 dark:to-purple-950/20">
              <CardContent className="p-6 sm:p-10">
                <h2 className="text-2xl font-bold text-foreground mb-4 flex items-center">
                  <Shield className="w-6 h-6 mr-2 text-blue-600" />
                  3. Garantía Legal (2 años)
                </h2>
                <p className="text-muted-foreground leading-relaxed mb-4">
                  Todos los productos de RefurbSwap cuentan con la <strong className="text-foreground">garantía legal de 2 años</strong> establecida en el artículo 119 del TRLGDCU, que cubre cualquier falta de conformidad que exista en el momento de la entrega.
                </p>
                
                <h3 className="text-lg font-semibold text-foreground mt-6 mb-3">¿Qué cubre?</h3>
                <ul className="list-disc list-inside space-y-2 text-muted-foreground ml-4">
                  <li>Defectos de fabricación</li>
                  <li>Fallos de hardware no causados por el usuario</li>
                  <li>Problemas de batería (si cae por debajo del 80% sin uso indebido)</li>
                  <li>Cualquier falta de conformidad con lo anunciado</li>
                </ul>

                <h3 className="text-lg font-semibold text-foreground mt-6 mb-3">Primeros 6 meses</h3>
                <div className="bg-white dark:bg-slate-900 p-4 rounded-lg">
                  <p className="text-sm">Se presume que el defecto ya existía en el momento de la entrega. RefurbSwap debe probar lo contrario.</p>
                </div>

                <h3 className="text-lg font-semibold text-foreground mt-6 mb-3">Meses 7-24</h3>
                <div className="bg-white dark:bg-slate-900 p-4 rounded-lg">
                  <p className="text-sm">El consumidor debe demostrar que el defecto existía en el momento de la entrega.</p>
                </div>
              </CardContent>
            </Card>

            {/* Garantía Comercial */}
            <Card className="shadow-xl border-2">
              <CardContent className="p-6 sm:p-10">
                <h2 className="text-2xl font-bold text-foreground mb-4 flex items-center">
                  <Shield className="w-6 h-6 mr-2 text-purple-600" />
                  4. Garantía Comercial RefurbSwap (12 meses)
                </h2>
                <p className="text-muted-foreground leading-relaxed mb-4">
                  Adicionalmente a la garantía legal, RefurbSwap ofrece una <strong className="text-foreground">garantía comercial de 12 meses</strong> desde la fecha de entrega, que incluye:
                </p>
                <ul className="list-disc list-inside space-y-2 text-muted-foreground ml-4 mb-6">
                  <li>Reparación o sustitución sin coste adicional</li>
                  <li>Soporte técnico prioritario</li>
                  <li>Recogida y entrega gratuita para reparaciones</li>
                  <li>Dispositivo de sustitución temporal (según disponibilidad)</li>
                </ul>

                <h3 className="text-lg font-semibold text-foreground mb-3">Cómo hacer uso de la garantía:</h3>
                <ol className="list-decimal list-inside space-y-2 text-muted-foreground ml-4">
                  <li>Contacta con nuestro servicio técnico: <strong className="text-foreground">garantia@refurbswap.com</strong> o +34 900 123 456</li>
                  <li>Describe el problema con el máximo detalle posible</li>
                  <li>Proporciona fotos/vídeos si es necesario</li>
                  <li>Recibe instrucciones de envío o diagnóstico remoto</li>
                  <li>Enviamos dispositivo reparado o nuevo en un plazo máximo de 10 días laborables</li>
                </ol>

                <div className="mt-6 p-4 bg-purple-50 dark:bg-purple-950/20 rounded-lg border border-purple-200 dark:border-purple-800">
                  <p className="text-sm text-purple-900 dark:text-purple-200">
                    ⚡ <strong>Reparación Express:</strong> En muchos casos, podemos diagnosticar y solucionar el problema en 24-48h.
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Exclusiones */}
            <Card className="shadow-xl border-2 bg-red-50 dark:bg-red-950/20 border-red-200 dark:border-red-800">
              <CardContent className="p-6 sm:p-10">
                <h2 className="text-2xl font-bold text-foreground mb-4 flex items-center">
                  <AlertCircle className="w-6 h-6 mr-2 text-red-600" />
                  5. Exclusiones de la Garantía
                </h2>
                <p className="text-muted-foreground mb-4">
                  La garantía NO cubre:
                </p>
                <ul className="space-y-3">
                  <li className="flex items-start">
                    <span className="text-red-600 font-bold mr-2">✗</span>
                    <span className="text-muted-foreground"><strong className="text-foreground">Daños accidentales:</strong> Caídas, golpes, pantallas rotas, líquidos derramados</span>
                  </li>
                  <li className="flex items-start">
                    <span className="text-red-600 font-bold mr-2">✗</span>
                    <span className="text-muted-foreground"><strong className="text-foreground">Uso indebido:</strong> Manipulación no autorizada, jailbreak, modificaciones de hardware</span>
                  </li>
                  <li className="flex items-start">
                    <span className="text-red-600 font-bold mr-2">✗</span>
                    <span className="text-muted-foreground"><strong className="text-foreground">Desgaste normal:</strong> Arañazos superficiales, decoloración por uso prolongado, desgaste de batería por uso normal</span>
                  </li>
                  <li className="flex items-start">
                    <span className="text-red-600 font-bold mr-2">✗</span>
                    <span className="text-muted-foreground"><strong className="text-foreground">Reparaciones de terceros:</strong> Dispositivos abiertos o reparados por talleres no autorizados</span>
                  </li>
                  <li className="flex items-start">
                    <span className="text-red-600 font-bold mr-2">✗</span>
                    <span className="text-muted-foreground"><strong className="text-foreground">Accesorios no originales:</strong> Cables, cargadores o auriculares no suministrados por RefurbSwap</span>
                  </li>
                  <li className="flex items-start">
                    <span className="text-red-600 font-bold mr-2">✗</span>
                    <span className="text-muted-foreground"><strong className="text-foreground">Software:</strong> Problemas causados por apps de terceros, virus o configuraciones incorrectas</span>
                  </li>
                </ul>
              </CardContent>
            </Card>

            {/* Contacto */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card className="shadow-xl border-2 bg-gradient-to-br from-orange-500/10 to-amber-500/10">
                <CardContent className="p-6">
                  <h3 className="font-bold text-foreground mb-3 flex items-center">
                    <RotateCcw className="w-5 h-5 mr-2 text-orange-600" />
                    Devoluciones
                  </h3>
                  <div className="space-y-2 text-sm">
                    <p className="text-sm"><strong className="text-foreground">Email:</strong> devoluciones@refurbswap.com</p>
                    <p className="text-sm"><strong className="text-foreground">Teléfono:</strong> +34 900 123 456</p>
                    <p className="text-sm"><strong className="text-foreground">Horario:</strong> L-V 9:00-18:00</p>
                  </div>
                </CardContent>
              </Card>

              <Card className="shadow-xl border-2 bg-gradient-to-br from-blue-500/10 to-purple-500/10">
                <CardContent className="p-6">
                  <h3 className="font-bold text-foreground mb-3 flex items-center">
                    <Shield className="w-5 h-5 mr-2 text-blue-600" />
                    Garantía
                  </h3>
                  <div className="space-y-2 text-sm">
                    <p className="text-sm"><strong className="text-foreground">Email:</strong> garantia@refurbswap.com</p>
                    <p className="text-sm"><strong className="text-foreground">Teléfono:</strong> +34 900 123 456</p>
                    <p className="text-sm"><strong className="text-foreground">Horario:</strong> L-V 9:00-18:00</p>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Fecha */}
            <div className="text-center pt-6">
              <p className="text-sm text-muted-foreground">
                Última actualización: 14 de octubre de 2025
              </p>
            </div>

          </div>
        </div>
      </section>
    </div>
  );
}
