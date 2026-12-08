// Turns a failed "Test senden" into a reason the owner can act on, without
// ever exposing SMTP_URL or the password. Only fixed reason keys and short
// sanitized error codes (e.g. "EAUTH 535") leave the server.

export type EmailFailReason =
  | "format_scheme"
  | "format_at"
  | "format_space"
  | "auth"
  | "apppw"
  | "browser"
  | "connect"
  | "sender"
  | "limit"
  | "unknown";

/** Checks SMTP_URL for typical typos before even trying to send. */
export function smtpUrlProblem(raw: string | undefined): EmailFailReason | null {
  if (!raw) return null;
  const url = raw.trim();
  if (/\s/.test(url)) return "format_space";
  if (!/^smtps?:\/\//i.test(url)) return "format_scheme";
  // Exactly one real "@" (the one before the server); the one in the Gmail
  // address must be written as %40.
  const afterScheme = url.replace(/^smtps?:\/\//i, "");
  if ((afterScheme.match(/@/g) ?? []).length !== 1) return "format_at";
  return null;
}

interface MailError {
  code?: string;
  responseCode?: number;
  response?: string;
  message?: string;
}

/** Maps a nodemailer/Resend error to a reason key. */
export function classifyEmailError(e: unknown): EmailFailReason {
  const err = (e ?? {}) as MailError;
  const code = err.code ?? "";
  const rc = err.responseCode ?? 0;
  const text = `${err.response ?? ""} ${err.message ?? ""}`;

  if (/5\.7\.9|Application-specific password required/i.test(text)) return "apppw";
  if (/5\.7\.14|web browser|WebLoginRequired/i.test(text)) return "browser";
  if (code === "EAUTH" || rc === 535 || rc === 534) return "auth";
  if (/5\.4\.5|limit exceeded/i.test(text)) return "limit";
  if (["ECONNECTION", "ETIMEDOUT", "ESOCKET", "EDNS", "ETLS", "ECONNREFUSED", "ENOTFOUND"].includes(code)) return "connect";
  if (code === "EENVELOPE" || rc === 553 || rc === 501) return "sender";
  if (code === "ERR_INVALID_URL" || /Invalid URL/i.test(text)) return "format_scheme";
  return "unknown";
}

/** "EAUTH 535" — safe to show: only the code and status number, never text. */
export function emailErrorCode(e: unknown): string {
  const err = (e ?? {}) as MailError;
  return [err.code, err.responseCode]
    .filter(Boolean)
    .map((x) => String(x).replace(/[^A-Za-z0-9_.-]/g, "").slice(0, 20))
    .join(" ");
}

export const EMAIL_FAIL_TEXT: Record<EmailFailReason, string> = {
  format_space:
    "SMTP_URL enthält ein Leerzeichen. Meist steckt es im App-Passwort – Google zeigt es in 4er-Gruppen an, eingetragen wird es ohne Leerzeichen.",
  format_scheme: "SMTP_URL muss mit smtps:// anfangen (mit s) und mit @smtp.gmail.com:465 enden.",
  format_at:
    "In SMTP_URL darf nur ein echtes @ stehen (direkt vor smtp.gmail.com). Das @ in der Gmail-Adresse muss als %40 geschrieben werden.",
  auth:
    "Gmail lehnt den Login ab. Gmail-Adresse und App-Passwort in SMTP_URL prüfen (App-Passwort, nicht das normale Gmail-Passwort; ohne Leerzeichen). Im Zweifel ein neues App-Passwort erstellen.",
  apppw:
    "Gmail verlangt ein App-Passwort. Das normale Gmail-Passwort funktioniert hier nicht: 2-Schritt-Verifizierung einschalten und unter „App-Passwörter“ eins erstellen.",
  browser:
    "Gmail hat die Anmeldung blockiert und will eine Bestätigung. Im Browser in das Gmail-Konto einloggen, die Sicherheitswarnung („Das war ich“) bestätigen und dann erneut testen.",
  connect:
    "Keine Verbindung zum Mailserver. SMTP_URL prüfen: Anfang smtps://, Ende @smtp.gmail.com:465.",
  sender: "Absender oder Empfänger wurde abgelehnt. EMAIL_FROM prüfen, z. B. Hairstyling Paradiso <name@gmail.com>.",
  limit: "Gmail-Tageslimit erreicht. Morgen geht es wieder.",
  unknown: "Versand fehlgeschlagen. Die genaue Fehlermeldung steht im Netlify-Log (Logs → Functions, Suche: „test email failed“).",
};
