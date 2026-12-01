import {
Checkout,
CreateCheckoutSchema,
Customer,
omitInternalMetadata,
PaymentStatus,
Subscription,
SubscriptionBillingInterval,
SubscriptionStatus
} from "@paykit-sdk/core";
import DodoPayments from "dodopayments";

const PAYMENT_STATUS_MAP: Record<DodoPayments.IntentStatus, PaymentStatus> = {
    succeeded: "succeeded",
    failed: "failed",
    cancelled: "canceled",
    processing: "processing",
    requires_capture: "requires_capture",
    partially_captured: "requires_capture",
    partially_captured_and_capturable: "requires_capture",
    requires_payment_method: "requires_action",
    requires_confirmation: "requires_action",
    requires_customer_action: "requires_action",
    requires_merchant_action: "requires_action"
}

export const Checkout$inboundSchema = (session: DodoPayments.CheckoutSessionResponse, input: CreateCheckoutSchema): Checkout => {
    return {
        id: session.session_id,
        payment_url: session.checkout_url ?? "",
        customer: input.customer,
        session_type: input.session_type,
        products: [{ id: input.item_id, quantity: input.quantity }],
        metadata: input.metadata ? omitInternalMetadata(input.metadata) : null,
        currency: "",
        amount: 0,
        subscription: input.subscription
    }
}

export const Customer$inboundSchema = (customer: DodoPayments.Customer): Customer => {
    return {
        id: customer.customer_id,
        name: customer.name,
        email: customer.email,
        phone: customer.phone_number ?? null,
        metadata: omitInternalMetadata(customer.metadata ?? {}),
        created_at: new Date(customer.created_at) ?? null,
        updated_at: null,
        custom_fields: {
            blocked_at: customer.blocked_at ?? null,
            blocklist_entry_id: customer.blocklist_entry_id ?? null,
            business_id: customer.business_id ?? null,
        }

    }
}

export const Subscription$inboundSchema = (subscription: DodoPayments.Subscription): Subscription => {
    const subscriptionStatusMap: Record<DodoPayments.Subscription["status"], SubscriptionStatus> = {
        active: "active",
        cancelled: "canceled",
        expired: "expired",
        pending: "pending",
        failed: "pending",
        on_hold: "pending",
        paused: "pending",
        past_due: "past_due"
    }

    const status = subscriptionStatusMap[subscription.status];

    return {
        id: subscription.subscription_id,
        customer: subscription.customer.customer_id ? {email: subscription.customer.email} : null,
        status,
        current_period_start: new Date(subscription.previous_billing_date) ?? null,
        current_period_end: new Date(subscription.next_billing_date) ?? null,
        metadata: omitInternalMetadata(subscription.metadata ?? {}),
        item_id: subscription.product_id,
        billing_interval: subscription.payment_frequency_interval as SubscriptionBillingInterval,
        currency: subscription.currency,
        amount: subscription.trial_amount ?? 0,
        requires_action: false,
        payment_url: null,
        custom_fields: subscription.custom_field_responses?.reduce<Record<string, unknown>>((fields, response) => {
            const fieldResponse = response as unknown as Record<string, unknown>;
            const fieldId = fieldResponse.field_id ?? fieldResponse.field_name ?? fieldResponse.name ?? fieldResponse.key;
            if (typeof fieldId === "string") {
                fields[fieldId] = response.value;
            }
            return fields;
        }, {}) ?? null
    }
}