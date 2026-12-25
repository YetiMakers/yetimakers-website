# Connect an app to the YetiMakers admin

In the admin, open the project and press **Make a key**. The app sends that key with every request:

```
Authorization: Bearer yeti_...
```

Keep the key on the app's server. Never put it in a web page or a phone app.

| Send | To | Fields |
| --- | --- | --- |
| A new enquiry | `POST /api/v1/leads` | `name`, and `contact`, `phone` or `email`; optional `company`, `message` |
| News for the activity list | `POST /api/v1/events` | `message` |
| How the app is doing | `POST /api/v1/status` | `status` (`ok`, `warn` or `down`); optional `version`, `note`, `metrics` (up to 8 numbers or short texts) |

```bash
curl https://YOUR-SITE/api/v1/status -H "Authorization: Bearer $YETI_KEY" -H "Content-Type: application/json" \
  -d '{"status":"ok","version":"1.5.1","metrics":{"Active sites":3}}'
```

To only know whether an app is up, no key is needed: fill in its **health check link** and the admin opens it every 5 minutes.

## Construction ERP (ERPNext), without code

In ERPNext, open **Webhook**, New:

- DocType `Lead`, event `after_insert`
- Request URL `https://YOUR-SITE/api/v1/leads`, method POST, structure JSON
- Header `Authorization` with value `Bearer yeti_...`
- JSON body:

```
{"name": {{ (doc.lead_name or doc.company_name or "Lead") | tojson }}, "company": {{ (doc.company_name or "") | tojson }}, "phone": {{ (doc.mobile_no or "") | tojson }}, "email": {{ (doc.email_id or "") | tojson }}}
```

A health check link for ERPNext is `https://YOUR-ERP/api/method/ping`.
