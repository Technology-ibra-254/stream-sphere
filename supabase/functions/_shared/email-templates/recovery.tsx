/// <reference types="npm:@types/react@18.3.1" />

import * as React from 'npm:react@18.3.1'

import {
  Body,
  Container,
  Head,
  Heading,
  Html,
  Preview,
  Section,
  Text,
} from 'npm:@react-email/components@0.0.22'

interface RecoveryEmailProps {
  siteName: string
  token: string
}

// iBlix recovery email — code-only. No links, no buttons. The user copies
// the 6-digit code and enters it in the "Forgot password" flow inside the
// iBlix app to set a new password.
export const RecoveryEmail = ({ siteName, token }: RecoveryEmailProps) => (
  <Html lang="en" dir="ltr">
    <Head />
    <Preview>Your {siteName} password reset code is {token}</Preview>
    <Body style={main}>
      <Container style={container}>
        <Text style={brand}>iBlix</Text>

        <Heading style={h1}>Reset your password</Heading>
        <Text style={text}>
          Use the code below in the iBlix app to reset your password. This
          code expires in 15 minutes.
        </Text>

        <Section style={codeBox}>
          <Text style={codeStyle}>{token}</Text>
        </Section>

        <Text style={helper}>
          Enter this 6-digit code on the password reset screen to continue.
        </Text>

        <Text style={footer}>
          If you didn't request a password reset, you can safely ignore this
          email — your password will not be changed.
        </Text>
        <Text style={brandFooter}>— The iBlix Team</Text>
      </Container>
    </Body>
  </Html>
)

export default RecoveryEmail

const main = {
  backgroundColor: '#ffffff',
  fontFamily:
    '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif',
}
const container = {
  padding: '32px 28px',
  maxWidth: '480px',
  margin: '0 auto',
}
const brand = {
  fontSize: '24px',
  fontWeight: 900 as const,
  color: '#dc2626',
  letterSpacing: '-0.5px',
  margin: '0 0 32px',
}
const h1 = {
  fontSize: '22px',
  fontWeight: 800 as const,
  color: '#0a0a0a',
  margin: '0 0 12px',
}
const text = {
  fontSize: '15px',
  color: '#4b5563',
  lineHeight: '1.55',
  margin: '0 0 24px',
}
const codeBox = {
  backgroundColor: '#fef2f2',
  border: '1px solid #fecaca',
  borderRadius: '12px',
  padding: '20px 16px',
  textAlign: 'center' as const,
  margin: '0 0 20px',
}
const codeStyle = {
  fontFamily:
    'ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, monospace',
  fontSize: '34px',
  fontWeight: 800 as const,
  color: '#dc2626',
  letterSpacing: '10px',
  margin: 0,
  lineHeight: '1',
}
const helper = {
  fontSize: '13px',
  color: '#6b7280',
  textAlign: 'center' as const,
  margin: '0 0 32px',
}
const footer = {
  fontSize: '12px',
  color: '#9ca3af',
  lineHeight: '1.5',
  margin: '32px 0 12px',
}
const brandFooter = {
  fontSize: '12px',
  fontWeight: 700 as const,
  color: '#4b5563',
  margin: 0,
}
