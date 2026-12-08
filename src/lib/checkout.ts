import { supabase } from '@/integrations/supabase/client';

export const CHECKOUT_REDIRECT_PATH = '/premium?plan=completo&autoCheckout=true';

export interface StartCheckoutOptions {
  planId: string;
  priceId?: string;
  couponCode?: string;
  promotionCodeId?: string;
}

/**
 * Validates that a redirect target is a safe relative in-app path.
 */
export function isSafeRedirectPath(path: string | null): path is string {
  return typeof path === 'string' && path.startsWith('/') && !path.startsWith('//');
}

/**
 * Invokes the `create-checkout` edge function (Cakto) and redirects the browser.
 */
export async function startPlanCheckout({
  planId,
  priceId = planId,
  couponCode,
  promotionCodeId,
}: StartCheckoutOptions): Promise<void> {
  const body: Record<string, string> = { planId, priceId };
  if (couponCode) {
    body.couponCode = couponCode;
  } else if (promotionCodeId) {
    body.promotionCodeId = promotionCodeId;
  }

  const { data, error } = await supabase.functions.invoke('create-checkout', { body });

  if (error) {
    throw new Error(error.message || 'Erro ao iniciar checkout');
  }

  if (data?.url) {
    window.location.href = data.url;
    return;
  }

  throw new Error('URL de checkout não recebida');
}
