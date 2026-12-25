export type EmailContent = {
  heading: string;
  body: string;
  buttonLabel: string;
  buttonUrl: string;
  unsubscribeUrl?: string;
  footer?: string;
};

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function renderEmail(content: EmailContent): { html: string; text: string } {
  const heading = escapeHtml(content.heading);
  const body = escapeHtml(content.body);
  const label = escapeHtml(content.buttonLabel);
  const href = escapeHtml(content.buttonUrl);
  const footer = content.footer
    ? `<p style="margin:28px 0 0;font-size:12px;line-height:1.5;color:#3E4651">${escapeHtml(content.footer)}</p>`
    : "";
  const unsubscribe = content.unsubscribeUrl
    ? `<p style="margin:28px 0 0;font-size:12px;line-height:1.5;color:#3E4651">Ces rappels s'arrêtent ici : <a href="${escapeHtml(content.unsubscribeUrl)}" style="color:#3E4651">ne plus recevoir les rappels</a>.</p>`
    : "";
  const html = `<!doctype html>
<html lang="fr">
<body style="margin:0;background:#F4F5F7;color:#121417;font-family:Helvetica,Arial,sans-serif">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
    <tr><td align="center" style="padding:32px 16px">
      <table role="presentation" width="100%" style="max-width:480px">
        <tr><td style="font-size:15px;font-weight:400;letter-spacing:0.28em;color:#121417">RINGLINK</td></tr>
        <tr><td style="padding-top:28px;font-size:28px;line-height:1.2;font-weight:400;letter-spacing:0.04em">${heading}</td></tr>
        <tr><td style="padding-top:12px;font-size:16px;line-height:1.5;color:#3E4651">${body}</td></tr>
        <tr><td style="padding-top:28px">
          <a href="${href}" style="display:inline-block;background:#121417;color:#F4F5F7;text-decoration:none;border-radius:12px;padding:14px 22px;font-size:15px;font-weight:400">${label}</a>
        </td></tr>
        <tr><td>${footer}${unsubscribe}</td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
  const text = [
    "Ringlink",
    "",
    content.heading,
    "",
    content.body,
    "",
    `${content.buttonLabel} : ${content.buttonUrl}`,
    content.footer ? `\n${content.footer}` : "",
    content.unsubscribeUrl ? `\nNe plus recevoir les rappels : ${content.unsubscribeUrl}` : "",
  ].join("\n");
  return { html, text };
}
