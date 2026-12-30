import { SESClient, SendEmailCommand } from "@aws-sdk/client-ses";
import type { Logger } from "pino";

export type EmailTemplate =
  | "WELCOME"
  | "CONNECTION_REQUEST"
  | "CONNECTION_ACCEPTED"
  | "JOB_APPLICATION"
  | "APPLICATION_STATUS"
  | "EVENT_REGISTRATION"
  | "SECURITY_ALERT";

export interface EmailMessage {
  toUserId: string;
  toEmail?: string;
  template: EmailTemplate;
  subject: string;
  variables: Record<string, string>;
}

export interface EmailDispatcher {
  enqueue(message: EmailMessage): Promise<void>;
}

export interface SesEmailConfig {
  enabled: boolean;
  region: string;
  fromEmail?: string;
  configurationSet?: string;
  resolveRecipientEmail?: (userId: string) => Promise<string | null>;
}

interface RenderedTemplate {
  subject: string;
  text: string;
  html: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Renders plain-text and HTML transactional email alternatives for Amazon SES.
 */
export function renderEmailTemplate(message: EmailMessage): RenderedTemplate {
  const safeSubject = message.subject.trim() || "RAFTER Notification";
  const details = Object.entries(message.variables)
    .filter(([, v]) => Boolean(v))
    .map(([k, v]) => `${k}: ${v}`)
    .join("\n");

  const headlineMap: Record<EmailTemplate, string> = {
    WELCOME: "Welcome to RAFTER!",
    CONNECTION_REQUEST: "You have a new connection request on RAFTER.",
    CONNECTION_ACCEPTED: "Your connection request was accepted on RAFTER.",
    JOB_APPLICATION: "A new job application was received on RAFTER.",
    APPLICATION_STATUS: "Your job application status has been updated.",
    EVENT_REGISTRATION: "Your event registration is confirmed.",
    SECURITY_ALERT: "Important security alert for your RAFTER account.",
  };

  const intro = headlineMap[message.template];
  const text = [intro, details ? `\n${details}` : "", "\n— The RAFTER Team"]
    .filter(Boolean)
    .join("\n");

  const html = `<!DOCTYPE html>
<html lang="en">
  <body style="font-family: 'Manrope', Arial, sans-serif; color: #171a18; background: #f7f8f7; padding: 24px;">
    <div style="max-width: 520px; margin: 0 auto; background: #ffffff; border: 1px solid #e5e9e6; border-radius: 0px; padding: 24px;">
      <p style="font-size: 16px; margin: 0 0 12px 0;">${escapeHtml(intro)}</p>
      ${
        details
          ? `<pre style="font-family: monospace; font-size: 12px; background: #f7f8f7; padding: 12px; border-radius: 0px; white-space: pre-wrap;">${escapeHtml(details)}</pre>`
          : ""
      }
      <p style="font-size: 13px; color: #747c76; margin: 20px 0 0 0;">— The RAFTER Team</p>
    </div>
  </body>
</html>`;

  return { subject: safeSubject, text, html };
}

/**
 * Non-blocking email dispatcher stub (used when SES is disabled in local/dev).
 */
export class NoopEmailDispatcher implements EmailDispatcher {
  constructor(private readonly logger: Logger) {}

  async enqueue(message: EmailMessage): Promise<void> {
    this.logger.debug(
      { toUserId: message.toUserId, template: message.template },
      "Email notification queued (SES disabled in current stage)",
    );
  }
}

/**
 * AWS SDK v3 Amazon SES transactional email dispatcher.
 * Uses the ECS task role IAM permissions in production — never stores static AWS keys.
 * Skips sends safely when recipient address is missing or email sending fails.
 */
export class SesEmailDispatcher implements EmailDispatcher {
  private readonly client: SESClient;
  private readonly fromEmail: string;
  private readonly configurationSet?: string;
  private readonly resolveRecipientEmail?: (userId: string) => Promise<string | null>;

  constructor(
    config: SesEmailConfig,
    private readonly logger: Logger,
    clientOverride?: SESClient,
  ) {
    if (!config.fromEmail) {
      throw new Error("SES_FROM_EMAIL is required when SES_ENABLED=true");
    }
    this.fromEmail = config.fromEmail;
    this.configurationSet = config.configurationSet;
    this.resolveRecipientEmail = config.resolveRecipientEmail;
    this.client = clientOverride ?? new SESClient({ region: config.region });
  }

  async enqueue(message: EmailMessage): Promise<void> {
    let recipientEmail = message.toEmail;
    if (!recipientEmail && this.resolveRecipientEmail) {
      try {
        recipientEmail = (await this.resolveRecipientEmail(message.toUserId)) ?? undefined;
      } catch {
        recipientEmail = undefined;
      }
    }
    if (!recipientEmail) {
      this.logger.debug(
        { toUserId: message.toUserId, template: message.template },
        "Skipping SES send because recipient email address is unavailable",
      );
      return;
    }

    const rendered = renderEmailTemplate(message);
    try {
      await this.client.send(
        new SendEmailCommand({
          Source: this.fromEmail,
          Destination: { ToAddresses: [recipientEmail] },
          ...(this.configurationSet
            ? { ConfigurationSetName: this.configurationSet }
            : {}),
          Message: {
            Subject: { Data: rendered.subject, Charset: "UTF-8" },
            Body: {
              Text: { Data: rendered.text, Charset: "UTF-8" },
              Html: { Data: rendered.html, Charset: "UTF-8" },
            },
          },
        }),
      );
      this.logger.info(
        { toUserId: message.toUserId, template: message.template },
        "Transactional email sent via Amazon SES",
      );
    } catch (err) {
      this.logger.error(
        {
          toUserId: message.toUserId,
          template: message.template,
          errName: err instanceof Error ? err.name : "Error",
        },
        "Amazon SES email send failed",
      );
    }
  }
}

export function createEmailDispatcher(
  config: SesEmailConfig,
  logger: Logger,
): EmailDispatcher {
  if (config.enabled && config.fromEmail) {
    return new SesEmailDispatcher(config, logger);
  }
  return new NoopEmailDispatcher(logger);
}
