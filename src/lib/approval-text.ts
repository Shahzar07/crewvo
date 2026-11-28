/** Human titles for outbound actions, e.g. Send “Invoice 1187” to accounts@gulfweave.com */

const first = (args: Record<string, unknown>, keys: string[]) => {
  for (const k of keys) {
    const v = args[k];
    if (v !== undefined && v !== null && v !== "") return Array.isArray(v) ? v.join(", ") : String(v);
  }
  return "";
};

export function actionTitle(tool: string, args: Record<string, unknown>) {
  const t = tool.toUpperCase();
  const to = first(args, ["recipient_email", "to", "email", "phone_number", "recipient", "channel"]);
  const subject = first(args, ["subject", "title", "name", "summary"]);
  const quoted = subject ? `“${subject.length > 60 ? `${subject.slice(0, 57)}…` : subject}”` : "";

  if (/WHATSAPP|TELEGRAM/.test(t)) return `Reply on ${/WHATSAPP/.test(t) ? "WhatsApp" : "Telegram"}${to ? ` to ${to}` : ""}`;
  if (/SLACK/.test(t)) return `Post in Slack${to ? ` to ${to}` : ""}`;
  if (/(LINKEDIN|TWITTER|TWEET)/.test(t)) return `Publish a post on ${/LINKEDIN/.test(t) ? "LinkedIn" : "X"}`;
  if (/(CALENDAR|EVENT|CALENDLY)/.test(t)) return `Send the invite ${quoted}`.trim();
  if (/(DELETE|REMOVE|TRASH)/.test(t)) return `Delete ${quoted || "this item"}`;
  if (/(SEND|REPLY|FORWARD|EMAIL|MAIL)/.test(t)) return `Send ${quoted || "this email"}${to ? ` to ${to}` : ""}`;
  if (/(CREATE|ADD)/.test(t)) return `Create ${quoted || "this item"}`;
  if (/(UPDATE|PATCH|EDIT)/.test(t)) return `Update ${quoted || "this item"}`;
  const verb = tool.split("_").slice(1).join(" ").toLowerCase();
  return `${verb.charAt(0).toUpperCase()}${verb.slice(1)}${quoted ? ` ${quoted}` : ""}`;
}
