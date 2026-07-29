import { ClientSession } from "mongoose";
import { OrderStatus } from "./constants/enum";
import Stripe from "stripe";
import { IOrder } from "../../models/order.model";
import { IProductVariant } from "../../models/productVariant.model";
export declare const executeTransaction: <T>(session: ClientSession, callback: () => Promise<T>) => Promise<T>;
export declare const STRIPE_REFUND_FEE_RATE = 0;
export declare const processRefund: (paymentIntentId: string, amount?: number) => Promise<Stripe.Response<Stripe.Refund> | null>;
export declare const processOrderRefund: (order: IOrder) => Promise<void>;
/**
 * Deactivate a variant (and its parent product if no active variants remain)
 * when stock drops to 0. Sets deactivatedDueToStock so manual deactivations
 * are never overridden by the reactivation path.
 */
export declare const deactivateIfOutOfStock: (variant: IProductVariant, session: ClientSession | null) => Promise<void>;
/**
 * Reactivate a variant (and its parent product) if it was previously
 * deactivated due to stock depletion. Manually deactivated items are
 * left untouched because their deactivatedDueToStock flag is false.
 */
export declare const reactivateIfRestocked: (variant: IProductVariant | null, session: ClientSession | null) => Promise<void>;
export declare const handleStockTransition: (order: IOrder, oldStatus: OrderStatus, newStatus: OrderStatus, session: ClientSession | null) => Promise<void>;
//# sourceMappingURL=service.helpers.d.ts.map