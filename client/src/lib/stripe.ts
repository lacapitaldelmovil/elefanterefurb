import { loadStripe, Stripe } from '@stripe/stripe-js';

// This is safe to use on the client side as it's the publishable key
let publishableKey = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY;

// Function to get Stripe configuration from server
async function getStripeConfig(): Promise<string | null> {
  if (publishableKey) return publishableKey;
  
  try {
    const response = await fetch('/api/stripe/config');
    if (response.ok) {
      const config = await response.json();
      publishableKey = config.publishableKey;
      console.log('Stripe configuration loaded from server');
      return publishableKey;
    }
  } catch (error) {
    console.warn('Failed to fetch Stripe configuration from server');
  }
  return null;
}

// Create the stripe promise - it will either use the env key or fetch from server
const stripePromise = publishableKey 
  ? loadStripe(publishableKey) 
  : getStripeConfig().then(key => {
      if (!key) {
        console.warn('STRIPE_PUBLISHABLE_KEY not available. Stripe functionality will be disabled.');
        return null;
      }
      return loadStripe(key);
    });

export { stripePromise, publishableKey };
export type { Stripe };