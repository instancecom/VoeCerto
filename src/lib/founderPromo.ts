/**
 * Promoção Turma Fundadora 2027.
 *
 * Cupom da Cakto com R$ 10,00 de desconto em todas as cobranças do
 * Plano Completo (R$ 29,90 -> R$ 19,90/mês, + taxa de serviço de
 * R$ 0,99 no checkout = R$ 20,89). Válida até 31/01/2027.
 *
 * A tarja e o selo somem sozinhos a partir de 01/02/2027
 * (America/Sao_Paulo), sem precisar de novo deploy.
 */
export const FOUNDER_PROMO_COUPON = 'fundador2027';

export const FOUNDER_PROMO_CHECKOUT_URL =
  'https://pay.cakto.com.br/o2twp3f_1012195?coupon=fundador2027';

/** Último dia da promoção, inclusive (America/Sao_Paulo). */
const FOUNDER_PROMO_LAST_DAY = '2027-01-31';

export function isFounderPromoActive(now: Date = new Date()): boolean {
  // Data de hoje em America/Sao_Paulo no formato YYYY-MM-DD,
  // comparável diretamente com o último dia da promoção.
  const todayInSaoPaulo = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);

  return todayInSaoPaulo <= FOUNDER_PROMO_LAST_DAY;
}
