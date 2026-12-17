import * as React from "react";
import { Heading, Text } from "@react-email/components";
import { ButtonCTA } from "./components/ButtonCTA";
import { Layout } from "./components/Layout";
import { theme } from "./theme";

interface SubscriptionConfirmedEmailProps {
  dataProximaCobranca?: string;
  linkPainel?: string;
}

export const subject = "Pagamento confirmado — plano Completo ativado";

export default function SubscriptionConfirmedEmail({
  dataProximaCobranca = "{{dataProximaCobranca}}",
  linkPainel = "{{linkPainel}}",
}: SubscriptionConfirmedEmailProps) {
  return (
    <Layout preview={subject}>
      <Heading as="h2" style={styles.heading}>
        Pagamento confirmado
      </Heading>
      <Text style={styles.text}>
        Seu pagamento foi aprovado e o plano Completo já está ativo na sua
        conta.
      </Text>
      <Text style={styles.detail}>
        Plano: Completo
        <br />
        Valor: R$ 29,90/mês
        <br />
        Próxima cobrança: {dataProximaCobranca}
      </Text>
      <Text style={styles.text}>
        A partir de agora você tem simulados ilimitados no formato da prova da ANAC, Mike IA
        liberado, diagnóstico de desempenho e gerador de currículo.
      </Text>
      <ButtonCTA href={linkPainel}>Ir para o painel</ButtonCTA>
      <Text style={styles.contact}>
        Dúvidas sobre a cobrança: contato@voecerto.com.br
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
  detail: {
    backgroundColor: theme.background,
    border: `1px solid ${theme.border}`,
    borderRadius: "6px",
    color: theme.foreground,
    fontSize: "15px",
    lineHeight: "26px",
    margin: "20px 0",
    padding: "16px",
  },
  contact: {
    color: theme.mutedForeground,
    fontSize: "14px",
    lineHeight: "22px",
    margin: "20px 0 0",
  },
};
