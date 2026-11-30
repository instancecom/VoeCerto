import * as React from "react";
import { Heading, Text } from "@react-email/components";
import { ButtonCTA } from "./components/ButtonCTA";
import { Layout } from "./components/Layout";
import { theme } from "./theme";

interface PasswordResetEmailProps {
  resetUrl?: string;
}

export const subject = "Redefinir sua senha";

export default function PasswordResetEmail({
  resetUrl = "{{resetUrl}}",
}: PasswordResetEmailProps) {
  return (
    <Layout preview={subject}>
      <Heading as="h2" style={styles.heading}>
        Redefinir sua senha
      </Heading>
      <Text style={styles.text}>
        Recebemos um pedido para redefinir a senha da sua conta no Voe Certo.
      </Text>
      <Text style={styles.text}>
        Clique no botão abaixo para criar uma nova senha. Se não foi você quem
        pediu, pode ignorar este e-mail — sua senha atual continua a mesma.
      </Text>
      <ButtonCTA href={resetUrl}>Redefinir senha</ButtonCTA>
      <Text style={styles.expiry}>
        Este link expira em 1 hora, por segurança.
      </Text>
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
