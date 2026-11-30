import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createElement } from "react";
import { render } from "@react-email/render";
import WelcomeEmail from "../emails/WelcomeEmail.tsx";
import EmailConfirmationEmail from "../emails/EmailConfirmationEmail.tsx";
import PasswordResetEmail from "../emails/PasswordResetEmail.tsx";
import SubscriptionConfirmedEmail from "../emails/SubscriptionConfirmedEmail.tsx";
import SubscriptionCanceledEmail from "../emails/SubscriptionCanceledEmail.tsx";
import PaymentFailedEmail from "../emails/PaymentFailedEmail.tsx";
import RenewalReminderEmail from "../emails/RenewalReminderEmail.tsx";
import InactivityReminderEmail from "../emails/InactivityReminderEmail.tsx";
import AchievementUnlockedEmail from "../emails/AchievementUnlockedEmail.tsx";
import WeeklyProgressEmail from "../emails/WeeklyProgressEmail.tsx";
import TesterInviteEmail from "../emails/TesterInviteEmail.tsx";
import PromotionalEmail from "../emails/PromotionalEmail.tsx";
import NewsletterEmail from "../emails/NewsletterEmail.tsx";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const outputDirectory = resolve(
  root,
  "supabase/functions/_shared/email-templates",
);
const templates = [
  ["WelcomeEmail", WelcomeEmail],
  ["EmailConfirmationEmail", EmailConfirmationEmail],
  ["PasswordResetEmail", PasswordResetEmail],
  ["SubscriptionConfirmedEmail", SubscriptionConfirmedEmail],
  ["SubscriptionCanceledEmail", SubscriptionCanceledEmail],
  ["PaymentFailedEmail", PaymentFailedEmail],
  ["RenewalReminderEmail", RenewalReminderEmail],
  ["InactivityReminderEmail", InactivityReminderEmail],
  ["AchievementUnlockedEmail", AchievementUnlockedEmail],
  ["WeeklyProgressEmail", WeeklyProgressEmail],
  ["TesterInviteEmail", TesterInviteEmail],
  ["PromotionalEmail", PromotionalEmail],
  ["NewsletterEmail", NewsletterEmail],
];

await mkdir(outputDirectory, { recursive: true });

const templateEntries = [];

for (const [name, Template] of templates) {
  const html = await render(createElement(Template));
  await writeFile(resolve(outputDirectory, `${name}.html`), html, "utf8");
  templateEntries.push(`  ${JSON.stringify(name)}: ${JSON.stringify(html)},`);
  console.log(`Generated ${name}.html`);
}

const bundledTemplates = `export const emailTemplates = {\n${templateEntries.join("\n")}\n} as const;\n`;
await writeFile(
  resolve(root, "supabase/functions/_shared/email-templates.ts"),
  bundledTemplates,
  "utf8",
);
console.log("Generated email-templates.ts for Edge Function bundles");
