import * as React from "react";
import { Heading, Text } from "@react-email/components";
import { ButtonCTA } from "./components/ButtonCTA";
import { Layout } from "./components/Layout";
import { theme } from "./theme";

interface PaymentFailedEmailProps {
  diasPrazo?: number | string;
  linkPagamento?: string;
}

export const subject = "Não conseguimos processar seu pagamento";

export default function PaymentFailedEmail({
  diasPrazo = "{{diasPrazo}}",
  linkPagamento = "{{linkPagamento}}",
}: PaymentFailedEmailProps) {
  return (
    <Layout preview={subject}>
      <Heading as="h2" style={styles.heading}>
        Não conseguimos processar seu pagamento
      </Heading>
      <Text style={styles.text}>
        Tentamos cobrar sua assinatura do plano Completo, mas o pagamento não
        foi aprovado.
      </Text>
      <Text style={styles.text}>
        Isso pode acontecer por limite no cartão, dados desatualizados ou
        instabilidade do banco. Atualize sua forma de pagamento para manter o
        acesso sem interrupção.
      </Text>
      <ButtonCTA href={linkPagamento}>Atualizar pagamento</ButtonCTA>
      <Text style={styles.notice}>
        Se não regularizar em {diasPrazo} dias, sua conta volta para o plano
        Gratuito automaticamente.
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
  notice: {
    color: theme.mutedForeground,
    fontSize: "14px",
    lineHeight: "22px",
    margin: "20px 0 0",
  },
};
