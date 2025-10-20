/**
 * Mercado Pago Payment Integration Service
 * 
 * This service handles Mercado Pago payment processing for Mexican orders.
 * Supports cards, cash payments, and other local payment methods.
 */

interface MercadoPagoConfig {
  accessToken: string;
  publicKey: string;
}

interface MercadoPagoPreference {
  id: string;
  init_point: string;
  sandbox_init_point?: string;
}

interface MercadoPagoPayment {
  id: number;
  status: string;
  status_detail: string;
  transaction_amount: number;
  currency_id: string;
  payment_method_id: string;
  payment_type_id: string;
  external_reference?: string;
}

export class MercadoPagoService {
  private static config: MercadoPagoConfig = {
    accessToken: process.env.MERCADOPAGO_ACCESS_TOKEN || '',
    publicKey: process.env.MERCADOPAGO_PUBLIC_KEY || '',
  };

  private static get baseUrl(): string {
    return 'https://api.mercadopago.com';
  }

  /**
   * Get auth headers
   */
  private static getHeaders(): Record<string, string> {
    return {
      Authorization: `Bearer ${this.config.accessToken}`,
      'Content-Type': 'application/json',
    };
  }

  /**
   * Create a payment preference (checkout link)
   */
  static async createPreference(
    amount: number,
    orderId: string,
    customerEmail: string,
    description: string
  ): Promise<MercadoPagoPreference> {
    const response = await fetch(
      `${this.baseUrl}/checkout/preferences`,
      {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify({
          items: [
            {
              title: description,
              quantity: 1,
              unit_price: amount,
              currency_id: 'MXN',
            },
          ],
          payer: {
            email: customerEmail,
          },
          external_reference: orderId,
          back_urls: {
            success: `${process.env.FRONTEND_URL}/orders/${orderId}/success`,
            failure: `${process.env.FRONTEND_URL}/cart`,
            pending: `${process.env.FRONTEND_URL}/orders/${orderId}/pending`,
          },
          auto_return: 'approved',
          payment_methods: {
            excluded_payment_types: [],
            installments: 12,
          },
          notification_url: `${process.env.BACKEND_URL}/api/webhooks/mercadopago`,
          statement_descriptor: 'RefurbSwap',
          metadata: {
            order_id: orderId,
          },
        }),
      }
    );

    if (!response.ok) {
      const error = await response.json();
      throw new Error(
        `Mercado Pago preference creation failed: ${JSON.stringify(error)}`
      );
    }

    return response.json();
  }

  /**
   * Get payment details
   */
  static async getPayment(paymentId: number): Promise<MercadoPagoPayment> {
    const response = await fetch(`${this.baseUrl}/v1/payments/${paymentId}`, {
      method: 'GET',
      headers: this.getHeaders(),
    });

    if (!response.ok) {
      throw new Error('Failed to get Mercado Pago payment');
    }

    return response.json();
  }

  /**
   * Create a refund
   */
  static async refund(paymentId: number, amount?: number): Promise<any> {
    const body: any = {};
    if (amount) {
      body.amount = amount;
    }

    const response = await fetch(
      `${this.baseUrl}/v1/payments/${paymentId}/refunds`,
      {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify(body),
      }
    );

    if (!response.ok) {
      const error = await response.json();
      throw new Error(
        `Mercado Pago refund failed: ${JSON.stringify(error)}`
      );
    }

    return response.json();
  }

  /**
   * Verify webhook signature
   */
  static verifyWebhook(
    xSignature: string,
    xRequestId: string,
    dataId: string
  ): boolean {
    // Mercado Pago uses HMAC-SHA256
    const crypto = require('crypto');
    const secret = process.env.MERCADOPAGO_WEBHOOK_SECRET || '';

    // Extract ts and hash from x-signature header
    // Format: ts=123456789,v1=hash
    const parts = xSignature.split(',');
    const ts = parts.find((p) => p.startsWith('ts='))?.split('=')[1];
    const hash = parts.find((p) => p.startsWith('v1='))?.split('=')[1];

    if (!ts || !hash) {
      return false;
    }

    // Create manifest: "id" + "ts" + "data.id"
    const manifest = `id:${xRequestId};request-id:${xRequestId};ts:${ts};`;

    const expectedHash = crypto
      .createHmac('sha256', secret)
      .update(manifest + dataId)
      .digest('hex');

    return hash === expectedHash;
  }

  /**
   * Get payment status from webhook data
   */
  static async handleWebhook(data: any): Promise<{
    orderId: string;
    status: string;
    paymentId: number;
  } | null> {
    if (data.type !== 'payment') {
      return null;
    }

    const payment = await this.getPayment(data.data.id);

    return {
      orderId: payment.external_reference || '',
      status: payment.status,
      paymentId: payment.id,
    };
  }
}
