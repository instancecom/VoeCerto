import * as React from "react";
import { Heading, Text } from "@react-email/components";
import { ButtonCTA } from "./components/ButtonCTA";
import { Layout } from "./components/Layout";
import { theme } from "./theme";

interface EmailConfirmationEmailProps {
  confirmationUrl?: string;
}

export const subject = "Confirme seu e-mail para ativar sua conta";

export default function EmailConfirmationEmail({
  confirmationUrl = "{{confirmationUrl}}",
}: EmailConfirmationEmailProps) {
  return (
    <Layout preview={subject}>
      <Heading as="h2" style={styles.heading}>
        Confirme seu e-mail
      </Heading>
      <Text style={styles.text}>
        Falta um passo pra ativar sua conta no Voe Certo.
      </Text>
      <Text style={styles.text}>
        Clique no botão abaixo para confirmar seu e-mail. Se você não criou
        essa conta, pode ignorar esta mensagem.
      </Text>
      <ButtonCTA href={confirmationUrl}>Confirmar e-mail</ButtonCTA>
      <Text style={styles.expiry}>Este link expira em 24 horas.</Text>
    </Layout>
  );
}

const styles = {
  heading: {
    color: theme.primary,
    fontSize: "24px",
    lineHeight: "32px",
    margin: "0 0 20px",
  },
  text: {
    color: theme.foreground,
    fontSize: "16px",
    lineHeight: "26px",
    margin: "0 0 16px",
  },
  expiry: {
    color: theme.mutedForeground,
    fontSize: "14px",
    lineHeight: "22px",
    margin: "20px 0 0",
  },
};
