import * as React from "react";
import { Heading, Link, Text } from "@react-email/components";
import { ButtonCTA } from "./components/ButtonCTA";
import { Layout } from "./components/Layout";
import { theme } from "./theme";

interface TesterInviteEmailProps {
  linkConvite?: string;
}

export const subject =
  "Você foi convidado para o grupo de testers do Voe Certo";

export default function TesterInviteEmail({
  linkConvite = "{{linkConvite}}",
}: TesterInviteEmailProps) {
  return (
    <Layout preview={subject}>
      <Heading as="h2" style={styles.heading}>
        Você foi convidado para o grupo estratégico de testers do Voe Certo.
      </Heading>
      <Text style={styles.text}>
        Isso significa acesso antecipado a recursos novos antes do lançamento
        oficial, em troca do seu feedback direto sobre o que funciona e o que
        precisa melhorar.
      </Text>
      <ButtonCTA href={linkConvite}>Aceitar convite</ButtonCTA>
      <Text style={styles.text}>
        Qualquer dúvida,{" "}
        <Link href="mailto:contato@voecerto.com.br" style={styles.link}>
          responda este e-mail
        </Link>
        .
      </Text>
    </Layout>
  );
}

const styles = {
  heading: {
    color: theme.primary,
    fontSize: "22px",
    lineHeight: "30px",
    margin: "0 0 20px",
  },
  text: {
    color: theme.foreground,
    fontSize: "16px",
    lineHeight: "26px",
    margin: "0 0 16px",
  },
  link: {
    color: theme.accentBlue,
  },
};
