import { Link } from "wouter";
import { useSEO } from "@/hooks/use-seo";
import { useRegion } from "@/hooks/use-region";
import { usePrice } from "@/hooks/use-price";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Truck, Package, MapPin, Clock, AlertCircle, Mail } from "lucide-react";

export default function Shipping() {
  const { region } = useRegion();
  const { format: formatPrice } = usePrice();
  
  useSEO({
    title: "Política de Envíos | RefurbSwap",
    description: "Información sobre envíos, plazos de entrega y costes en RefurbSwap. Envío gratuito en 24-48h en península.",
    keywords: "envíos, entregas, plazos, costes envío, transporte, RefurbSwap",
  });

  return (
    <div className="min-h-screen bg-gradient-to-b from-background via-background to-muted/20">
      {/* Hero */}
      <section className="relative py-16 sm:py-20 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 via-transparent to-green-500/5" />
        <div className="container mx-auto px-4 relative z-10">
          <div className="max-w-4xl mx-auto text-center">
            <Badge className="mb-4 text-sm px-4 py-1.5">
              <Truck className="w-3.5 h-3.5 mr-1.5" />
              Envíos y Entregas
            </Badge>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-foreground mb-6">
              Política de <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-green-600">Envíos</span>
            </h1>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              {region === 'spain' 
                ? 'Envío GRATIS en península en 24-48h. Entrega rápida y segura con empresas de confianza.'
                : 'Envío express disponible en CDMX. Entrega rápida y segura en todo México.'}
            </p>
          </div>
        </div>
      </section>

      {/* Content */}
      <section className="py-12 sm:py-16">
        <div className="container mx-auto px-4">
          <div className="max-w-5xl mx-auto space-y-8">
            
            {/* Zonas y plazos */}
            <Card className="shadow-xl border-2">
              <CardContent className="p-6 sm:p-10">
                <h2 className="text-2xl font-bold text-foreground mb-6 flex items-center">
                  <MapPin className="w-6 h-6 mr-2 text-blue-600" />
                  Zonas de Envío y Plazos
                </h2>
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse border border-border">
                    <thead>
                      <tr className="bg-muted">
                        <th className="border border-border p-3 text-left font-semibold">Zona</th>
                        <th className="border border-border p-3 text-left font-semibold">Coste</th>
                        <th className="border border-border p-3 text-left font-semibold">Plazo</th>
                        <th className="border border-border p-3 text-left font-semibold">Transportista</th>
                      </tr>
                    </thead>
                    <tbody className="text-sm">
                      {region === 'spain' ? (
                        <>
                          <tr className="bg-green-50 dark:bg-green-950/20">
                            <td className="border border-border p-3 font-semibold">Península</td>
                            <td className="border border-border p-3">
                              <Badge variant="default" className="bg-green-600">GRATIS</Badge>
                            </td>
                            <td className="border border-border p-3">24-48h laborables</td>
                            <td className="border border-border p-3">SEUR / Correos Express</td>
                          </tr>
                          <tr>
                            <td className="border border-border p-3 font-semibold">Baleares</td>
                            <td className="border border-border p-3">
                              <Badge variant="default" className="bg-green-600">GRATIS</Badge>
                            </td>
                            <td className="border border-border p-3">48-72h laborables</td>
                            <td className="border border-border p-3">SEUR</td>
                          </tr>
                          <tr className="bg-muted/50">
                            <td className="border border-border p-3 font-semibold">Canarias</td>
                            <td className="border border-border p-3 font-semibold text-orange-600">{formatPrice(9.95)}</td>
                            <td className="border border-border p-3">5-7 días laborables</td>
                            <td className="border border-border p-3">Correos / SEUR</td>
                          </tr>
                          <tr>
                            <td className="border border-border p-3 font-semibold">Ceuta y Melilla</td>
                            <td className="border border-border p-3 font-semibold text-orange-600">{formatPrice(9.95)}</td>
                            <td className="border border-border p-3">5-7 días laborables</td>
                            <td className="border border-border p-3">Correos</td>
                          </tr>
                        </>
                      ) : (
                        <>
                          <tr className="bg-green-50 dark:bg-green-950/20">
                            <td className="border border-border p-3 font-semibold">Ciudad de México</td>
                            <td className="border border-border p-3">
                              <Badge variant="default" className="bg-green-600">GRATIS</Badge>
                            </td>
                            <td className="border border-border p-3">24-48h hábiles</td>
                            <td className="border border-border p-3">DHL / Estafeta</td>
                          </tr>
                          <tr>
                            <td className="border border-border p-3 font-semibold">Zona Metropolitana</td>
                            <td className="border border-border p-3">
                              <Badge variant="default" className="bg-green-600">GRATIS</Badge>
                            </td>
                            <td className="border border-border p-3">48-72h hábiles</td>
                            <td className="border border-border p-3">Estafeta / FedEx</td>
                          </tr>
                          <tr className="bg-muted/50">
                            <td className="border border-border p-3 font-semibold">Nacional</td>
                            <td className="border border-border p-3 font-semibold text-orange-600">{formatPrice(15)}</td>
                            <td className="border border-border p-3">3-5 días hábiles</td>
                            <td className="border border-border p-3">DHL / Estafeta</td>
                          </tr>
                        </>
                      )}
                    </tbody>
                  </table>
                </div>
                <p className="text-sm text-muted-foreground mt-4 italic">
                  * Los plazos son orientativos y se calculan desde la confirmación del pedido. No incluyen fines de semana ni festivos.
                </p>
              </CardContent>
            </Card>

            {/* Proceso de envío */}
            <Card className="shadow-xl border-2">
              <CardContent className="p-6 sm:p-10">
                <h2 className="text-2xl font-bold text-foreground mb-6 flex items-center">
                  <Package className="w-6 h-6 mr-2 text-blue-600" />
                  Proceso de Envío
                </h2>
                <ol className="space-y-4">
                  <li className="flex items-start">
                    <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold mr-4">1</div>
                    <div>
                      <h3 className="font-semibold text-foreground mb-1">Confirmación del pedido</h3>
                      <p className="text-muted-foreground text-sm">Recibirás un email de confirmación con los detalles de tu compra</p>
                    </div>
                  </li>
                  <li className="flex items-start">
                    <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold mr-4">2</div>
                    <div>
                      <h3 className="font-semibold text-foreground mb-1">Preparación (2-6 horas)</h3>
                      <p className="text-muted-foreground text-sm">Nuestro equipo prepara tu pedido con máximo cuidado</p>
                    </div>
                  </li>
                  <li className="flex items-start">
                    <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold mr-4">3</div>
                    <div>
                      <h3 className="font-semibold text-foreground mb-1">Envío</h3>
                      <p className="text-muted-foreground text-sm">El pedido sale de nuestro almacén con número de seguimiento</p>
                    </div>
                  </li>
                  <li className="flex items-start">
                    <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold mr-4">4</div>
                    <div>
                      <h3 className="font-semibold text-foreground mb-1">Seguimiento</h3>
                      <p className="text-muted-foreground text-sm">Puedes rastrear tu pedido en tiempo real desde tu cuenta o el email de envío</p>
                    </div>
                  </li>
                  <li className="flex items-start">
                    <div className="flex-shrink-0 w-8 h-8 rounded-full bg-green-600 text-white flex items-center justify-center font-bold mr-4">5</div>
                    <div>
                      <h3 className="font-semibold text-foreground mb-1">¡Entregado!</h3>
                      <p className="text-muted-foreground text-sm">Firma la recepción y disfruta de tu nuevo iPhone</p>
                    </div>
                  </li>
                </ol>
              </CardContent>
            </Card>

            {/* Embalaje */}
            <Card className="shadow-xl border-2 bg-gradient-to-br from-blue-50 to-green-50 dark:from-blue-950/20 dark:to-green-950/20">
              <CardContent className="p-6 sm:p-10">
                <h2 className="text-2xl font-bold text-foreground mb-4">Embalaje Premium</h2>
                <p className="text-muted-foreground mb-4">
                  Todos nuestros envíos incluyen:
                </p>
                <ul className="list-disc list-inside space-y-2 text-muted-foreground ml-4">
                  <li><strong className="text-foreground">Caja RefurbSwap:</strong> Embalaje premium con protección acolchada</li>
                  <li><strong className="text-foreground">Plástico de burbujas:</strong> Protección adicional contra golpes</li>
                  <li><strong className="text-foreground">Precinto de seguridad:</strong> Garantía de que nadie ha abierto el paquete</li>
                  <li><strong className="text-foreground">Instrucciones:</strong> Guía rápida de configuración y garantía</li>
                </ul>
              </CardContent>
            </Card>

            {/* Seguimiento */}
            <Card className="shadow-xl border-2">
              <CardContent className="p-6 sm:p-10">
                <h2 className="text-2xl font-bold text-foreground mb-4 flex items-center">
                  <Clock className="w-6 h-6 mr-2 text-blue-600" />
                  Seguimiento del Pedido
                </h2>
                <p className="text-muted-foreground mb-4">
                  Una vez enviado tu pedido, recibirás:
                </p>
                <ul className="list-disc list-inside space-y-2 text-muted-foreground ml-4 mb-6">
                  <li>Email con número de seguimiento</li>
                  <li>Link directo al tracking de la empresa de transporte</li>
                  <li>Notificaciones SMS en el día de entrega (según transportista)</li>
                  <li>Actualización automática en tu cuenta de RefurbSwap</li>
                </ul>
                <div className="bg-blue-100 dark:bg-blue-900/30 p-4 rounded-lg border border-blue-300 dark:border-blue-700">
                  <p className="text-sm text-blue-900 dark:text-blue-200">
                    💡 <strong>Consejo:</strong> Puedes hacer seguimiento desde tu cuenta en <Link href="/orders" className="underline font-semibold">Mis Pedidos</Link>
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Recepción */}
            <Card className="shadow-xl border-2">
              <CardContent className="p-6 sm:p-10">
                <h2 className="text-2xl font-bold text-foreground mb-4">Instrucciones de Recepción</h2>
                <div className="space-y-4">
                  <div>
                    <h3 className="font-semibold text-foreground mb-2">✅ Antes de firmar:</h3>
                    <ul className="list-disc list-inside space-y-1 text-muted-foreground ml-4 text-sm">
                      <li>Inspecciona el estado externo del paquete</li>
                      <li>Verifica que el precinto de seguridad esté intacto</li>
                      <li>Comprueba que el destinatario y dirección son correctos</li>
                    </ul>
                  </div>
                  <div className="bg-amber-50 dark:bg-amber-950/20 p-4 rounded-lg border border-amber-200 dark:border-amber-800">
                    <p className="text-sm text-amber-900 dark:text-amber-200 flex items-start">
                      <AlertCircle className="w-4 h-4 mr-2 mt-0.5 flex-shrink-0" />
                      <span>
                        <strong>¿Paquete dañado?</strong> Si el paquete presenta daños evidentes, tienes derecho a rechazarlo. Contacta inmediatamente con nosotros en <strong>incidencias@refurbswap.com</strong> o +34 900 123 456.
                      </span>
                    </p>
                  </div>
                  <div>
                    <h3 className="font-semibold text-foreground mb-2">📦 Después de recibir:</h3>
                    <ul className="list-disc list-inside space-y-1 text-muted-foreground ml-4 text-sm">
                      <li>Abre el paquete con cuidado</li>
                      <li>Verifica que el contenido coincide con tu pedido</li>
                      <li>Comprueba el estado del iPhone</li>
                      <li>Guarda el embalaje durante los 14 días de desistimiento</li>
                    </ul>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Incidencias */}
            <Card className="shadow-xl border-2 bg-red-50 dark:bg-red-950/20 border-red-200 dark:border-red-800">
              <CardContent className="p-6 sm:p-10">
                <h2 className="text-2xl font-bold text-foreground mb-4 flex items-center">
                  <AlertCircle className="w-6 h-6 mr-2 text-red-600" />
                  Incidencias y Problemas
                </h2>
                
                <div className="space-y-6">
                  <div>
                    <h3 className="font-semibold text-foreground mb-2">📍 Dirección incorrecta</h3>
                    <p className="text-muted-foreground text-sm">
                      Si detectas un error en la dirección de envío, contacta inmediatamente con nosotros. Si el pedido ya ha sido enviado, podemos intentar modificar la dirección con el transportista (sin garantía de éxito). Los gastos adicionales correrán por cuenta del cliente.
                    </p>
                  </div>

                  <div>
                    <h3 className="font-semibold text-foreground mb-2">⏰ Retraso en la entrega</h3>
                    <p className="text-muted-foreground text-sm mb-2">
                      Si tu pedido no llega en el plazo estimado:
                    </p>
                    <ol className="list-decimal list-inside space-y-1 text-muted-foreground ml-4 text-sm">
                      <li>Verifica el estado en el tracking</li>
                      <li>Contacta con el transportista si hay información disponible</li>
                      <li>Si el retraso persiste, contacta con nosotros en <strong className="text-foreground">incidencias@refurbswap.com</strong></li>
                    </ol>
                  </div>

                  <div>
                    <h3 className="font-semibold text-foreground mb-2">📦 Paquete perdido o dañado</h3>
                    <p className="text-muted-foreground text-sm">
                      En el improbable caso de pérdida o daño durante el transporte:
                    </p>
                    <ul className="list-disc list-inside space-y-1 text-muted-foreground ml-4 text-sm mt-2">
                      <li>Notifícanos en las primeras 24h desde la entrega prevista</li>
                      <li>Abriremos una incidencia con el transportista</li>
                      <li>Procesaremos un reenvío o reembolso completo</li>
                      <li>RefurbSwap asume toda la responsabilidad hasta la entrega exitosa</li>
                    </ul>
                  </div>

                  <div className="bg-white dark:bg-slate-900 p-4 rounded-lg mt-4">
                    <p className="text-sm font-semibold text-foreground mb-2">
                      <strong>Todos los envíos están asegurados.</strong> RefurbSwap garantiza que recibirás tu producto o el reembolso completo.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Excepciones */}
            <Card className="shadow-xl border-2">
              <CardContent className="p-6 sm:p-10">
                <h2 className="text-2xl font-bold text-foreground mb-4">Excepciones y Condiciones Especiales</h2>
                <ul className="space-y-3 text-muted-foreground">
                  <li className="flex items-start">
                    <span className="text-primary font-bold mr-2">•</span>
                    <span><strong className="text-foreground">Festivos:</strong> Los plazos de entrega no incluyen festivos nacionales, autonómicos ni locales</span>
                  </li>
                  <li className="flex items-start">
                    <span className="text-primary font-bold mr-2">•</span>
                    <span><strong className="text-foreground">Pedidos de fin de semana:</strong> Los pedidos realizados después de las 14:00 del viernes se procesan el lunes</span>
                  </li>
                  <li className="flex items-start">
                    <span className="text-primary font-bold mr-2">•</span>
                    <span><strong className="text-foreground">Ausencias:</strong> Si no estás en casa, el transportista dejará un aviso. Tienes 7 días para recoger el paquete en la oficina más cercana. Después, el pedido se devuelve y se aplican gastos de reenvío</span>
                  </li>
                  <li className="flex items-start">
                    <span className="text-primary font-bold mr-2">•</span>
                    <span><strong className="text-foreground">Buzón de voz lleno:</strong> Asegúrate de tener espacio en tu buzón de voz para recibir llamadas del transportista</span>
                  </li>
                </ul>
              </CardContent>
            </Card>

            {/* Contacto */}
            <Card className="shadow-xl border-2 bg-gradient-to-r from-blue-500/10 to-green-500/10">
              <CardContent className="p-6 sm:p-10">
                <h2 className="text-2xl font-bold text-foreground mb-4 flex items-center">
                  <Mail className="w-6 h-6 mr-2 text-blue-600" />
                  Contacto - Envíos
                </h2>
                <p className="text-muted-foreground mb-4">
                  ¿Tienes dudas sobre tu envío? Contacta con nuestro equipo:
                </p>
                <div className="space-y-2 text-muted-foreground">
                  <p><strong className="text-foreground">Email:</strong> envios@refurbswap.com</p>
                  <p><strong className="text-foreground">Incidencias:</strong> incidencias@refurbswap.com</p>
                  <p><strong className="text-foreground">Teléfono:</strong> +34 900 123 456 (L-V 9:00-18:00)</p>
                  <p><strong className="text-foreground">Seguimiento:</strong> <Link href="/track" className="text-primary hover:underline">Rastrear mi pedido</Link></p>
                </div>
              </CardContent>
            </Card>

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
