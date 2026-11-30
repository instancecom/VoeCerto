import { emailTemplates } from "./email-templates.ts";

const emailTemplateNames = [
  "WelcomeEmail",
  "EmailConfirmationEmail",
  "PasswordResetEmail",
  "SubscriptionConfirmedEmail",
  "SubscriptionCanceledEmail",
  "PaymentFailedEmail",
  "RenewalReminderEmail",
  "InactivityReminderEmail",
  "AchievementUnlockedEmail",
  "WeeklyProgressEmail",
  "TesterInviteEmail",
  "PromotionalEmail",
  "NewsletterEmail",
] as const;

export type EmailTemplateName = (typeof emailTemplateNames)[number];

export class EmailInputError extends Error {}

export function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function requireHttpUrl(value: unknown, fieldName: string): string {
  if (typeof value !== "string" || !value.trim()) {
    throw new EmailInputError(`${fieldName} is required`);
  }

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new EmailInputError(`${fieldName} must be a valid URL`);
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new EmailInputError(`${fieldName} must use http or https`);
  }

  return url.toString();
}

export async function renderEmailTemplate(
  name: EmailTemplateName,
  values: Record<string, string>,
  rawHtmlKeys: string[] = [],
): Promise<string> {
  let html: string = emailTemplates[name];
  const rawHtml = new Set(rawHtmlKeys);

  for (const [key, value] of Object.entries(values)) {
    const replacement = rawHtml.has(key) ? value : escapeHtml(value);
    html = html.replaceAll(`{{${key}}}`, () => replacement);
  }

  const unresolvedPlaceholder = html.match(/\{\{[^{}]+\}\}/);
  if (unresolvedPlaceholder) {
    throw new Error(`Missing email template value: ${unresolvedPlaceholder[0]}`);
  }

  return html;
}

export function buildBodyHtml(value: string): string {
  return value
    .split(/\r?\n/)
    .map((line) => `<span style="display:block">${escapeHtml(line) || "&nbsp;"}</span>`)
    .join("");
}

export interface NewsletterItem {
  titulo: string;
  resumo: string;
  link: string;
}

function isNewsletterItem(item: unknown): item is NewsletterItem {
  return typeof item === "object"
    && item !== null
    && "titulo" in item
    && typeof item.titulo === "string"
    && "resumo" in item
    && typeof item.resumo === "string"
    && "link" in item
    && typeof item.link === "string";
}

export function buildNewsletterItemsHtml(items: unknown): string {
  if (!Array.isArray(items) || items.length === 0) {
    throw new EmailInputError("Newsletter items are required");
  }

  return items
    .map((item) => {
      if (!isNewsletterItem(item)) {
        throw new EmailInputError("Each newsletter item needs a title, summary, and link");
      }

      const link = escapeHtml(requireHttpUrl(item.link, "Newsletter item link"));
      return `<span style="display:block;margin:0 0 20px"><strong>${escapeHtml(item.titulo)}</strong><br />${escapeHtml(item.resumo)}<br /><a href="${link}" style="color:#1D4ED8">Saiba mais</a></span>`;
    })
    .join("");
}
