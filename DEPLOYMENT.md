# Enquiry database and email setup

The contact forms save enquiries in Neon Postgres and send email notifications through your SMTP server. The API endpoint is designed for Vercel.

1. Create a Neon Postgres database and run [`database/schema.sql`](./database/schema.sql) in the Neon SQL editor once.
2. Get the SMTP host, port, username, and password from your email provider. Use an app password if your provider requires one.
3. Set these environment variables in the Vercel project:
   - `DATABASE_URL`: Neon connection string.
   - `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, and `SMTP_PASS`: SMTP server settings from your email provider.
   - `SMTP_SECURE`: `true` for implicit TLS (usually port 465); `false` for STARTTLS (usually port 587).
   - `ENQUIRY_FROM_EMAIL`: sender address allowed by your SMTP account, for example `Ferret Haven <Info@ferrethavens.com>`.
   - `ENQUIRY_TO_EMAIL`: destination inbox; defaults to `Info@ferrethavens.com`.
4. Deploy the site from the repository root. Vercel installs the dependencies from `package.json` and exposes the endpoint at `/api/enquiries`.

Confirm that your SMTP provider permits connections from Vercel on the chosen port. If it blocks server-to-server SMTP, host the API somewhere that allows outbound SMTP.

Do not commit real environment values. Enquiries are stored even if the notification email fails; in that case, the form reports the delivery issue so the sender can follow up.
