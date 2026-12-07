/**
 * The shared shell for every Eat Easy email: table layout and inline styles so it renders
 * the same in Gmail, Outlook and Apple Mail, plus a dark palette for clients that honour
 * prefers-color-scheme. Templates fill in the blocks below.
 */

const C = {
  page: "#f6f6f9",
  card: "#ffffff",
  ink: "#212134",
  body: "#4a4a6a",
  muted: "#8e8ea9",
  line: "#eaeaef",
  plum: "#615793",
  plumSoft: "#ebeaf2",
  orange: "#ff7b2c",
  amber: "#ffb01d",
};

const FONT = "'Mulish','Segoe UI',Helvetica,Arial,sans-serif";

export function escape(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

export const block = {
  heading: (text: string) =>
    `<h1 class="ee-ink" style="margin:0 0 12px;font:800 26px/1.25 ${FONT};color:${C.ink};letter-spacing:-0.4px">${escape(text)}</h1>`,

  paragraph: (html: string) =>
    `<p class="ee-body" style="margin:0 0 16px;font:400 16px/1.6 ${FONT};color:${C.body}">${html}</p>`,

  /** A big, spaced-out one-time code. */
  code: (code: string) => `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:8px 0 24px">
      <tr><td align="center" class="ee-code" style="background:${C.plumSoft};border-radius:16px;padding:22px 12px">
        <div class="ee-ink" style="font:800 34px/1 'DM Sans',${FONT};letter-spacing:12px;color:${C.ink};padding-left:12px">${escape(code)}</div>
        <div class="ee-muted" style="margin-top:10px;font:600 12px/1 ${FONT};color:${C.muted};text-transform:uppercase;letter-spacing:1.5px">Expires in 1 hour</div>
      </td></tr>
    </table>`,

  /** A bulletproof button (a padded table cell, so it works without images or CSS support). */
  button: (label: string, href: string) => `
    <table role="presentation" cellpadding="0" cellspacing="0" style="margin:4px 0 24px">
      <tr><td style="border-radius:14px;background:${C.orange};background-image:linear-gradient(90deg,${C.amber},${C.orange})">
        <a href="${escape(href)}" style="display:inline-block;padding:15px 30px;font:700 16px/1 ${FONT};color:#ffffff;text-decoration:none;border-radius:14px">${escape(label)}</a>
      </td></tr>
    </table>`,

  /** The raw link, for when the button is blocked. */
  fallbackLink: (href: string) =>
    `<p class="ee-muted" style="margin:0 0 8px;font:400 13px/1.6 ${FONT};color:${C.muted}">Button not working? Paste this into your browser:<br><a href="${escape(href)}" style="color:${C.plum};word-break:break-all">${escape(href)}</a></p>`,

  divider: () => `<div class="ee-line" style="height:1px;background:${C.line};margin:24px 0"></div>`,
};

export function layout({ preheader, body, footnote, siteUrl }: { preheader: string; body: string; footnote: string; siteUrl: string }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light dark">
<meta name="supported-color-schemes" content="light dark">
<title>Eat Easy</title>
<style>
  @media (prefers-color-scheme: dark) {
    .ee-page { background:#212134 !important; }
    .ee-card { background:#2c2c45 !important; border-color:#32324d !important; }
    .ee-ink { color:#ffffff !important; }
    .ee-body { color:#c0c0cf !important; }
    .ee-muted { color:#8e8ea9 !important; }
    .ee-code { background:#32324d !important; }
    .ee-line { background:#3d3d5c !important; }
  }
  @media (max-width:520px) { .ee-pad { padding:28px 22px !important; } }
</style>
</head>
<body class="ee-page" style="margin:0;padding:0;background:${C.page}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${escape(preheader)}&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" class="ee-page" style="background:${C.page}">
  <tr><td align="center" style="padding:40px 16px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px">
      <tr><td style="padding:0 4px 20px">
        <a href="${escape(siteUrl)}" style="text-decoration:none">
          <table role="presentation" cellpadding="0" cellspacing="0"><tr>
            <td style="width:36px;height:36px;border-radius:11px;background:${C.plum};background-image:linear-gradient(135deg,#8981ae,${C.plum});text-align:center;vertical-align:middle">
              <div style="margin:0 auto;width:18px;height:9px;border-radius:0 0 9px 9px;background:${C.orange};background-image:linear-gradient(90deg,${C.amber},${C.orange})"></div>
            </td>
            <td style="padding-left:10px;font:800 19px/1 'DM Sans',${FONT};letter-spacing:-0.3px"><span class="ee-ink" style="color:${C.ink}">Eat</span><span style="color:${C.orange}">Easy</span></td>
          </tr></table>
        </a>
      </td></tr>
      <tr><td class="ee-card ee-pad" style="background:${C.card};border:1px solid ${C.line};border-radius:24px;padding:40px 36px">
        ${body}
      </td></tr>
      <tr><td style="padding:24px 8px 0">
        <p class="ee-muted" style="margin:0 0 6px;font:400 12px/1.6 ${FONT};color:${C.muted}">${footnote}</p>
        <p class="ee-muted" style="margin:0;font:400 12px/1.6 ${FONT};color:${C.muted}">Eat Easy · Food, made easy · Lagos, Nigeria</p>
      </td></tr>
    </table>
  </td></tr>
</table>
</body>
</html>`;
}
