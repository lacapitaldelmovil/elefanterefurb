import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Check, CreditCard, Info, Smartphone, Building2, Wallet } from "lucide-react";
import { Elements } from '@stripe/react-stripe-js';
import { stripePromise } from "@/lib/stripe";
import { StripePaymentForm } from "@/components/payment/stripe-payment-form";

interface PaymentMethod {
  id: string;
  name: string;
  type: string;
  provider: string;
}

interface PaymentStepProps {
  paymentMethod: PaymentMethod | null;
  clientSecret?: string;
  orderId: string;
  onBack: () => void;
  onSuccess: (paymentIntentId?: string) => void;
}

export function PaymentStep({ 
  paymentMethod, 
  clientSecret, 
  orderId, 
  onBack,
  onSuccess 
}: PaymentStepProps) {
  
  if (!paymentMethod) {
    return (
      <Alert>
        <AlertDescription>
          Por favor, selecciona un método de pago antes de continuar.
        </AlertDescription>
      </Alert>
    );
  }

  // Stripe payment (tarjeta)
  if (paymentMethod.provider === 'stripe' && clientSecret) {
    return (
      <div className="space-y-6">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center">
                <CreditCard className="w-6 h-6 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold text-lg">Pago con Tarjeta</h3>
                <p className="text-sm text-muted-foreground">Pago seguro procesado por Stripe</p>
              </div>
            </div>

            <Elements stripe={stripePromise} options={{ clientSecret }}>
              <StripePaymentForm 
                clientSecret={clientSecret}
                onPaymentSuccess={(paymentIntentId) => onSuccess(paymentIntentId)}
                onPaymentError={(error) => console.error(error)}
                isProcessing={false}
                orderTotal={0}
                billingCountry=""
                currency="EUR"
              />
            </Elements>
          </CardContent>
        </Card>

        <SecurityBadges />
      </div>
    );
  }

  // PayPal
  if (paymentMethod.provider === 'paypal') {
    return <PayPalPayment orderId={orderId} onBack={onBack} onSuccess={onSuccess} />;
  }

  // OXXO (Conekta)
  if (paymentMethod.provider === 'conekta') {
    return <OXXOPayment orderId={orderId} onBack={onBack} onSuccess={onSuccess} />;
  }

  // Mercado Pago
  if (paymentMethod.provider === 'mercadopago') {
    return <MercadoPagoPayment orderId={orderId} onBack={onBack} onSuccess={onSuccess} />;
  }

  // Bizum
  if (paymentMethod.provider === 'bizum') {
    return <BizumPayment orderId={orderId} onBack={onBack} onSuccess={onSuccess} />;
  }

  // Transferencia bancaria / SPEI
  if (paymentMethod.type === 'bank_transfer') {
    return <BankTransferPayment orderId={orderId} onBack={onBack} onSuccess={onSuccess} />;
  }

  return (
    <Alert>
      <AlertDescription>
        Método de pago no soportado: {paymentMethod.name}
      </AlertDescription>
    </Alert>
  );
}

// PayPal Payment Component
function PayPalPayment({ orderId, onBack, onSuccess }: { orderId: string; onBack: () => void; onSuccess: () => void }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handlePayPal = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await fetch(`/api/orders/${orderId}/pay-paypal`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });

      if (!response.ok) throw new Error('Error al iniciar pago PayPal');

      const data = await response.json();
      
      // Redirigir a PayPal
      if (data.approvalUrl) {
        window.location.href = data.approvalUrl;
      } else {
        // Modo dummy
        setTimeout(() => {
          onSuccess();
        }, 2000);
      }
    } catch (err) {
      setError('Error al procesar el pago con PayPal');
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardContent className="pt-6 space-y-6">
        <div className="text-center">
          <div className="w-20 h-20 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-4xl">🅿️</span>
          </div>
          <h3 className="text-xl font-semibold mb-2">Pago con PayPal</h3>
          <p className="text-muted-foreground mb-6">
            Serás redirigido a PayPal para completar tu pago de forma segura
          </p>
        </div>

        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <div className="space-y-3">
          <Button 
            onClick={handlePayPal} 
            disabled={loading}
            className="w-full bg-blue-600 hover:bg-blue-700"
          >
            {loading ? "Redirigiendo..." : "Continuar con PayPal"}
          </Button>
          <Button variant="outline" onClick={onBack} className="w-full">
            Volver
          </Button>
        </div>

        <div className="text-xs text-center text-muted-foreground">
          <p>Al continuar, aceptas los términos de servicio de PayPal</p>
        </div>
      </CardContent>
    </Card>
  );
}

// OXXO Payment Component
function OXXOPayment({ orderId, onBack, onSuccess }: { orderId: string; onBack: () => void; onSuccess: () => void }) {
  const [loading, setLoading] = useState(false);
  const [oxxoData, setOxxoData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const generateOxxo = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await fetch(`/api/orders/${orderId}/pay-oxxo`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });

      if (!response.ok) throw new Error('Error al generar referencia OXXO');

      const data = await response.json();
      setOxxoData(data);
    } catch (err) {
      setError('Error al generar la referencia OXXO');
    } finally {
      setLoading(false);
    }
  };

  if (oxxoData) {
    return (
      <Card>
        <CardContent className="pt-6 space-y-6">
          <div className="text-center">
            <div className="w-20 h-20 bg-yellow-100 dark:bg-yellow-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
              <Smartphone className="w-10 h-10 text-yellow-600" />
            </div>
            <h3 className="text-xl font-semibold mb-2">Pago en OXXO</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Guarda tu referencia y paga en cualquier tienda OXXO
            </p>
          </div>

          {/* Código de barras */}
          <div className="bg-white p-6 rounded-lg border-2 border-dashed border-gray-300">
            <img 
              src={oxxoData.barcodeUrl} 
              alt="Código de barras OXXO" 
              className="mx-auto max-w-full h-auto"
            />
          </div>

          {/* Referencia */}
          <div className="bg-muted/50 p-4 rounded-lg text-center">
            <p className="text-sm text-muted-foreground mb-2">Referencia OXXO:</p>
            <p className="text-2xl font-mono font-bold">{oxxoData.oxxoReference}</p>
          </div>

          {/* Monto */}
          <div className="text-center">
            <p className="text-sm text-muted-foreground">Monto a pagar:</p>
            <p className="text-3xl font-bold text-primary">${oxxoData.amount} MXN</p>
          </div>

          {/* Instrucciones */}
          <div className="space-y-2">
            <p className="font-semibold">Instrucciones:</p>
            {oxxoData.instructions?.map((instruction: string, i: number) => (
              <div key={i} className="flex gap-3 items-start">
                <div className="w-6 h-6 bg-primary text-primary-foreground rounded-full flex items-center justify-center text-sm flex-shrink-0">
                  {i + 1}
                </div>
                <p className="text-sm">{instruction}</p>
              </div>
            ))}
          </div>

          {/* Fecha de expiración */}
          <Alert>
            <Info className="h-4 w-4" />
            <AlertDescription>
              Esta referencia expira el {new Date(oxxoData.expiresAt).toLocaleDateString('es-MX')}
            </AlertDescription>
          </Alert>

          <div className="space-y-3">
            <Button onClick={onSuccess} className="w-full">
              Entendido, ir a mis pedidos
            </Button>
            <Button variant="outline" onClick={() => window.print()} className="w-full">
              Imprimir referencia
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardContent className="pt-6 space-y-6">
        <div className="text-center">
          <div className="w-20 h-20 bg-yellow-100 dark:bg-yellow-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
            <Smartphone className="w-10 h-10 text-yellow-600" />
          </div>
          <h3 className="text-xl font-semibold mb-2">Pago en OXXO</h3>
          <p className="text-muted-foreground mb-6">
            Genera tu referencia y paga en efectivo en cualquier tienda OXXO
          </p>
        </div>

        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <div className="space-y-3">
          <Button 
            onClick={generateOxxo} 
            disabled={loading}
            className="w-full"
          >
            {loading ? "Generando referencia..." : "Generar referencia OXXO"}
          </Button>
          <Button variant="outline" onClick={onBack} className="w-full">
            Volver
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

// Mercado Pago Payment Component
function MercadoPagoPayment({ orderId, onBack, onSuccess }: { orderId: string; onBack: () => void; onSuccess: () => void }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleMercadoPago = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await fetch(`/api/orders/${orderId}/pay-mercadopago`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });

      if (!response.ok) throw new Error('Error al iniciar pago Mercado Pago');

      const data = await response.json();
      
      if (data.checkoutUrl) {
        window.location.href = data.checkoutUrl;
      } else {
        setTimeout(() => onSuccess(), 2000);
      }
    } catch (err) {
      setError('Error al procesar el pago con Mercado Pago');
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardContent className="pt-6 space-y-6">
        <div className="text-center">
          <div className="w-20 h-20 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-4xl">🛒</span>
          </div>
          <h3 className="text-xl font-semibold mb-2">Mercado Pago</h3>
          <p className="text-muted-foreground mb-6">
            Paga con tarjeta, efectivo o hasta 12 meses sin intereses
          </p>
        </div>

        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <div className="space-y-3">
          <Button 
            onClick={handleMercadoPago} 
            disabled={loading}
            className="w-full bg-blue-500 hover:bg-blue-600"
          >
            {loading ? "Redirigiendo..." : "Continuar con Mercado Pago"}
          </Button>
          <Button variant="outline" onClick={onBack} className="w-full">
            Volver
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

// Bizum Payment Component
function BizumPayment({ orderId, onBack, onSuccess }: { orderId: string; onBack: () => void; onSuccess: () => void }) {
  const [loading, setLoading] = useState(false);
  const [bizumData, setBizumData] = useState<any>(null);

  const generateBizum = async () => {
    setLoading(true);
    
    try {
      const response = await fetch(`/api/orders/${orderId}/pay-bizum`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });

      const data = await response.json();
      setBizumData(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (bizumData) {
    return (
      <Card>
        <CardContent className="pt-6 space-y-6">
          <div className="text-center">
            <div className="w-20 h-20 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
              <Wallet className="w-10 h-10 text-green-600" />
            </div>
            <h3 className="text-xl font-semibold mb-2">Pago con Bizum</h3>
          </div>

          <div className="bg-muted/50 p-6 rounded-lg space-y-4">
            <p className="text-center text-sm">Envía el pago a:</p>
            <p className="text-center text-3xl font-bold">{bizumData.phoneNumber}</p>
            <p className="text-center text-2xl font-bold text-primary">€{bizumData.amount}</p>
            <p className="text-center text-xs text-muted-foreground">
              Concepto: Pedido #{orderId.slice(-8).toUpperCase()}
            </p>
          </div>

          <div className="space-y-2">
            {bizumData.instructions?.map((instruction: string, i: number) => (
              <div key={i} className="flex gap-3 items-start">
                <Check className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
                <p className="text-sm">{instruction}</p>
              </div>
            ))}
          </div>

          <Button onClick={onSuccess} className="w-full">
            He realizado el pago
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardContent className="pt-6 space-y-6">
        <div className="text-center">
          <div className="w-20 h-20 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-4xl">🅱️</span>
          </div>
          <h3 className="text-xl font-semibold mb-2">Pago con Bizum</h3>
          <p className="text-muted-foreground mb-6">
            Pago instantáneo desde tu app bancaria
          </p>
        </div>

        <div className="space-y-3">
          <Button onClick={generateBizum} disabled={loading} className="w-full">
            {loading ? "Generando..." : "Ver instrucciones Bizum"}
          </Button>
          <Button variant="outline" onClick={onBack} className="w-full">
            Volver
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

// Bank Transfer Payment Component
function BankTransferPayment({ orderId, onBack, onSuccess }: { orderId: string; onBack: () => void; onSuccess: () => void }) {
  const [loading, setLoading] = useState(false);
  const [transferData, setTransferData] = useState<any>(null);

  const generateTransfer = async () => {
    setLoading(true);
    
    try {
      const response = await fetch(`/api/orders/${orderId}/pay-spei`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });

      const data = await response.json();
      setTransferData(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (transferData) {
    return (
      <Card>
        <CardContent className="pt-6 space-y-6">
          <div className="text-center">
            <div className="w-20 h-20 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
              <Building2 className="w-10 h-10 text-blue-600" />
            </div>
            <h3 className="text-xl font-semibold mb-2">Transferencia Bancaria</h3>
          </div>

          <div className="space-y-4">
            <div className="bg-muted/50 p-4 rounded-lg">
              <p className="text-sm text-muted-foreground mb-1">CLABE:</p>
              <p className="text-xl font-mono font-bold">{transferData.clabe}</p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-muted-foreground">Beneficiario:</p>
                <p className="font-semibold">{transferData.beneficiary}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Banco:</p>
                <p className="font-semibold">{transferData.bank}</p>
              </div>
            </div>

            <div>
              <p className="text-sm text-muted-foreground">Referencia:</p>
              <p className="text-lg font-bold">{transferData.reference}</p>
            </div>

            <div>
              <p className="text-sm text-muted-foreground">Monto:</p>
              <p className="text-3xl font-bold text-primary">${transferData.amount} MXN</p>
            </div>
          </div>

          <Alert>
            <Info className="h-4 w-4" />
            <AlertDescription>
              El pago se refleja en 24-48 horas hábiles
            </AlertDescription>
          </Alert>

          <div className="space-y-2">
            {transferData.instructions?.map((instruction: string, i: number) => (
              <div key={i} className="flex gap-3 items-start">
                <div className="w-6 h-6 bg-primary text-primary-foreground rounded-full flex items-center justify-center text-sm flex-shrink-0">
                  {i + 1}
                </div>
                <p className="text-sm">{instruction}</p>
              </div>
            ))}
          </div>

          <Button onClick={onSuccess} className="w-full">
            Entendido
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardContent className="pt-6 space-y-6">
        <div className="text-center">
          <div className="w-20 h-20 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
            <Building2 className="w-10 h-10 text-blue-600" />
          </div>
          <h3 className="text-xl font-semibold mb-2">Transferencia Bancaria</h3>
          <p className="text-muted-foreground mb-6">
            Realiza una transferencia desde tu banca en línea
          </p>
        </div>

        <div className="space-y-3">
          <Button onClick={generateTransfer} disabled={loading} className="w-full">
            {loading ? "Generando..." : "Ver datos bancarios"}
          </Button>
          <Button variant="outline" onClick={onBack} className="w-full">
            Volver
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

// Security Badges Component
function SecurityBadges() {
  return (
    <div className="grid grid-cols-3 gap-4 text-center text-xs text-muted-foreground">
      <div className="flex flex-col items-center">
        <div className="w-10 h-10 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mb-2">
          <Check className="w-5 h-5 text-green-600" />
        </div>
        <p>Pago seguro SSL</p>
      </div>
      <div className="flex flex-col items-center">
        <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center mb-2">
          <CreditCard className="w-5 h-5 text-blue-600" />
        </div>
        <p>PCI DSS Compliant</p>
      </div>
      <div className="flex flex-col items-center">
        <div className="w-10 h-10 bg-purple-100 dark:bg-purple-900/30 rounded-full flex items-center justify-center mb-2">
          <Info className="w-5 h-5 text-purple-600" />
        </div>
        <p>Datos protegidos</p>
      </div>
    </div>
  );
}

import { useState } from "react";
