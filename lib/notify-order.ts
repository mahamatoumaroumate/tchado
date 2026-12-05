import nodemailer from "nodemailer";

/**
 * Tells the shop owner about a new order, by e-mail and/or WhatsApp.
 * Each channel is optional: it only runs when its environment variables are set.
 * A failure here is logged but NEVER breaks the customer's order.
 */

export type NewOrderInfo = {
  orderNumber: number;
  total: number;
  currency: string;
  customerName: string;
  customerEmail?: string | null;
  shippingName: string;
  shippingPhone: string;
  shippingAddress: string;
  shippingCity: string;
  notes: string | null;
  lines: { name: string; price: number; quantity: number }[];
};

const money = (amount: number, currency: string) =>
  `${new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 }).format(amount)} ${
    currency === "XAF" ? "FCFA" : currency
  }`;

// order data comes from customers: never put it into HTML unescaped
const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const adminUrl = () => {
  const base = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
  return base ? `${base}/fr/admin/orders` : null;
};

/* ------------------------------ E-mail ------------------------------ */

async function sendEmail(o: NewOrderInfo) {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, ORDER_NOTIFY_EMAIL, SMTP_FROM } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS || !ORDER_NOTIFY_EMAIL) {
    console.warn(
      "[notify] e-mail skipped: set SMTP_HOST, SMTP_USER, SMTP_PASS and ORDER_NOTIFY_EMAIL in .env (and restart the dev server)",
    );
    return;
  }

  const port = Number(SMTP_PORT) || 587;
  const transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port,
    secure: port === 465, // 465 = SSL, 587 = STARTTLS
    auth: { user: SMTP_USER, pass: SMTP_PASS },
  });

  const rows = o.lines
    .map(
      (l) =>
        `<tr><td style="padding:4px 12px 4px 0">${l.quantity} × ${esc(l.name)}</td>` +
        `<td style="padding:4px 0;text-align:right">${money(l.price * l.quantity, o.currency)}</td></tr>`,
    )
    .join("");

  const link = adminUrl();

  const html = `
  <div style="font-family:Arial,sans-serif;max-width:520px;color:#123B46">
    <h2 style="margin:0 0 4px">Nouvelle commande n° ${o.orderNumber}</h2>
    <p style="margin:0 0 16px;color:#666">Paiement à la livraison</p>
    <table style="width:100%;border-collapse:collapse;font-size:14px">${rows}
      <tr><td style="padding:10px 12px 0 0;border-top:1px solid #ddd"><b>Total</b></td>
          <td style="padding:10px 0 0;border-top:1px solid #ddd;text-align:right"><b>${money(o.total, o.currency)}</b></td></tr>
    </table>
    <h3 style="margin:20px 0 6px;font-size:15px">Livraison</h3>
    <p style="margin:0;font-size:14px;line-height:1.5">
      ${esc(o.shippingName)}<br>
      Tél : ${esc(o.shippingPhone)}<br>
      ${esc(o.shippingAddress)}, ${esc(o.shippingCity)}
      ${o.notes ? `<br><i>Notes : ${esc(o.notes)}</i>` : ""}
    </p>
    <p style="margin:16px 0 0;font-size:13px;color:#666">Compte client : ${esc(o.customerName)}${
      o.customerEmail ? ` (${esc(o.customerEmail)})` : ""
    }</p>
    ${link ? `<p style="margin:16px 0 0"><a href="${link}" style="color:#E85D3F">Ouvrir les commandes</a></p>` : ""}
  </div>`;

  await transporter.sendMail({
    from: SMTP_FROM || SMTP_USER,
    to: ORDER_NOTIFY_EMAIL,
    subject: `Nouvelle commande n° ${o.orderNumber} — ${money(o.total, o.currency)}`,
    html,
    text: whatsappText(o),
  });
}

/* ----------------------------- WhatsApp ----------------------------- */

function whatsappText(o: NewOrderInfo) {
  const items = o.lines.map((l) => `• ${l.quantity} × ${l.name} — ${money(l.price * l.quantity, o.currency)}`);
  const link = adminUrl();

  return [
    `🛒 Nouvelle commande n° ${o.orderNumber}`,
    "",
    ...items,
    "",
    `Total : ${money(o.total, o.currency)} (paiement à la livraison)`,
    "",
    `Client : ${o.shippingName}`,
    `Tél : ${o.shippingPhone}`,
    `Adresse : ${o.shippingAddress}, ${o.shippingCity}`,
    ...(o.notes ? [`Notes : ${o.notes}`] : []),
    ...(link ? ["", link] : []),
  ].join("\n");
}

// Free "CallMeBot" gateway: sends a WhatsApp message to YOUR OWN number.
async function sendWhatsApp(o: NewOrderInfo) {
  const { WHATSAPP_PHONE, CALLMEBOT_API_KEY } = process.env;
  if (!WHATSAPP_PHONE || !CALLMEBOT_API_KEY) {
    console.warn(
      "[notify] WhatsApp skipped: set WHATSAPP_PHONE and CALLMEBOT_API_KEY in .env (and restart the dev server)",
    );
    return;
  }

  const url = new URL("https://api.callmebot.com/whatsapp.php");
  url.searchParams.set("phone", WHATSAPP_PHONE);
  url.searchParams.set("apikey", CALLMEBOT_API_KEY);
  url.searchParams.set("text", whatsappText(o));

  const res = await fetch(url, { signal: AbortSignal.timeout(10_000) });
  const body = (await res.text()).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, 300);

  // CallMeBot can answer 200 even when it refuses (wrong key, number not activated…),
  // so always show what it said.
  console.log(`[notify] CallMeBot answered ${res.status}: ${body}`);
  if (!res.ok) throw new Error(`CallMeBot answered ${res.status}: ${body}`);
}

/* ------------------------------- Main ------------------------------- */

export async function notifyNewOrder(order: NewOrderInfo) {
  const results = await Promise.allSettled([sendEmail(order), sendWhatsApp(order)]);

  results.forEach((result, index) => {
    if (result.status === "rejected") {
      console.error(`[order ${order.orderNumber}] ${index === 0 ? "e-mail" : "WhatsApp"} notification failed:`, result.reason);
    }
  });
}