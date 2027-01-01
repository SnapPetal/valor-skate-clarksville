function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // Redirect www.valorskate.org and old workers.dev prod URL -> valorskate.org
    // (Leaves PR preview aliases like pr-*-valor-skate-clarksville.thon-becker.workers.dev intact)
    if (
      url.hostname === "www.valorskate.org" ||
      url.hostname === "valor-skate-clarksville.thon-becker.workers.dev"
    ) {
      url.hostname = "valorskate.org";
      return Response.redirect(url.toString(), 301);
    }

    if (request.method === "POST" && url.pathname === "/api/connect") {
      try {
        const formData = await request.formData();
        const name = (formData.get("name") || "").toString().trim() || "Friend";
        const email = (formData.get("email") || "").toString().trim();
        const interest = (formData.get("interest") || "General").toString().trim();
        const message = (formData.get("message") || "").toString().trim();
        const createdAt = new Date().toISOString();

        // 1. Persist submission to Cloudflare D1 database
        if (env.DB) {
          await env.DB.prepare(
            "INSERT INTO submissions (created_at, name, email, interest, message) VALUES (?, ?, ?, ?, ?)"
          )
            .bind(createdAt, name, email, interest, message)
            .run();
        }

        // 2. Send email notifications via Cloudflare Email Service -> Thon & Wendy's Gmail
        const recipients = (env.EMAIL_TO || "thon.becker@gmail.com,wcbecker16@gmail.com")
          .split(",")
          .map((r) => r.trim())
          .filter(Boolean);
        let emailSent = false;
        let emailError = null;
        if (env.EMAIL && env.EMAIL_FROM && recipients.length > 0) {
          try {
            const safeName = escapeHtml(name);
            const safeEmail = escapeHtml(email);
            const safeInterest = escapeHtml(interest);
            const safeMessage = escapeHtml(message || "(No message provided)");

            for (const recipient of recipients) {
              await env.EMAIL.send({
                to: recipient,
                from: {
                  email: env.EMAIL_FROM,
                  name: "Valor Skate & Serve",
                },
                ...(email ? { replyTo: { email, name } } : {}),
                subject: `[Valor Clarksville] New Connect: ${name} (${interest})`,
                text: [
                  "New Valor Skate & Serve — Clarksville submission:",
                  "",
                  `Name: ${name}`,
                  `Email: ${email || "(not provided)"}`,
                  `Interest: ${interest}`,
                  `Message: ${message || "(none)"}`,
                  `Submitted: ${createdAt}`,
                ].join("\n"),
                html: `
                  <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 560px; color: #121316;">
                    <div style="background: #121316; color: #fce600; padding: 14px 20px; font-weight: 700; letter-spacing: 0.12em;">
                      VALOR SKATE &amp; SERVE &mdash; CLARKSVILLE
                    </div>
                    <div style="padding: 20px; border: 1px solid #e5e8ef; border-top: none;">
                      <h2 style="margin-top: 0;">New Website Connection</h2>
                      <p><strong>Name:</strong> ${safeName}</p>
                      <p><strong>Email:</strong> ${safeEmail || "(not provided)"}</p>
                      <p><strong>Interest:</strong> ${safeInterest}</p>
                      <p><strong>Message:</strong><br/>${safeMessage.replace(/\n/g, "<br/>")}</p>
                      <p style="font-size: 12px; color: #5a606d; margin-top: 20px;">
                        Saved to Cloudflare D1 at ${createdAt}. Reply directly to this email to respond to ${safeName}.
                      </p>
                    </div>
                  </div>
                `,
              });
            }
            emailSent = true;
          } catch (err) {
            emailError = String(err);
          }
        }

        // 3. Structured JSON log captured by Cloudflare Workers Observability
        console.log(
          JSON.stringify({
            event: "connect_form_submission",
            timestamp: createdAt,
            persisted: Boolean(env.DB),
            emailSent,
            emailError,
            name,
            email,
            interest,
          })
        );

        const safeName = escapeHtml(name);
        const safeInterest = escapeHtml(interest);

        const html = `
<div class="form-success">
  <h4>Stoked to meet you, ${safeName}!</h4>
  <p>
    Thanks for connecting with <strong>Valor Skate &amp; Serve — Clarksville</strong>
    (${safeInterest}). We've saved your info and will reach out as soon as our next skatepark
    meetup and launch dates are set.
  </p>
  <button
    type="button"
    class="btn btn--outline"
    hx-get="/partials/connect-form.html"
    hx-target="#connect-form-wrap"
    hx-swap="innerHTML swap:120ms"
  >
    Send Another Note
  </button>
</div>`;

        return new Response(html, {
          status: 200,
          headers: {
            "Content-Type": "text/html; charset=utf-8",
            "Cache-Control": "no-store",
          },
        });
      } catch (err) {
        console.error(JSON.stringify({ event: "connect_form_error", error: String(err) }));
        return new Response(
          `<div class="form-success"><h4>Oops!</h4><p>Something went wrong submitting your note. Please try again.</p></div>`,
          { status: 500, headers: { "Content-Type": "text/html; charset=utf-8" } }
        );
      }
    }

    return env.ASSETS.fetch(request);
  },

  async email(message, env) {
    const recipients = (env.EMAIL_TO || "thon.becker@gmail.com,wcbecker16@gmail.com")
      .split(",")
      .map((r) => r.trim())
      .filter(Boolean);

    console.log(
      JSON.stringify({
        event: "inbound_email_forward",
        from: message.from,
        to: message.to,
        subject: message.headers.get("subject") || "(no subject)",
        recipients,
      })
    );

    await Promise.all(recipients.map((rcpt) => message.forward(rcpt)));
  },
};
