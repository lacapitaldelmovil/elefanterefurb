/**
 * Financing Option Component - Opción de Financiación en Checkout
 * 
 * Permite al usuario:
 * - Ver planes de financiación disponibles
 * - Calcular cuotas mensuales en tiempo real
 * - Solicitar financiación con datos personales
 * - Ver resultado de aprobación instantánea
 */

import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { usePrice } from "@/hooks/use-price";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { CheckCircle2, CreditCard, DollarSign, Calendar, TrendingUp, AlertCircle } from "lucide-react";

interface FinancingPlan {
  id: number;
  name: string;
  months: number;
  interestRate: number;
  minAmount: number;
  maxAmount: number;
  downPaymentPercentage: number;
  active: boolean;
}

interface FinancingQuote {
  planId: number;
  plan: FinancingPlan;
  totalAmount: number;
  downPayment: number;
  financedAmount: number;
  monthlyPayment: number;
  totalInterest: number;
  totalWithInterest: number;
}

interface FinancingApplication {
  id: number;
  status: "approved" | "pending" | "rejected";
  monthlyPayment: number;
  rejectionReason?: string;
}

interface FinancingOptionProps {
  totalAmount: number;
  orderId: string;
  onFinancingSelected: (data: any) => void;
  onSkip: () => void;
}

export default function FinancingOption({ 
  totalAmount, 
  orderId,
  onFinancingSelected, 
  onSkip 
}: FinancingOptionProps) {
  const { format: formatPrice } = usePrice();
  const { toast } = useToast();
  
  const [selectedPlanId, setSelectedPlanId] = useState<number | null>(null);
  const [showApplicationForm, setShowApplicationForm] = useState(false);
  const [formData, setFormData] = useState({
    monthlyIncome: "",
    employmentStatus: "employed",
    employmentYears: "",
    currentDebts: "",
  });

  // Obtener planes disponibles
  const { data: plans = [], isLoading: plansLoading } = useQuery({
    queryKey: [`/api/financing/plans`, totalAmount],
    queryFn: async () => {
      const response = await apiRequest("GET", `/api/financing/plans?amount=${totalAmount}`);
      return response.json() as Promise<FinancingPlan[]>;
    },
  });

  // Obtener cotización del plan seleccionado
  const { data: quote, isLoading: quoteLoading } = useQuery<FinancingQuote | null>({
    queryKey: [`/api/financing/quote`, totalAmount, selectedPlanId],
    queryFn: async () => {
      if (!selectedPlanId) return null;
      const response = await apiRequest("POST", "/api/financing/quote", {
        totalAmount,
        planId: selectedPlanId,
      });
      return response.json() as Promise<FinancingQuote>;
    },
    enabled: !!selectedPlanId,
  });

  // Solicitar financiación
  const applyMutation = useMutation<FinancingApplication, Error, any>({
    mutationFn: async (applicationData: any) => {
      const response = await apiRequest("POST", "/api/financing/apply", applicationData);
      return response.json() as Promise<FinancingApplication>;
    },
    onSuccess: (data) => {
      if (data.status === "approved") {
        toast({
          title: "¡Financiación Aprobada! 🎉",
          description: `Tu solicitud ha sido aprobada. Cuota mensual: ${formatPrice(data.monthlyPayment)}`,
        });
        onFinancingSelected(data);
      } else if (data.status === "pending") {
        toast({
          title: "Solicitud en Revisión",
          description: "Tu solicitud está siendo revisada. Te contactaremos pronto.",
        });
      } else {
        toast({
          title: "Solicitud Rechazada",
          description: data.rejectionReason || "No pudimos aprobar tu solicitud en este momento.",
          variant: "destructive",
        });
      }
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Hubo un problema al procesar tu solicitud.",
        variant: "destructive",
      });
    },
  });

  const handleSubmitApplication = () => {
    if (!quote) return;
    
    const application = {
      orderId,
      planId: selectedPlanId,
      totalAmount,
      downPayment: quote.downPayment,
      financedAmount: quote.financedAmount,
      monthlyPayment: quote.monthlyPayment,
      months: quote.plan.months,
      interestRate: quote.plan.interestRate,
      totalWithInterest: quote.totalWithInterest,
      monthlyIncome: parseFloat(formData.monthlyIncome),
      employmentStatus: formData.employmentStatus,
      currentDebts: parseFloat(formData.currentDebts || "0"),
      creditScore: undefined, // Optional field
    };

    applyMutation.mutate(application);
  };

  if (plansLoading) {
    return (
      <Card>
        <CardContent className="p-8 text-center">
          <div className="animate-pulse">Cargando opciones de financiación...</div>
        </CardContent>
      </Card>
    );
  }

  if (plans.length === 0) {
    return (
      <Card>
        <CardContent className="p-8 text-center space-y-4">
          <AlertCircle className="w-12 h-12 mx-auto text-muted-foreground" />
          <div>
            <h3 className="font-semibold text-lg">Sin opciones de financiación</h3>
            <p className="text-sm text-muted-foreground">
              El monto de tu compra no califica para financiación.
            </p>
          </div>
          <Button onClick={onSkip}>Continuar con pago completo</Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CreditCard className="w-5 h-5" />
            Opciones de Financiación
          </CardTitle>
          <CardDescription>
            Compra tu iPhone a crédito con planes flexibles sin comprometer tu presupuesto
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Planes disponibles */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {plans.map((plan) => (
              <button
                key={plan.id}
                onClick={() => {
                  setSelectedPlanId(plan.id);
                  setShowApplicationForm(false);
                }}
                className={`relative p-4 border-2 rounded-lg text-left transition-all hover:shadow-md ${
                  selectedPlanId === plan.id
                    ? "border-primary bg-primary/5"
                    : "border-border hover:border-primary/50"
                }`}
              >
                {plan.interestRate === 0 && (
                  <Badge className="absolute -top-2 -right-2" variant="secondary">
                    Sin Intereses
                  </Badge>
                )}
                <div className="font-semibold text-lg">{plan.name}</div>
                <div className="text-sm text-muted-foreground mt-1">
                  {plan.months} meses • {plan.interestRate}% anual
                </div>
                <div className="text-xs text-muted-foreground mt-2">
                  Enganche: {plan.downPaymentPercentage}%
                </div>
                {selectedPlanId === plan.id && (
                  <CheckCircle2 className="absolute bottom-3 right-3 w-5 h-5 text-primary" />
                )}
              </button>
            ))}
          </div>

          {/* Cotización del plan seleccionado */}
          {quote && !showApplicationForm && (
            <Card className="bg-primary/5 border-primary/20">
              <CardContent className="p-6 space-y-4">
                <h3 className="font-semibold text-lg flex items-center gap-2">
                  <DollarSign className="w-5 h-5" />
                  Resumen de Financiación
                </h3>
                
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <div className="text-sm text-muted-foreground">Total de la compra</div>
                    <div className="text-2xl font-bold">{formatPrice(quote.totalAmount)}</div>
                  </div>
                  
                  <div>
                    <div className="text-sm text-muted-foreground">Enganche inicial</div>
                    <div className="text-2xl font-bold text-primary">
                      {formatPrice(quote.downPayment)}
                    </div>
                  </div>
                </div>

                <Separator />

                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Monto financiado</span>
                    <span className="font-semibold">{formatPrice(quote.financedAmount)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Plazo</span>
                    <span className="font-semibold">{quote.plan.months} meses</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Tasa de interés</span>
                    <span className="font-semibold">{quote.plan.interestRate}% anual</span>
                  </div>
                  <div className="flex justify-between text-lg font-bold text-primary">
                    <span>Cuota mensual</span>
                    <span>{formatPrice(quote.monthlyPayment)}</span>
                  </div>
                </div>

                <Separator />

                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Total a pagar</span>
                    <span>{formatPrice(quote.totalWithInterest + quote.downPayment)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Intereses totales</span>
                    <span>{formatPrice(quote.totalInterest)}</span>
                  </div>
                </div>

                <div className="flex gap-2 pt-2">
                  <Button
                    onClick={() => setShowApplicationForm(true)}
                    className="flex-1"
                  >
                    <Calendar className="w-4 h-4 mr-2" />
                    Solicitar Financiación
                  </Button>
                  <Button onClick={onSkip} variant="outline">
                    Pago completo
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Formulario de solicitud */}
          {showApplicationForm && quote && (
            <Card>
              <CardHeader>
                <CardTitle>Información para Evaluación Crediticia</CardTitle>
                <CardDescription>
                  Completa estos datos para procesar tu solicitud de financiación
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="monthlyIncome">Ingreso Mensual *</Label>
                    <Input
                      id="monthlyIncome"
                      type="number"
                      placeholder="2500"
                      value={formData.monthlyIncome}
                      onChange={(e) =>
                        setFormData({ ...formData, monthlyIncome: e.target.value })
                      }
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="employmentStatus">Estado Laboral *</Label>
                    <Select
                      value={formData.employmentStatus}
                      onValueChange={(value) =>
                        setFormData({ ...formData, employmentStatus: value })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="employed">Empleado</SelectItem>
                        <SelectItem value="self-employed">Autónomo</SelectItem>
                        <SelectItem value="student">Estudiante</SelectItem>
                        <SelectItem value="unemployed">Desempleado</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="employmentYears">Años de Empleo *</Label>
                    <Input
                      id="employmentYears"
                      type="number"
                      placeholder="3"
                      value={formData.employmentYears}
                      onChange={(e) =>
                        setFormData({ ...formData, employmentYears: e.target.value })
                      }
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="currentDebts">Deudas Actuales</Label>
                    <Input
                      id="currentDebts"
                      type="number"
                      placeholder="0"
                      value={formData.currentDebts}
                      onChange={(e) =>
                        setFormData({ ...formData, currentDebts: e.target.value })
                      }
                    />
                    <p className="text-xs text-muted-foreground">
                      Suma de todas tus deudas mensuales
                    </p>
                  </div>
                </div>

                <div className="flex gap-2 pt-4">
                  <Button
                    onClick={handleSubmitApplication}
                    disabled={
                      !formData.monthlyIncome ||
                      !formData.employmentYears ||
                      applyMutation.isPending
                    }
                    className="flex-1"
                  >
                    {applyMutation.isPending ? (
                      "Procesando..."
                    ) : (
                      <>
                        <TrendingUp className="w-4 h-4 mr-2" />
                        Enviar Solicitud
                      </>
                    )}
                  </Button>
                  <Button
                    onClick={() => setShowApplicationForm(false)}
                    variant="outline"
                    disabled={applyMutation.isPending}
                  >
                    Volver
                  </Button>
                </div>

                <p className="text-xs text-muted-foreground">
                  * Al enviar la solicitud, aceptas que evaluemos tu información crediticia.
                  Procesamiento instantáneo en la mayoría de casos.
                </p>
              </CardContent>
            </Card>
          )}
        </CardContent>
      </Card>

      {!showApplicationForm && (
        <div className="flex justify-center">
          <Button onClick={onSkip} variant="ghost">
            Prefiero pagar el total ahora →
          </Button>
        </div>
      )}
    </div>
  );
}
