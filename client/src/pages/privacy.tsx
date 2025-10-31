import { Link } from "wouter";
import { useMemo } from "react";
import { useSEO } from "@/hooks/use-seo";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Shield, Eye, Lock, UserCheck, Mail, AlertTriangle } from "lucide-react";
import { generateOrganizationSchema, generateBreadcrumbSchema } from "@/lib/schema-org";
import { SchemaOrg } from "@/components/seo/schema-org";

export default function Privacy() {
  useSEO({
    title: "Política de Privacidad | RefurbSwap",
    description: "Política de privacidad y protección de datos de RefurbSwap conforme al RGPD y LOPDGDD.",
    keywords: "privacidad, protección de datos, RGPD, LOPDGDD, cookies, RefurbSwap",
  });

  // Schema.org
  const organizationSchema = useMemo(() => generateOrganizationSchema(window.location.origin), []);
  const breadcrumbSchema = useMemo(() => generateBreadcrumbSchema([
    { name: 'Inicio', url: window.location.origin },
    { name: 'Política de Privacidad', url: `${window.location.origin}/privacy` }
  ]), []);

  return (
    <div className="min-h-screen bg-gradient-to-b from-background via-background to-muted/20">
      {/* Schema.org JSON-LD */}
      <SchemaOrg schema={organizationSchema} />
      <SchemaOrg schema={breadcrumbSchema} />
      {/* Hero */}
      <section className="relative py-16 sm:py-20 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-purple-500/5 via-transparent to-blue-500/5" />
        <div className="container mx-auto px-4 relative z-10">
          <div className="max-w-4xl mx-auto text-center">
            <Badge className="mb-4 text-sm px-4 py-1.5">
              <Shield className="w-3.5 h-3.5 mr-1.5" />
              RGPD & LOPDGDD
            </Badge>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-foreground mb-6">
              Política de <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-600 to-blue-600">Privacidad</span>
            </h1>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Tu privacidad es nuestra prioridad. Protegemos tus datos conforme a la legislación europea y española.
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
                    <Eye className="w-6 h-6 mr-2 text-purple-600" />
                    1. Introducción
                  </h2>
                  <p className="text-muted-foreground leading-relaxed">
                    En <strong className="text-foreground">RefurbSwap</strong>, tu privacidad es nuestra prioridad. Esta Política de Privacidad explica cómo recopilamos, usamos, compartimos y protegemos tu información personal en cumplimiento de:
                  </p>
                  <ul className="list-disc list-inside mt-4 space-y-2 text-muted-foreground ml-4">
                    <li><strong className="text-foreground">Reglamento (UE) 2016/679 (RGPD):</strong> Reglamento General de Protección de Datos</li>
                    <li><strong className="text-foreground">LO 3/2018 (LOPDGDD):</strong> Ley Orgánica de Protección de Datos y garantía de los derechos digitales</li>
                    <li><strong className="text-foreground">Ley 34/2002 (LSSI):</strong> Ley de Servicios de la Sociedad de la Información</li>
                  </ul>
                </div>

                {/* Responsable */}
                <div className="bg-purple-50 dark:bg-purple-950/20 p-6 rounded-lg border-2 border-purple-200 dark:border-purple-800">
                  <h2 className="text-2xl font-bold text-foreground mb-4">2. Responsable del Tratamiento</h2>
                  <div className="space-y-2 text-muted-foreground">
                    <p><strong className="text-foreground">Identidad:</strong> RefurbSwap S.L.</p>
                    <p><strong className="text-foreground">NIF:</strong> B-12345678</p>
                    <p><strong className="text-foreground">Domicilio:</strong> Calle Ejemplo, 123, 28001 Madrid, España</p>
                    <p><strong className="text-foreground">Correo electrónico:</strong> privacidad@refurbswap.com</p>
                    <p><strong className="text-foreground">Teléfono:</strong> +34 900 123 456</p>
                    <p><strong className="text-foreground">Delegado de Protección de Datos (DPD):</strong> dpo@refurbswap.com</p>
                  </div>
                </div>

                {/* Datos que recopilamos */}
                <div>
                  <h2 className="text-2xl font-bold text-foreground mb-4 flex items-center">
                    <Lock className="w-6 h-6 mr-2 text-purple-600" />
                    3. Datos que Recopilamos
                  </h2>
                  
                  <h3 className="text-lg font-semibold text-foreground mt-6 mb-3">3.1 Datos de identificación y contacto</h3>
                  <ul className="list-disc list-inside space-y-2 text-muted-foreground ml-4">
                    <li>Nombre y apellidos</li>
                    <li>Dirección de correo electrónico</li>
                    <li>Número de teléfono</li>
                    <li>Dirección postal de envío y facturación</li>
                    <li>DNI/NIE (para facturación)</li>
                  </ul>

                  <h3 className="text-lg font-semibold text-foreground mt-6 mb-3">3.2 Datos de navegación</h3>
                  <ul className="list-disc list-inside space-y-2 text-muted-foreground ml-4">
                    <li>Dirección IP</li>
                    <li>Tipo de navegador y dispositivo</li>
                    <li>Páginas visitadas y tiempo de navegación</li>
                    <li>Fuente de referencia</li>
                  </ul>

                  <h3 className="text-lg font-semibold text-foreground mt-6 mb-3">3.3 Datos de transacción</h3>
                  <ul className="list-disc list-inside space-y-2 text-muted-foreground ml-4">
                    <li>Historial de pedidos</li>
                    <li>Productos adquiridos</li>
                    <li>Importes pagados</li>
                    <li>Método de pago (sin guardar datos de tarjeta completos)</li>
                  </ul>

                  <h3 className="text-lg font-semibold text-foreground mt-6 mb-3">3.4 Cookies y tecnologías similares</h3>
                  <ul className="list-disc list-inside space-y-2 text-muted-foreground ml-4">
                    <li>Cookies técnicas (necesarias para el funcionamiento)</li>
                    <li>Cookies analíticas (Google Analytics con IP anonimizada)</li>
                    <li>Cookies de preferencias (idioma, tema)</li>
                  </ul>
                </div>

                {/* Finalidades */}
                <div>
                  <h2 className="text-2xl font-bold text-foreground mb-4">4. Finalidades del Tratamiento</h2>
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse border border-border">
                      <thead>
                        <tr className="bg-muted">
                          <th className="border border-border p-3 text-left font-semibold">Finalidad</th>
                          <th className="border border-border p-3 text-left font-semibold">Base legal</th>
                          <th className="border border-border p-3 text-left font-semibold">Conservación</th>
                        </tr>
                      </thead>
                      <tbody className="text-sm">
                        <tr>
                          <td className="border border-border p-3">Gestión de pedidos y entregas</td>
                          <td className="border border-border p-3">Ejecución del contrato</td>
                          <td className="border border-border p-3">6 años (obligación fiscal)</td>
                        </tr>
                        <tr className="bg-muted/50">
                          <td className="border border-border p-3">Atención al cliente</td>
                          <td className="border border-border p-3">Ejecución del contrato</td>
                          <td className="border border-border p-3">Mientras dure la relación</td>
                        </tr>
                        <tr>
                          <td className="border border-border p-3">Envío de newsletter</td>
                          <td className="border border-border p-3">Consentimiento</td>
                          <td className="border border-border p-3">Hasta que retires consentimiento</td>
                        </tr>
                        <tr className="bg-muted/50">
                          <td className="border border-border p-3">Análisis de navegación</td>
                          <td className="border border-border p-3">Interés legítimo</td>
                          <td className="border border-border p-3">2 años (datos anonimizados)</td>
                        </tr>
                        <tr>
                          <td className="border border-border p-3">Cumplimiento legal (facturación)</td>
                          <td className="border border-border p-3">Obligación legal</td>
                          <td className="border border-border p-3">6 años (Ley General Tributaria)</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Destinatarios */}
                <div>
                  <h2 className="text-2xl font-bold text-foreground mb-4">5. Destinatarios de tus Datos</h2>
                  <p className="text-muted-foreground leading-relaxed mb-4">
                    RefurbSwap puede compartir tu información con:
                  </p>
                  <ul className="list-disc list-inside space-y-3 text-muted-foreground ml-4">
                    <li>
                      <strong className="text-foreground">Pasarelas de pago (Stripe):</strong> Para procesar pagos de forma segura. Stripe cumple con PCI DSS Level 1.
                    </li>
                    <li>
                      <strong className="text-foreground">Empresas de mensajería (SEUR, Correos):</strong> Para gestionar envíos y entregas.
                    </li>
                    <li>
                      <strong className="text-foreground">Proveedores de hosting (AWS):</strong> Para almacenar datos de forma segura en servidores ubicados en la UE.
                    </li>
                    <li>
                      <strong className="text-foreground">Herramientas de email marketing (si das consentimiento):</strong> Para enviar comunicaciones comerciales.
                    </li>
                    <li>
                      <strong className="text-foreground">Administraciones públicas:</strong> Cuando sea obligatorio por ley (Agencia Tributaria, etc.).
                    </li>
                  </ul>
                  <p className="text-sm text-muted-foreground mt-4">
                    Todos los proveedores están sujetos a acuerdos de confidencialidad y cumplen con el RGPD. No vendemos ni cedemos tus datos a terceros con fines comerciales.
                  </p>
                </div>

                {/* Transferencias internacionales */}
                <div className="bg-blue-50 dark:bg-blue-950/20 p-6 rounded-lg border border-blue-200 dark:border-blue-800">
                  <h2 className="text-2xl font-bold text-foreground mb-4">6. Transferencias Internacionales</h2>
                  <p className="text-muted-foreground leading-relaxed mb-4">
                    Algunos de nuestros proveedores pueden estar ubicados fuera del Espacio Económico Europeo (EEE). En estos casos:
                  </p>
                  <ul className="list-disc list-inside space-y-2 text-muted-foreground ml-4">
                    <li>Utilizamos cláusulas contractuales tipo aprobadas por la Comisión Europea</li>
                    <li>Verificamos que el país de destino ofrezca un nivel adecuado de protección</li>
                    <li>Aplicamos medidas de seguridad adicionales (cifrado, seudonimización)</li>
                  </ul>
                  <p className="text-sm text-muted-foreground mt-4">
                    Ejemplo: Stripe procesa datos en EE.UU. bajo cláusulas contractuales tipo (SCC) y certificación Privacy Shield.
                  </p>
                </div>

                {/* Derechos */}
                <div>
                  <h2 className="text-2xl font-bold text-foreground mb-4 flex items-center">
                    <UserCheck className="w-6 h-6 mr-2 text-purple-600" />
                    7. Tus Derechos (ARCO-POL)
                  </h2>
                  <p className="text-muted-foreground leading-relaxed mb-4">
                    Conforme al RGPD, tienes derecho a:
                  </p>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                    <div className="bg-muted/50 p-4 rounded-lg">
                      <h3 className="font-semibold text-foreground mb-2 flex items-center">
                        <Eye className="w-4 h-4 mr-2 text-purple-600" />
                        Acceso
                      </h3>
                      <p className="text-sm text-muted-foreground">Solicitar una copia de tus datos personales</p>
                    </div>
                    <div className="bg-muted/50 p-4 rounded-lg">
                      <h3 className="font-semibold text-foreground mb-2">Rectificación</h3>
                      <p className="text-sm text-muted-foreground">Corregir datos inexactos o incompletos</p>
                    </div>
                    <div className="bg-muted/50 p-4 rounded-lg">
                      <h3 className="font-semibold text-foreground mb-2">Supresión</h3>
                      <p className="text-sm text-muted-foreground">Eliminar tus datos cuando ya no sean necesarios</p>
                    </div>
                    <div className="bg-muted/50 p-4 rounded-lg">
                      <h3 className="font-semibold text-foreground mb-2">Limitación</h3>
                      <p className="text-sm text-muted-foreground">Restringir el uso de tus datos en ciertos casos</p>
                    </div>
                    <div className="bg-muted/50 p-4 rounded-lg">
                      <h3 className="font-semibold text-foreground mb-2">Portabilidad</h3>
                      <p className="text-sm text-muted-foreground">Recibir tus datos en formato estructurado (JSON, CSV)</p>
                    </div>
                    <div className="bg-muted/50 p-4 rounded-lg">
                      <h3 className="font-semibold text-foreground mb-2">Oposición</h3>
                      <p className="text-sm text-muted-foreground">Oponerte al tratamiento por interés legítimo</p>
                    </div>
                  </div>

                  <h3 className="text-lg font-semibold text-foreground mt-6 mb-3">Cómo ejercer tus derechos:</h3>
                  <p className="text-muted-foreground leading-relaxed mb-4">
                    Puedes ejercer tus derechos de forma gratuita enviando un email a <strong className="text-foreground">privacidad@refurbswap.com</strong> con:
                  </p>
                  <ul className="list-disc list-inside space-y-2 text-muted-foreground ml-4">
                    <li>Asunto: "Ejercicio de derechos RGPD"</li>
                    <li>Nombre completo y correo electrónico asociado a tu cuenta</li>
                    <li>Copia de tu DNI/NIE para verificar tu identidad</li>
                    <li>Descripción del derecho que deseas ejercer</li>
                  </ul>
                  <p className="text-sm text-muted-foreground mt-4">
                    <strong>Plazo de respuesta:</strong> Responderemos en un plazo máximo de 1 mes desde la recepción de tu solicitud. Este plazo podrá prorrogarse 2 meses más en casos complejos.
                  </p>
                </div>

                {/* Seguridad */}
                <div>
                  <h2 className="text-2xl font-bold text-foreground mb-4 flex items-center">
                    <Lock className="w-6 h-6 mr-2 text-purple-600" />
                    8. Medidas de Seguridad
                  </h2>
                  <p className="text-muted-foreground leading-relaxed mb-4">
                    RefurbSwap implementa medidas técnicas y organizativas para proteger tus datos:
                  </p>
                  <ul className="list-disc list-inside space-y-2 text-muted-foreground ml-4">
                    <li><strong className="text-foreground">Cifrado SSL/TLS:</strong> Todas las comunicaciones están cifradas</li>
                    <li><strong className="text-foreground">Contraseñas hasheadas:</strong> Utilizamos algoritmos seguros (bcrypt)</li>
                    <li><strong className="text-foreground">Acceso restringido:</strong> Solo personal autorizado puede acceder a datos personales</li>
                    <li><strong className="text-foreground">Auditorías periódicas:</strong> Revisiones de seguridad y actualizaciones constantes</li>
                    <li><strong className="text-foreground">Backups encriptados:</strong> Copias de seguridad diarias en servidores seguros</li>
                    <li><strong className="text-foreground">Firewall y protección DDoS:</strong> Infraestructura protegida contra ataques</li>
                  </ul>
                  <div className="mt-4 p-4 bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 rounded-lg">
                    <p className="text-sm text-amber-900 dark:text-amber-200 flex items-start">
                      <AlertTriangle className="w-4 h-4 mr-2 mt-0.5 flex-shrink-0" />
                      <span>
                        A pesar de nuestras medidas de seguridad, ningún sistema es 100% seguro. En caso de brecha de seguridad que afecte a tus datos, te notificaremos en un plazo máximo de 72 horas conforme al RGPD.
                      </span>
                    </p>
                  </div>
                </div>

                {/* Menores */}
                <div>
                  <h2 className="text-2xl font-bold text-foreground mb-4">9. Menores de Edad</h2>
                  <p className="text-muted-foreground leading-relaxed">
                    RefurbSwap no está dirigido a menores de 18 años. No recopilamos intencionadamente datos de menores sin el consentimiento de sus padres o tutores legales.
                  </p>
                  <p className="text-muted-foreground leading-relaxed mt-4">
                    Si eres padre/madre/tutor y crees que tu hijo/a menor de edad nos ha proporcionado información personal, contacta con nosotros en <strong className="text-foreground">privacidad@refurbswap.com</strong> para eliminar dichos datos.
                  </p>
                </div>

                {/* Reclamaciones */}
                <div className="bg-red-50 dark:bg-red-950/20 p-6 rounded-lg border-2 border-red-200 dark:border-red-800">
                  <h2 className="text-2xl font-bold text-foreground mb-4">10. Derecho a Reclamar</h2>
                  <p className="text-muted-foreground leading-relaxed mb-4">
                    Si consideras que el tratamiento de tus datos personales vulnera el RGPD o la LOPDGDD, tienes derecho a presentar una reclamación ante la autoridad de control:
                  </p>
                  <div className="bg-white dark:bg-slate-900 p-4 rounded-lg space-y-2">
                    <p className="font-semibold text-foreground">Agencia Española de Protección de Datos (AEPD)</p>
                    <p className="text-sm text-muted-foreground">C/ Jorge Juan, 6, 28001 Madrid</p>
                    <p className="text-sm text-muted-foreground">Teléfono: +34 901 100 099</p>
                    <p className="text-sm text-muted-foreground">Web: <a href="https://www.aepd.es" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">www.aepd.es</a></p>
                    <p className="text-sm text-muted-foreground">Sede electrónica: <a href="https://sedeagpd.gob.es" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">sedeagpd.gob.es</a></p>
                  </div>
                  <p className="text-sm text-muted-foreground mt-4">
                    Antes de presentar una reclamación, te recomendamos contactar con nuestro DPD para intentar resolver cualquier incidencia de forma amistosa.
                  </p>
                </div>

                {/* Contacto */}
                <div className="bg-gradient-to-r from-purple-500/10 to-blue-500/10 p-6 rounded-lg border-2 border-purple-200/50 dark:border-purple-800/50">
                  <h2 className="text-2xl font-bold text-foreground mb-4 flex items-center">
                    <Mail className="w-6 h-6 mr-2 text-purple-600" />
                    11. Contacto
                  </h2>
                  <p className="text-muted-foreground mb-4">
                    Para cualquier consulta sobre esta Política de Privacidad o sobre el tratamiento de tus datos:
                  </p>
                  <div className="space-y-2 text-muted-foreground">
                    <p><strong className="text-foreground">Delegado de Protección de Datos (DPD):</strong> dpo@refurbswap.com</p>
                    <p><strong className="text-foreground">Email general de privacidad:</strong> privacidad@refurbswap.com</p>
                    <p><strong className="text-foreground">Dirección postal:</strong> RefurbSwap S.L., C/ Ejemplo 123, 28001 Madrid</p>
                    <p><strong className="text-foreground">Teléfono:</strong> +34 900 123 456</p>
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
          </div>
        </div>
      </section>
    </div>
  );
}
