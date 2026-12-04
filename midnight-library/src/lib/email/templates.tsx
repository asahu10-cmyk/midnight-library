import {
  Body,
  Button,
  Container,
  Head,
  Html,
  Preview,
  Section,
  Text,
} from "@react-email/components";

type Props = {
  heading: string;
  message: string;
  storyTitle: string;
  chapterTitle: string;
  href: string;
  unsubscribeHref: string;
};

export function SocialNotificationEmail({
  heading,
  message,
  storyTitle,
  chapterTitle,
  href,
  unsubscribeHref,
}: Props) {
  return (
    <Html lang="en">
      <Head />
      <Preview>{message}</Preview>
      <Body style={{ backgroundColor: "#0D0722", color: "#EFE8FF", fontFamily: "Arial, sans-serif", padding: "32px 12px" }}>
        <Container style={{ backgroundColor: "#211644", border: "1px solid #6f5b98", borderRadius: "20px", margin: "0 auto", maxWidth: "520px", padding: "32px" }}>
          <Text style={{ color: "#D9CEFF", fontSize: "11px", letterSpacing: "3px", textTransform: "uppercase" }}>Midnight Library</Text>
          <Text style={{ color: "#FFFFFF", fontFamily: "Georgia, serif", fontSize: "28px", fontWeight: 600 }}>{heading}</Text>
          <Text style={{ color: "#EFE8FF", fontSize: "16px", lineHeight: "1.6" }}>{message}</Text>
          <Section style={{ borderLeft: "2px solid #A47BFF", margin: "24px 0", paddingLeft: "16px" }}>
            <Text style={{ color: "#FFFFFF", fontFamily: "Georgia, serif", fontSize: "20px", margin: "0 0 6px" }}>{storyTitle}</Text>
            <Text style={{ color: "#D9CEFF", fontSize: "14px", margin: 0 }}>{chapterTitle}</Text>
          </Section>
          <Button href={href} style={{ backgroundColor: "#7546DC", borderRadius: "999px", color: "#FFFFFF", display: "inline-block", fontSize: "14px", fontWeight: 600, padding: "14px 22px", textDecoration: "none" }}>
            Open in Midnight Library
          </Button>
          <Text style={{ color: "#B9A9DD", fontSize: "12px", lineHeight: "1.6", marginTop: "28px" }}>
            You received this because of your email preferences.{" "}
            <a href={unsubscribeHref} style={{ color: "#D9CEFF" }}>Unsubscribe</a>
          </Text>
        </Container>
      </Body>
    </Html>
  );
}
