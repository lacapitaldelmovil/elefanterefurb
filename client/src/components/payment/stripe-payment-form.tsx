import { useState } from "react";
import { CardElement, useStripe, useElements } from '@stripe/react-stripe-js';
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
}

const cardElementOptions = {
  style: {
    base: {
      fontSize: '16px',
      color: 'hsl(var(--foreground))',
      backgroundColor: 'hsl(var(--background))',
      '::placeholder': {
        color: 'hsl(var(--muted-foreground))',
      },
      fontFamily: 'Inter, system-ui, sans-serif',
      fontSmoothing: 'antialiased',
    },
    invalid: {
      color: 'hsl(var(--destructive))',
      iconColor: 'hsl(var(--destructive))',
    },
  },
  hidePostalCode: false,
};

export function StripePaymentForm({
  clientSecret,
  onPaymentSuccess,
  onPaymentError,
  isProcessing,
  orderTotal
}: StripePaymentFormProps) {
  const stripe = useStripe();
  const elements = useElements();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [cardError, setCardError] = useState<string>("");

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!stripe || !elements) {
      onPaymentError("Stripe no está disponible. Por favor, recarga la página.");
      return;
    }

    const cardElement = elements.getElement(CardElement);
    if (!cardElement) {
      onPaymentError("Formulario de tarjeta no encontrado. Por favor, recarga la página.");
      return;
    }

    setIsSubmitting(true);
    setCardError("");

    try {
      // Confirm the payment with Stripe
      const { error, paymentIntent } = await stripe.confirmCardPayment(clientSecret, {
        payment_method: {
          card: cardElement,
        }
      });

      if (error) {
        console.error("Payment confirmation error:", error);
        
        // Handle specific error types
        if (error.type === 'card_error' || error.type === 'validation_error') {
          setCardError(error.message || "Error en los datos de la tarjeta");
        } else {
          onPaymentError(error.message || "Error procesando el pago");
        }
      } else if (paymentIntent && paymentIntent.status === 'succeeded') {
        console.log("Payment succeeded:", paymentIntent.id);
        onPaymentSuccess(paymentIntent.id);
      } else {
        onPaymentError("El pago no se completó correctamente");
      }
    } catch (error) {
      console.error("Unexpected payment error:", error);
      onPaymentError("Error inesperado procesando el pago");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCardChange = (event: any) => {
    setCardError(event.error ? event.error.message : "");
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <CreditCard className="w-5 h-5" />
          Información de pago
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Security badges */}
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

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Card Element */}
          <div className="space-y-2">
            <label className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
              Información de la tarjeta
            </label>
            <div 
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              data-testid="stripe-card-element"
            >
              <CardElement
                options={cardElementOptions}
                onChange={handleCardChange}
              />
            </div>
            {cardError && (
              <Alert variant="destructive">
                <AlertDescription>{cardError}</AlertDescription>
              </Alert>
            )}
          </div>

          {/* Payment summary */}
          <div className="bg-muted/50 rounded-lg p-4 space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Total a pagar</span>
              <span className="text-lg font-bold" data-testid="payment-total">€{orderTotal.toFixed(2)}</span>
            </div>
            <p className="text-xs text-muted-foreground">
              Tu tarjeta será cobrada inmediatamente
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
              `Pagar €${orderTotal.toFixed(2)}`
            )}
          </Button>

          {/* Payment security notice */}
          <p className="text-xs text-muted-foreground text-center">
            Tus datos de pago están protegidos con encriptación de nivel bancario.
            Powered by Stripe.
          </p>
        </form>
      </CardContent>
    </Card>
  );
}