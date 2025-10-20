/**
 * Conekta Payment Integration Service (OXXO and Cards for Mexico)
 * 
 * This service handles Conekta payment processing for Mexican orders.
 * Supports OXXO cash payments and credit/debit cards.
 */

interface ConektaConfig {
  privateKey: string;
  publicKey: string;
  apiVersion: string;
}

interface ConektaOrder {
  id: string;
  object: string;
  livemode: boolean;
  amount: number;
  currency: string;
  payment_status: string;
  charges?: {
    data: Array<{
      id: string;
      status: string;
      payment_method: {
        type: string;
        reference?: string;
        barcode_url?: string;
      };
    }>;
  };
}

export class ConektaService {
  private static config: ConektaConfig = {
    privateKey: process.env.CONEKTA_PRIVATE_KEY || '',
    publicKey: process.env.CONEKTA_PUBLIC_KEY || '',
    apiVersion: '2.0.0',
  };

  private static get baseUrl(): string {
    return 'https://api.conekta.io';
  }

  /**
   * Get auth headers
   */
  private static getHeaders(): Record<string, string> {
    const auth = Buffer.from(`${this.config.privateKey}:`).toString('base64');
    return {
      Authorization: `Basic ${auth}`,
      'Content-Type': 'application/json',
      'Accept-Language': 'es',
      'Conekta-Version': this.config.apiVersion,
    };
  }

  /**
   * Create an OXXO cash payment order
   */
  static async createOXXOOrder(
    amount: number,
    orderId: string,
    customerEmail: string,
    customerName: string
  ): Promise<ConektaOrder> {
    // Amount must be in cents
    const amountInCents = Math.round(amount * 100);

    const response = await fetch(`${this.baseUrl}/orders`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({
        currency: 'MXN',
        customer_info: {
          name: customerName,
          email: customerEmail,
        },
        line_items: [
          {
            name: `Orden RefurbSwap #${orderId.slice(-8).toUpperCase()}`,
            unit_price: amountInCents,
            quantity: 1,
          },
        ],
        charges: [
          {
            payment_method: {
              type: 'oxxo_cash',
              expires_at: Math.floor(Date.now() / 1000) + 86400 * 3, // 3 days
            },
          },
        ],
        metadata: {
          order_id: orderId,
        },
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(
        `Conekta OXXO order creation failed: ${JSON.stringify(error)}`
      );
    }

    return response.json();
  }

  /**
   * Create a card payment order
   */
  static async createCardOrder(
    amount: number,
    orderId: string,
    customerEmail: string,
    customerName: string,
    tokenId: string
  ): Promise<ConektaOrder> {
    // Amount must be in cents
    const amountInCents = Math.round(amount * 100);

    const response = await fetch(`${this.baseUrl}/orders`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({
        currency: 'MXN',
        customer_info: {
          name: customerName,
          email: customerEmail,
        },
        line_items: [
          {
            name: `Orden RefurbSwap #${orderId.slice(-8).toUpperCase()}`,
            unit_price: amountInCents,
            quantity: 1,
          },
        ],
        charges: [
          {
            payment_method: {
              type: 'card',
              token_id: tokenId,
            },
          },
        ],
        metadata: {
          order_id: orderId,
        },
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(
        `Conekta card order creation failed: ${JSON.stringify(error)}`
      );
    }

    return response.json();
  }

  /**
   * Get order details
   */
  static async getOrder(conektaOrderId: string): Promise<ConektaOrder> {
    const response = await fetch(`${this.baseUrl}/orders/${conektaOrderId}`, {
      method: 'GET',
      headers: this.getHeaders(),
    });

    if (!response.ok) {
      throw new Error('Failed to get Conekta order');
    }

    return response.json();
  }

  /**
   * Create a refund
   */
  static async refund(
    chargeId: string,
    amount?: number
  ): Promise<any> {
    const body: any = {};
    if (amount) {
      body.amount = Math.round(amount * 100); // Convert to cents
    }

    const response = await fetch(
      `${this.baseUrl}/charges/${chargeId}/refund`,
      {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify(body),
      }
    );

    if (!response.ok) {
      const error = await response.json();
      throw new Error(`Conekta refund failed: ${JSON.stringify(error)}`);
    }

    return response.json();
  }

  /**
   * Verify webhook signature
   */
  static verifyWebhook(signature: string, payload: string): boolean {
    const crypto = require('crypto');
    const webhookKey = process.env.CONEKTA_WEBHOOK_KEY || '';

    const expectedSignature = crypto
      .createHmac('sha256', webhookKey)
      .update(payload)
      .digest('hex');

    return signature === expectedSignature;
  }

  /**
   * Get OXXO payment reference from order
   */
  static getOXXOReference(order: ConektaOrder): {
    reference: string;
    barcodeUrl: string;
  } | null {
    if (!order.charges?.data || order.charges.data.length === 0) {
      return null;
    }

    const charge = order.charges.data[0];
    if (charge.payment_method.type !== 'oxxo_cash') {
      return null;
    }

    return {
      reference: charge.payment_method.reference || '',
      barcodeUrl: charge.payment_method.barcode_url || '',
    };
  }
}
