import crypto from 'crypto';

export interface StripeBillingStatus {
  configured: boolean;
  webhookConfigured: boolean;
  priceConfigured: boolean;
  activeSubscribers: number;
  mrrCents: number;
  currency: string;
  note: string;
}

export interface VerifiedStripeEvent {
  id: string;
  type: string;
  data: {
    object: Record<string, unknown>;
  };
}

export interface EntitlementSyncRecord {
  uid: string;
  customerId: string | null;
  subscriptionId: string | null;
  tier: 'free' | 'premium';
  status: string;
  updatedAt: number;
  needsFirestoreSync: boolean;
}

const MAX_PROCESSED_EVENTS = 5000;
const WEBHOOK_TOLERANCE_SEC = 300;
const PLAN_PRICE_CENTS = 499;

export class StripeBillingService {
  private readonly processedEventIds = new Set<string>();
  private readonly entitlements = new Map<string, EntitlementSyncRecord>();
  private readonly activeSubscriptions = new Map<string, string>(); // subscriptionId -> uid

  private getSecretKey(): string {
    return process.env.STRIPE_SECRET_KEY?.trim() || '';
  }

  private getWebhookSecret(): string {
    return process.env.STRIPE_WEBHOOK_SECRET?.trim() || '';
  }

  private getPriceId(): string {
    return process.env.STRIPE_PRICE_ID_MONTHLY?.trim() || '';
  }

  isConfigured(): boolean {
    return Boolean(this.getSecretKey() && this.getPriceId());
  }

  isWebhookConfigured(): boolean {
    return Boolean(this.getWebhookSecret());
  }

  getStatus(): StripeBillingStatus {
    const configured = Boolean(this.getSecretKey());
    const webhookConfigured = Boolean(this.getWebhookSecret());
    const priceConfigured = Boolean(this.getPriceId());
    const activeSubscribers = this.activeSubscriptions.size;
    return {
      configured,
      webhookConfigured,
      priceConfigured,
      activeSubscribers,
      mrrCents: activeSubscribers * PLAN_PRICE_CENTS,
      currency: 'usd',
      note:
        configured && webhookConfigured && priceConfigured
          ? 'Stripe billing connected. Webhook events update entitlement ledger (requires Firebase Admin service account for cross-restart Firestore sync).'
          : 'Stripe billing not fully configured. Set STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET, and STRIPE_PRICE_ID_MONTHLY to enable live checkout & revenue metrics.',
    };
  }

  verifyWebhookSignature(
    rawBody: Buffer,
    signatureHeader: string | undefined,
    overrideSecret?: string,
    nowSec: number = Math.floor(Date.now() / 1000)
  ): { ok: boolean; reason?: string; event?: VerifiedStripeEvent } {
    const secret = overrideSecret ?? this.getWebhookSecret();
    if (!secret) return { ok: false, reason: 'STRIPE_WEBHOOK_SECRET is not configured.' };
    if (!signatureHeader || !rawBody) {
      return { ok: false, reason: 'Missing Stripe-Signature header or raw body.' };
    }

    const parts = signatureHeader.split(',');
    let timestamp = '';
    const v1Sigs: string[] = [];
    for (const part of parts) {
      const [k, v] = part.trim().split('=');
      if (k === 't' && v) timestamp = v;
      else if (k === 'v1' && v) v1Sigs.push(v);
    }

    if (!timestamp || v1Sigs.length === 0) {
      return { ok: false, reason: 'Malformed Stripe-Signature header.' };
    }
    const tsNum = Number(timestamp);
    if (!Number.isFinite(tsNum) || Math.abs(nowSec - tsNum) > WEBHOOK_TOLERANCE_SEC) {
      return { ok: false, reason: 'Webhook signature timestamp outside tolerance window.' };
    }

    const signedPayload = `${timestamp}.${rawBody.toString('utf8')}`;
    const expectedHex = crypto
      .createHmac('sha256', secret)
      .update(signedPayload, 'utf8')
      .digest('hex');
    const expectedBuf = Buffer.from(expectedHex, 'hex');

    const matched = v1Sigs.some((sig) => {
      if (!/^[0-9a-f]{64}$/i.test(sig)) return false;
      const providedBuf = Buffer.from(sig.toLowerCase(), 'hex');
      return providedBuf.length === expectedBuf.length && crypto.timingSafeEqual(providedBuf, expectedBuf);
    });

    if (!matched) {
      return { ok: false, reason: 'Invalid Stripe webhook signature.' };
    }

    try {
      const event = JSON.parse(rawBody.toString('utf8')) as VerifiedStripeEvent;
      if (!event?.id || !event?.type || !event?.data?.object) {
        return { ok: false, reason: 'Malformed Stripe event payload.' };
      }
      return { ok: true, event };
    } catch {
      return { ok: false, reason: 'Unable to parse Stripe event JSON.' };
    }
  }

  processWebhookEvent(event: VerifiedStripeEvent): {
    duplicate: boolean;
    handled: boolean;
    action: string;
    entitlement?: EntitlementSyncRecord;
  } {
    if (this.processedEventIds.has(event.id)) {
      return { duplicate: true, handled: false, action: 'ignored_duplicate' };
    }
    this.processedEventIds.add(event.id);
    if (this.processedEventIds.size > MAX_PROCESSED_EVENTS) {
      const oldest = this.processedEventIds.values().next().value;
      if (oldest) this.processedEventIds.delete(oldest);
    }

    const obj = event.data.object;
    const metadata = (obj.metadata as Record<string, unknown> | undefined) || {};
    const uid =
      (typeof obj.client_reference_id === 'string' && obj.client_reference_id) ||
      (typeof metadata.firebaseUid === 'string' && metadata.firebaseUid) ||
      '';
    const customerId = typeof obj.customer === 'string' ? obj.customer : null;
    const subscriptionId =
      typeof obj.subscription === 'string'
        ? obj.subscription
        : typeof obj.id === 'string' && event.type.startsWith('customer.subscription.')
        ? obj.id
        : null;

    if (event.type === 'checkout.session.completed' && uid && subscriptionId) {
      this.activeSubscriptions.set(subscriptionId, uid);
      const rec: EntitlementSyncRecord = {
        uid,
        customerId,
        subscriptionId,
        tier: 'premium',
        status: 'active',
        updatedAt: Date.now(),
        needsFirestoreSync: true,
      };
      this.entitlements.set(uid, rec);
      return { duplicate: false, handled: true, action: 'activated', entitlement: rec };
    }

    if (
      event.type === 'customer.subscription.created' ||
      event.type === 'customer.subscription.updated'
    ) {
      const status = String(obj.status || '');
      const ownerUid = uid || (subscriptionId ? this.activeSubscriptions.get(subscriptionId) || '' : '');
      if (ownerUid && subscriptionId) {
        const isActive = status === 'active' || status === 'trialing';
        if (isActive) this.activeSubscriptions.set(subscriptionId, ownerUid);
        else this.activeSubscriptions.delete(subscriptionId);
        const rec: EntitlementSyncRecord = {
          uid: ownerUid,
          customerId,
          subscriptionId,
          tier: isActive ? 'premium' : 'free',
          status,
          updatedAt: Date.now(),
          needsFirestoreSync: true,
        };
        this.entitlements.set(ownerUid, rec);
        return { duplicate: false, handled: true, action: `subscription_${status}`, entitlement: rec };
      }
    }

    if (event.type === 'customer.subscription.deleted' && subscriptionId) {
      const ownerUid = uid || this.activeSubscriptions.get(subscriptionId) || '';
      this.activeSubscriptions.delete(subscriptionId);
      if (ownerUid) {
        const rec: EntitlementSyncRecord = {
          uid: ownerUid,
          customerId,
          subscriptionId,
          tier: 'free',
          status: 'canceled',
          updatedAt: Date.now(),
          needsFirestoreSync: true,
        };
        this.entitlements.set(ownerUid, rec);
        return { duplicate: false, handled: true, action: 'canceled', entitlement: rec };
      }
    }

    if (event.type === 'invoice.paid' && subscriptionId) {
      const ownerUid = uid || this.activeSubscriptions.get(subscriptionId) || '';
      if (ownerUid) {
        this.activeSubscriptions.set(subscriptionId, ownerUid);
        const rec: EntitlementSyncRecord = {
          uid: ownerUid,
          customerId,
          subscriptionId,
          tier: 'premium',
          status: 'active',
          updatedAt: Date.now(),
          needsFirestoreSync: true,
        };
        this.entitlements.set(ownerUid, rec);
        return { duplicate: false, handled: true, action: 'renewed', entitlement: rec };
      }
    }

    if (event.type === 'invoice.payment_failed' && subscriptionId) {
      const ownerUid = uid || this.activeSubscriptions.get(subscriptionId) || '';
      this.activeSubscriptions.delete(subscriptionId);
      if (ownerUid) {
        const rec: EntitlementSyncRecord = {
          uid: ownerUid,
          customerId,
          subscriptionId,
          tier: 'free',
          status: 'past_due',
          updatedAt: Date.now(),
          needsFirestoreSync: true,
        };
        this.entitlements.set(ownerUid, rec);
        return { duplicate: false, handled: true, action: 'payment_failed', entitlement: rec };
      }
    }

    if (event.type === 'charge.refunded') {
      const ownerUid = uid || (subscriptionId ? this.activeSubscriptions.get(subscriptionId) || '' : '');
      if (subscriptionId) this.activeSubscriptions.delete(subscriptionId);
      if (ownerUid) {
        const rec: EntitlementSyncRecord = {
          uid: ownerUid,
          customerId,
          subscriptionId,
          tier: 'free',
          status: 'refunded',
          updatedAt: Date.now(),
          needsFirestoreSync: true,
        };
        this.entitlements.set(ownerUid, rec);
        return { duplicate: false, handled: true, action: 'refunded', entitlement: rec };
      }
    }

    return { duplicate: false, handled: false, action: 'ignored_event_type' };
  }

  async createCheckoutSession(params: {
    uid: string;
    email: string | null;
    appUrl: string;
  }): Promise<{ ok: boolean; status: number; url?: string; error?: string }> {
    const secretKey = this.getSecretKey();
    const priceId = this.getPriceId();
    if (!secretKey || !priceId) {
      return {
        ok: false,
        status: 503,
        error:
          'Stripe checkout is not configured. Set STRIPE_SECRET_KEY, STRIPE_PRICE_ID_MONTHLY, and STRIPE_WEBHOOK_SECRET on the server.',
      };
    }

    const base = params.appUrl.replace(/\/$/, '');
    const form = new URLSearchParams();
    form.set('mode', 'subscription');
    form.set('line_items[0][price]', priceId);
    form.set('line_items[0][quantity]', '1');
    form.set('client_reference_id', params.uid);
    form.set('metadata[firebaseUid]', params.uid);
    form.set('subscription_data[metadata][firebaseUid]', params.uid);
    if (params.email) form.set('customer_email', params.email);
    form.set('success_url', `${base}/?premium=success`);
    form.set('cancel_url', `${base}/?premium=canceled`);

    try {
      const res = await fetch('https://api.stripe.com/v1/checkout/sessions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${secretKey}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: form.toString(),
      });
      const json = (await res.json()) as { url?: string; error?: { message?: string } };
      if (!res.ok || !json.url) {
        return {
          ok: false,
          status: 502,
          error: json.error?.message || 'Stripe could not create a checkout session.',
        };
      }
      return { ok: true, status: 200, url: json.url };
    } catch (err) {
      return {
        ok: false,
        status: 502,
        error: err instanceof Error ? err.message : 'Stripe request failed.',
      };
    }
  }
}
