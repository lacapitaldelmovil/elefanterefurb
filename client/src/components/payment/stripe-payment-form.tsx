import { useState } from "react";
import { PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { CreditCard, Shield, Lock } from "lucide-react";

interface StripePaymentFormProps {
  clientSecret: string;
  onPaymentSuccess: (paymentIntentId: string) => void;
  onPaymentError: (error: string) => void;
  isProcessing: boolean;
  orderTotal: number;
  billingCountry: string;
  currency?: 'EUR' | 'MXN';
}

export function StripePaymentForm({
  clientSecret,
  onPaymentSuccess,
  onPaymentError,
  isProcessing,
  orderTotal,
  billingCountry,
  currency = 'EUR'
}: StripePaymentFormProps) {
  const stripe = useStripe();
  const elements = useElements();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string>("");

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!stripe || !elements) {
      onPaymentError("Stripe no está disponible. Por favor, recarga la página.");
      return;
    }

    setIsSubmitting(true);
    setErrorMessage("");

    try {
      // Confirm the payment with Stripe
      const { error, paymentIntent } = await stripe.confirmPayment({
        elements,
        confirmParams: {
          return_url: `${window.location.origin}/order-confirmation`,
          payment_method_data: {
            billing_details: {
              address: {
                country: billingCountry,
              },
            },
          },
        },
        redirect: 'if_required',
      });

      if (error) {
        console.error("Payment confirmation error:", error);
        setErrorMessage(error.message || "Error al procesar el pago");
        onPaymentError(error.message || "Error al procesar el pago");
        setIsSubmitting(false);
      } else if (paymentIntent && paymentIntent.status === 'succeeded') {
        onPaymentSuccess(paymentIntent.id);
      } else {
        setErrorMessage("El pago no se completó correctamente");
        onPaymentError("El pago no se completó correctamente");
        setIsSubmitting(false);
      }
    } catch (err) {
      console.error("Payment error:", err);
      const message = err instanceof Error ? err.message : "Error inesperado al procesar el pago";
      setErrorMessage(message);
      onPaymentError(message);
      setIsSubmitting(false);
    }
  };

  return (
    <Card className="w-full max-w-2xl mx-auto" data-testid="stripe-payment-card">
      <CardHeader className="space-y-1">
        <CardTitle className="text-2xl font-bold flex items-center gap-2">
          <CreditCard className="w-6 h-6" />
          Pago Seguro
        </CardTitle>
        <div className="flex items-center gap-4 text-sm text-muted-foreground">
          <div className="flex items-center gap-1">
            <Shield className="w-4 h-4" />
            <span>Seguro SSL</span>
          </div>
          <div className="flex items-center gap-1">
            <Lock className="w-4 h-4" />
            <span>Encriptado 256-bit</span>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Payment Element - Shows all available payment methods */}
          <div className="space-y-2">
            <PaymentElement 
              options={{
                layout: {
                  type: 'tabs',
                  defaultCollapsed: false,
                  radios: false,
                  spacedAccordionItems: true
                },
                wallets: {
                  applePay: 'auto',
                  googlePay: 'auto',
                },
              }}
            />
          </div>

          {errorMessage && (
            <Alert variant="destructive">
              <AlertDescription>{errorMessage}</AlertDescription>
            </Alert>
          )}

          {/* Payment summary */}
          <div className="bg-muted/50 rounded-lg p-4 space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Total a pagar</span>
              <span className="text-lg font-bold" data-testid="payment-total">
                {currency === 'MXN' ? `$${orderTotal.toFixed(2)} MXN` : `€${orderTotal.toFixed(2)}`}
              </span>
            </div>
            <p className="text-xs text-muted-foreground">
              Tu pago será procesado de forma segura
            </p>
          </div>

          {/* Submit button */}
          <Button
            type="submit"
            className="w-full bg-primary hover:bg-primary/90 text-primary-foreground py-3 text-base font-semibold"
            disabled={!stripe || isSubmitting || isProcessing}
            data-testid="button-pay-now"
          >
            {isSubmitting || isProcessing ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                Procesando pago...
              </>
            ) : (
              currency === 'MXN' 
                ? `Pagar $${orderTotal.toFixed(2)} MXN`
                : `Pagar €${orderTotal.toFixed(2)}`
            )}
          </Button>

          {/* Payment methods notice */}
          <div className="space-y-2">
            <p className="text-xs text-muted-foreground text-center">
              Acepta tarjetas de crédito/débito, Apple Pay, Google Pay, Klarna y más
            </p>
            <p className="text-xs text-muted-foreground text-center">
              Tus datos de pago están protegidos con encriptación de nivel bancario.
              Powered by Stripe.
            </p>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
