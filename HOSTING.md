# Flower studio

Visitors can create and view gifts without an account. Select a wrap or ready-made bouquet, then Send. Create link & QR works without the owner's code. Visitors can copy a link, open their email app or use the device share sheet.

## GoDaddy deployment

1. Back up your existing app. Deploy the latest main commit of PogiPhatzxxx/flowers from the repository root or upload a fresh ZIP of that commit. Install dependencies from package.json and run npm start. Use a supported Node.js release with native fetch, preferably Node 22 or 24.
   Restart the Node.js app after deployment because server.js loads files at startup. Compare /version.json on the domain and local server to verify the frontend files match.
2. Enable managed MySQL. The server reads DB_HOST, DB_PORT, DB_USER, DB_PASSWORD and DB_NAME. It creates flower_cards automatically. Preview and live deployments may share the same database. Use one active scheduler environment for real deliveries.
3. Keep the original private GIFT_KEY (at least 32 characters) and SEND_CODE (at least 16 characters, different from GIFT_KEY). Changing GIFT_KEY makes existing gifts unreadable. Never add secrets to the ZIP or Git. PUBLIC_URL defaults to https://ph4txzh-0x0.xyz and must be an HTTPS origin.
4. Use a test gift first. Scan its QR on a second device, open the envelope, confirm the flowers and check the letter. Test a direct message to your own mailbox before scheduling.
5. Scheduled email uses the owner's code. Delivery dates are interpreted in the sender's local time up to 90 days ahead. The server checks every 30 seconds while awake. If suspended it catches up when restarted. The app claims a job before sending and does not retry uncertain attempts. Check unconfirmed or stuck sending entries before resending. Accepted means the gateway accepted the email. No inbox delivery or opening is inferred.

## Storage

New links expire after 180 days from creation or scheduled delivery. Letter content, photos, audio, reactions and pending addresses are encrypted at rest. A password gates reading, not end-to-end encryption. Share it separately. Anyone with a working gift link and password can reply or acknowledge opening. Replies replace the previous reply. Old embedded links remain readable but lack management features.

Copy the gift link before closing the composer. No new sender history is saved in the browser.

Configure hosting request limits for 4 MB JSON. Public creation has basic per-process rate limits. Monitor database growth and set hosting quotas before large public launches. Media and recordings need HTTPS and browser support. Canvas exports exclude letter text, controls and sound.

## Local checks

Use npm install and npm test with Node 22.13+ or 24. Tests use an in-memory SQLite database and mock email. For local development only, set LOCAL_FLOWERS_DB to a private SQLite path outside the web root, leave DB_HOST unset, and provide test secrets. Real email requires GoDaddy's gateway. Links target the configured HTTPS origin.
