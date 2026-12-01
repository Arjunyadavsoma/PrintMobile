/**
 * App checkout store: the pure checkout state machine wired to the real
 * services (API client) and React Native's Linking.
 */
import {Linking} from 'react-native';
import {createCheckoutStore} from './checkout';
import {getServices} from '../services/registry';
import {ordersApi} from '../services/api/orders';
import {paymentsApi} from '../services/api/payments';

export const useCheckoutStore = createCheckoutStore({
  createOrder: (input, idempotencyKey) => ordersApi.createOrder(getServices().api, input, idempotencyKey),
  initiatePayment: (orderId, method, idempotencyKey) =>
    paymentsApi.initiatePayment(getServices().api, {orderId, method}, idempotencyKey),
  verifyPayment: paymentId => paymentsApi.verifyPayment(getServices().api, paymentId),
  openUrl: async url => {
    try {
      await Linking.openURL(url);
      return true;
    } catch {
      return false;
    }
  },
  delay: ms =>
    new Promise(resolve => {
      setTimeout(resolve, ms);
    }),
});
