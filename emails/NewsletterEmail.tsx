import * as React from "react";
import { Heading, Link, Section, Text } from "@react-email/components";
import { Layout } from "./components/Layout";
import { theme } from "./theme";

interface NewsletterItem {
  titulo: string;
  resumo: string;
  link: string;
}

interface NewsletterEmailProps {
  itens?: NewsletterItem[];
  unsubscribeUrl?: string;
}

export const subject = "{{assunto}}";

export default function NewsletterEmail({
  itens = [],
  unsubscribeUrl = "{{unsubscribeUrl}}",
}: NewsletterEmailProps) {
  return (
    <Layout preview="Novidades do Voe Certo" unsubscribeUrl={unsubscribeUrl}>
      <Heading as="h2" style={styles.heading}>
        Novidades do Voe Certo
      </Heading>
      {itens.length ? (
        itens.map((item, index) => (
          <Section key={`${item.titulo}-${index}`} style={styles.item}>
            <Text style={styles.itemTitle}>{item.titulo}</Text>
            <Text style={styles.items}>{item.resumo}</Text>
            <Link href={item.link} style={styles.link}>
              Saiba mais
            </Link>
          </Section>
        ))
      ) : (
        <Text style={styles.items}>{"{{itens}}"}</Text>
      )}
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
  items: {
    color: theme.foreground,
    fontSize: "15px",
    lineHeight: "24px",
    margin: "0",
  },
  item: {
    borderBottom: `1px solid ${theme.border}`,
    padding: "0 0 16px",
  },
  itemTitle: {
    color: theme.primary,
    fontSize: "17px",
    fontWeight: "700",
    lineHeight: "24px",
    margin: "0 0 8px",
  },
  link: {
    color: theme.accentBlue,
    fontSize: "14px",
    lineHeight: "20px",
  },
};
