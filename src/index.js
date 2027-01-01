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

    if (request.method === "POST" && url.pathname === "/api/connect") {
      try {
        const formData = await request.formData();
        const name = (formData.get("name") || "").toString().trim() || "Friend";
        const email = (formData.get("email") || "").toString().trim();
        const interest = (formData.get("interest") || "General").toString().trim();
        const message = (formData.get("message") || "").toString().trim();
        const createdAt = new Date().toISOString();

        // Persist submission to Cloudflare D1 database
        if (env.DB) {
          await env.DB.prepare(
            "INSERT INTO submissions (created_at, name, email, interest, message) VALUES (?, ?, ?, ?, ?)"
          )
            .bind(createdAt, name, email, interest, message)
            .run();
        }

        // Structured JSON log captured by Cloudflare Workers Observability
        console.log(
          JSON.stringify({
            event: "connect_form_submission",
            timestamp: createdAt,
            persisted: Boolean(env.DB),
            name,
            email,
            interest,
            message,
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
    onclick="window.location.reload()"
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
};
