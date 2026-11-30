import * as React from "react";
import { Heading, Text } from "@react-email/components";
import { ButtonCTA } from "./components/ButtonCTA";
import { Layout } from "./components/Layout";
import { theme } from "./theme";

interface SubscriptionCanceledEmailProps {
  dataFimAcesso?: string;
  linkReativar?: string;
}

export const subject = "Sua assinatura foi cancelada";

export default function SubscriptionCanceledEmail({
  dataFimAcesso = "{{dataFimAcesso}}",
  linkReativar = "{{linkReativar}}",
}: SubscriptionCanceledEmailProps) {
  return (
    <Layout preview={subject}>
      <Heading as="h2" style={styles.heading}>
        Sua assinatura foi cancelada
      </Heading>
      <Text style={styles.text}>
        Confirmamos o cancelamento da sua assinatura do plano Completo.
      </Text>
      <Text style={styles.text}>
        Seu acesso aos recursos completos continua ativo até {dataFimAcesso}.
        Depois disso, sua conta volta automaticamente para o plano Gratuito —
        seu histórico e progresso continuam salvos.
      </Text>
      <Text style={styles.text}>
        Se foi engano ou mudou de ideia, pode reativar quando quiser.
      </Text>
      <ButtonCTA href={linkReativar}>Reativar assinatura</ButtonCTA>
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
};
