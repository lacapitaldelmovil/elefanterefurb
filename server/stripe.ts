import Stripe from 'stripe';
import { z } from 'zod';
import { storage } from "./storage";
import { NotificationService } from "./notification-service";

if (!process.env.STRIPE_SECRET_KEY) {
  console.warn('WARNING: STRIPE_SECRET_KEY environment variable not found. Stripe functionality will be disabled.');
}

// Initialize Stripe with secret key (only if available)
const stripe = process.env.STRIPE_SECRET_KEY ? new Stripe(process.env.STRIPE_SECRET_KEY, {
  // Using default API version - no need to specify unless needed
}) : null;

// Validation schemas
export const createPaymentIntentSchema = z.object({
  amount: z.number().min(1, "Amount must be greater than 0"),
  currency: z.string().default("eur"),
  orderId: z.string().uuid("Invalid order ID format"),
  metadata: z.record(z.string()).optional(),
});

export const confirmPaymentSchema = z.object({
  paymentIntentId: z.string().min(1, "Payment Intent ID is required"),
  paymentMethodId: z.string().optional(),
});

export type CreatePaymentIntentData = z.infer<typeof createPaymentIntentSchema>;
export type ConfirmPaymentData = z.infer<typeof confirmPaymentSchema>;

export class StripeService {
  /**
   * Creates a payment intent for an order
   */
  static async createPaymentIntent(data: CreatePaymentIntentData): Promise<Stripe.PaymentIntent> {
    if (!stripe) {
      throw new Error('Stripe is not configured. Please add STRIPE_SECRET_KEY environment variable.');
    }
    
    try {
      const validatedData = createPaymentIntentSchema.parse(data);
      
      // Amount needs to be in cents for Stripe
      const amountInCents = Math.round(validatedData.amount * 100);
      
      const paymentIntent = await stripe.paymentIntents.create({
        amount: amountInCents,
        currency: validatedData.currency,
        automatic_payment_methods: {
          enabled: true,
        },
        metadata: {
          orderId: validatedData.orderId,
          ...validatedData.metadata,
        },
        description: `ElefanteRefurb - Order ${validatedData.orderId}`,
      });

      console.log(`Created payment intent ${paymentIntent.id} for order ${validatedData.orderId} - Amount: €${validatedData.amount}`);
      return paymentIntent;
    } catch (error) {
      console.error('Error creating payment intent:', error);
      throw new Error(`Failed to create payment intent: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Retrieves a payment intent by ID
   */
  static async getPaymentIntent(paymentIntentId: string): Promise<Stripe.PaymentIntent> {
    if (!stripe) {
      throw new Error('Stripe is not configured. Please add STRIPE_SECRET_KEY environment variable.');
    }
    
    try {
      const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);
      return paymentIntent;
    } catch (error) {
      console.error(`Error retrieving payment intent ${paymentIntentId}:`, error);
      throw new Error(`Failed to retrieve payment intent: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Confirms a payment intent (used for server-side confirmation)
   */
  static async confirmPaymentIntent(data: ConfirmPaymentData): Promise<Stripe.PaymentIntent> {
    if (!stripe) {
      throw new Error('Stripe is not configured. Please add STRIPE_SECRET_KEY environment variable.');
    }
    
    try {
      const validatedData = confirmPaymentSchema.parse(data);
      
      const confirmParams: Stripe.PaymentIntentConfirmParams = {};
      
      if (validatedData.paymentMethodId) {
        confirmParams.payment_method = validatedData.paymentMethodId;
      }

      const paymentIntent = await stripe.paymentIntents.confirm(
        validatedData.paymentIntentId,
        confirmParams
      );

      console.log(`Confirmed payment intent ${validatedData.paymentIntentId} - Status: ${paymentIntent.status}`);
      return paymentIntent;
    } catch (error) {
      console.error('Error confirming payment intent:', error);
      throw new Error(`Failed to confirm payment intent: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Cancels a payment intent
   */
  static async cancelPaymentIntent(paymentIntentId: string): Promise<Stripe.PaymentIntent> {
    if (!stripe) {
      throw new Error('Stripe is not configured. Please add STRIPE_SECRET_KEY environment variable.');
    }
    
    try {
      const paymentIntent = await stripe.paymentIntents.cancel(paymentIntentId);
      console.log(`Cancelled payment intent ${paymentIntentId}`);
      return paymentIntent;
    } catch (error) {
      console.error(`Error cancelling payment intent ${paymentIntentId}:`, error);
      throw new Error(`Failed to cancel payment intent: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Creates a setup intent for saving payment methods (future use)
   */
  static async createSetupIntent(customerId?: string): Promise<Stripe.SetupIntent> {
    if (!stripe) {
      throw new Error('Stripe is not configured. Please add STRIPE_SECRET_KEY environment variable.');
    }
    
    try {
      const setupIntent = await stripe.setupIntents.create({
        customer: customerId,
        automatic_payment_methods: {
          enabled: true,
        },
      });

      console.log(`Created setup intent ${setupIntent.id}${customerId ? ` for customer ${customerId}` : ''}`);
      return setupIntent;
    } catch (error) {
      console.error('Error creating setup intent:', error);
      throw new Error(`Failed to create setup intent: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Validates a webhook signature (for webhook endpoint security)
   */
  static validateWebhookSignature(payload: string, signature: string, secret: string): Stripe.Event {
    if (!stripe) {
      throw new Error('Stripe is not configured. Please add STRIPE_SECRET_KEY environment variable.');
    }
    
    try {
      return stripe.webhooks.constructEvent(payload, signature, secret);
    } catch (error) {
      console.error('Webhook signature verification failed:', error);
      throw new Error('Invalid webhook signature');
    }
  }

  /**
   * Handles webhook events
   */
  static handleWebhookEvent(event: Stripe.Event): { processed: boolean; message: string } {
    console.log(`Processing webhook event: ${event.type}`);
    
    switch (event.type) {
      case 'payment_intent.succeeded':
        const paymentIntent = event.data.object as Stripe.PaymentIntent;
        console.log(`Payment succeeded for payment intent: ${paymentIntent.id}`);
        // Here you would update your database to mark the order as paid
        return { processed: true, message: 'Payment succeeded processed' };
        
      case 'payment_intent.payment_failed':
        const failedPayment = event.data.object as Stripe.PaymentIntent;
        console.log(`Payment failed for payment intent: ${failedPayment.id}`);
        // Here you would update your database to mark the payment as failed
        return { processed: true, message: 'Payment failed processed' };
        
      default:
        console.log(`Unhandled event type: ${event.type}`);
        return { processed: false, message: `Unhandled event type: ${event.type}` };
    }
  }
}

export { stripe };