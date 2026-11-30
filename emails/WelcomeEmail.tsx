import * as React from "react";
import { Heading, Link, Text } from "@react-email/components";
import { ButtonCTA } from "./components/ButtonCTA";
import { Layout } from "./components/Layout";
import { MikeAvatar } from "./components/MikeAvatar";
import { theme } from "./theme";

interface WelcomeEmailProps {
  nome?: string;
  linkSimulado?: string;
}

export const subject = "Bem-vindo a bordo, {{nome}} — vamos começar";

export default function WelcomeEmail({
  nome = "{{nome}}",
  linkSimulado = "{{linkSimulado}}",
}: WelcomeEmailProps) {
  return (
    <Layout preview={subject.replace("{{nome}}", nome)}>
      <MikeAvatar />
      <Heading as="h2" style={styles.heading}>
        Bem-vindo a bordo, {nome}
      </Heading>
      <Text style={styles.text}>Oi, {nome}. Aqui é o Mike.</Text>
      <Text style={styles.text}>
        A partir de hoje, sou eu quem vai te acompanhar nessa preparação.
        Explico cada questão que você errar, aponto o que está te travando, e
        quando chegar a hora, te ajudo a montar o currículo pra disputar a vaga
        de verdade.
      </Text>
      <Text style={styles.text}>
        Prova da ANAC não perdoa quem improvisa — e você já deu o primeiro passo
        certo só por estar aqui. Agora falta um: fazer seu primeiro simulado.
      </Text>
      <ButtonCTA href={linkSimulado}>Fazer meu primeiro simulado</ButtonCTA>
      <Text style={styles.text}>
        Qualquer dúvida, é só{" "}
        <Link href="mailto:contato@voecerto.com.br" style={styles.link}>
          responder este e-mail
        </Link>
        .
      </Text>
      <Text style={styles.signature}>— Mike</Text>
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
  link: {
    color: theme.accentBlue,
  },
  signature: {
    color: theme.primary,
    fontSize: "16px",
    fontWeight: "700",
    lineHeight: "24px",
    margin: "20px 0 0",
  },
};
