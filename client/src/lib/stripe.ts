import { loadStripe, Stripe } from '@stripe/stripe-js';

// This is safe to use on the client side as it's the publishable key
const publishableKey = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY;

if (!publishableKey) {
  console.warn('VITE_STRIPE_PUBLISHABLE_KEY environment variable is missing. Stripe functionality will be disabled.');
}

const stripePromise = publishableKey ? loadStripe(publishableKey) : Promise.resolve(null);

export { stripePromise, publishableKey };
export type { Stripe };