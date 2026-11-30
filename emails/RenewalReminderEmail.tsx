import * as React from "react";
import { Heading, Text } from "@react-email/components";
import { ButtonCTA } from "./components/ButtonCTA";
import { Layout } from "./components/Layout";
import { theme } from "./theme";

interface RenewalReminderEmailProps {
  dataRenovacao?: string;
  linkAssinatura?: string;
}

export const subject = "Sua renovação acontece em 3 dias";

export default function RenewalReminderEmail({
  dataRenovacao = "{{dataRenovacao}}",
  linkAssinatura = "{{linkAssinatura}}",
}: RenewalReminderEmailProps) {
  return (
    <Layout preview={subject}>
      <Heading as="h2" style={styles.heading}>
        Sua renovação acontece em 3 dias
      </Heading>
      <Text style={styles.text}>
        Sua assinatura do plano Completo renova automaticamente em{" "}
        {dataRenovacao}, no valor de R$ 29,90.
      </Text>
      <Text style={styles.text}>
        Nada que você precise fazer — é só um aviso. Se quiser revisar ou
        cancelar antes da cobrança, dá pra fazer direto no seu painel.
      </Text>
      <ButtonCTA href={linkAssinatura}>Gerenciar assinatura</ButtonCTA>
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
