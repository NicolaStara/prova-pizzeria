# Guida al Deployment — Meccatronica di Maccioni Beniamino

Questa guida descrive tutti i passi necessari per mettere online il sito in produzione.

---

## 1. MongoDB Atlas

1. Vai su [https://cloud.mongodb.com](https://cloud.mongodb.com) e crea un account gratuito.
2. Crea un nuovo progetto → **Create a Cluster** → scegli il piano **Free (M0)**.
3. Scegli la regione più vicina all'Italia (es. `eu-west-1` AWS Frankfurt o `europe-west` GCP).
4. **Database Access** → Add New Database User:
   - Metodo: Password
   - Username: `meccatronica-app`
   - Password: genera una password sicura e conservala
   - Role: `Atlas admin` oppure `readWriteAnyDatabase`
5. **Network Access** → Add IP Address:
   - Per Vercel: aggiungi `0.0.0.0/0` (tutti gli IP) — Vercel usa IP dinamici
   - In alternativa: usa l'integrazione nativa Vercel ↔ MongoDB Atlas
6. **Connect** → Drivers → seleziona Node.js → copia la stringa di connessione.
7. Sostituisci `<username>`, `<password>` e imposta il database come `meccatronica`.

**Esempio stringa finale:**
```
mongodb+srv://meccatronica-app:PASSWORD@cluster0.xxxxx.mongodb.net/meccatronica?retryWrites=true&w=majority
```

8. Aggiorna `MONGODB_URI` nel file `.env.local` e in Vercel → Environment Variables.

---

## 2. Resend (Email)

1. Vai su [https://resend.com](https://resend.com) e crea un account.
2. **Domains** → Add Domain → inserisci il tuo dominio (es. `meccatronica-maccioni.it`).
3. Resend ti darà dei record DNS (SPF, DKIM, DMARC) da aggiungere al tuo provider DNS (Cloudflare).
4. Verifica il dominio (attendi la propagazione DNS, solitamente 5–30 minuti su Cloudflare).
5. **API Keys** → Create API Key → salva la chiave.
6. Imposta le variabili d'ambiente:
   - `RESEND_API_KEY=re_xxxxxxxx`
   - `FROM_EMAIL=noreply@meccatronica-maccioni.it`
   - `ADMIN_EMAIL=maccionibeniamino@gmail.com`

---

## 3. Twilio WhatsApp

### Opzione A — Sandbox (sviluppo/test, gratis)

1. Registrati su [https://www.twilio.com](https://www.twilio.com).
2. Console → **Messaging** → **Try it out** → **Send a WhatsApp message**.
3. Segui le istruzioni per collegare il tuo telefono al sandbox WhatsApp.
4. Il numero mittente è `whatsapp:+14155238886` (sandbox Twilio).
5. Ottieni **Account SID** e **Auth Token** dalla homepage della Console.
6. Imposta le variabili:
   - `TWILIO_ACCOUNT_SID=ACxxxxxxxxx`
   - `TWILIO_AUTH_TOKEN=xxxxxxxxx`
   - `TWILIO_WHATSAPP_FROM=whatsapp:+14155238886`
   - `OWNER_WHATSAPP=whatsapp:+393477938753`

### Opzione B — WhatsApp Business (produzione)

1. Registra un numero WhatsApp Business tramite Twilio:
   **Messaging** → **Senders** → **WhatsApp Senders**.
2. Completa il processo di verifica Meta Business (richiede account Facebook Business).
3. Una volta approvato, usa il tuo numero WhatsApp verificato come `TWILIO_WHATSAPP_FROM`.

---

## 4. Hotjar

1. Registrati su [https://www.hotjar.com](https://www.hotjar.com).
2. **Sites** → Add new site → inserisci l'URL del sito.
3. Hotjar ti fornirà un **Site ID** numerico (es. `1234567`).
4. Imposta la variabile:
   - `NEXT_PUBLIC_HOTJAR_ID=1234567`
5. Lo script verrà iniettato automaticamente nel layout tramite Next.js `Script` component.

---

## 5. Vercel Deployment

### Prima volta

1. Crea un account su [https://vercel.com](https://vercel.com) (gratis per progetti personali).
2. Fai push del progetto su GitHub (crea un repository privato).
3. Vercel Dashboard → **Add New Project** → importa il repository GitHub.
4. Framework Preset: **Next.js** (rilevato automaticamente).
5. **Environment Variables** → aggiungi tutte le variabili da `.env.local`:
   - `ADMIN_PASSWORD`
   - `ADMIN_JWT_SECRET`
   - `NEXT_PUBLIC_SITE_URL` (imposta l'URL finale del dominio)
   - `MONGODB_URI`
   - `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_WHATSAPP_FROM`, `OWNER_WHATSAPP`
   - `RESEND_API_KEY`, `FROM_EMAIL`, `ADMIN_EMAIL`
   - `NEXT_PUBLIC_HOTJAR_ID`
   - `CRON_SECRET` (una stringa random sicura)
   - `NEXT_PUBLIC_PHONE`, `NEXT_PUBLIC_WHATSAPP`, `NEXT_PUBLIC_EMAIL`
6. Clicca **Deploy**.

### Aggiornamenti successivi

Ogni push al branch `main` avvia automaticamente un nuovo deployment.

### Cron Job (Vercel)

Il file `vercel.json` configura il cron job per i promemoria revisione:
- Frequenza: ogni giorno alle **09:00 UTC**
- Endpoint: `/api/cron/revision-reminder`
- Richiede: header `Authorization: Bearer CRON_SECRET`

Vercel invia automaticamente questo header se configuri `CRON_SECRET` nelle variabili d'ambiente.

---

## 6. Cloudflare — Dominio + DNS

### Registrazione dominio

1. Vai su [https://www.cloudflare.com/products/registrar/](https://www.cloudflare.com/products/registrar/).
2. Cerca `meccatronica-maccioni.it` e registralo (o trasferisci da altro registrar).

### Configurazione DNS per Vercel

1. Vercel Dashboard → il tuo progetto → **Settings** → **Domains** → aggiungi il tuo dominio.
2. Vercel ti mostrerà i record DNS da aggiungere.
3. Cloudflare Dashboard → il tuo dominio → **DNS** → aggiungi:
   - Record `CNAME`: `@` → `cname.vercel-dns.com` (oppure `A` con l'IP di Vercel)
   - Record `CNAME`: `www` → `cname.vercel-dns.com`
4. Imposta la modalità proxy su **DNS only** (nuvola grigia) per i record Vercel,
   altrimenti lascia il proxy Cloudflare attivo per i vantaggi CDN.
5. **SSL/TLS** → imposta su **Full (strict)** per crittografia end-to-end.

### Record Resend (email) su Cloudflare

Aggiungi i record forniti da Resend nella sezione DNS:
- Record `TXT` per SPF
- Record `CNAME` per DKIM (x2)
- Record `TXT` per DMARC (opzionale ma consigliato)

### Cloudflare Security (opzionale ma consigliato)

- **WAF** → abilita le regole base gratuite
- **Bot Fight Mode** → attiva
- **Rate Limiting** → puoi aggiungere regole extra per `/api/admin/login`
- **Page Rules** → forza HTTPS su tutto il traffico

---

## Variabili d'ambiente — Riepilogo

| Variabile | Dove ottenerla | Richiesta in produzione |
|-----------|---------------|------------------------|
| `ADMIN_PASSWORD` | Scegli tu | Sì |
| `ADMIN_JWT_SECRET` | Genera con `openssl rand -hex 32` | Sì |
| `NEXT_PUBLIC_SITE_URL` | Il tuo dominio | Sì |
| `MONGODB_URI` | MongoDB Atlas | Sì |
| `TWILIO_ACCOUNT_SID` | Twilio Console | Sì (per WhatsApp) |
| `TWILIO_AUTH_TOKEN` | Twilio Console | Sì (per WhatsApp) |
| `TWILIO_WHATSAPP_FROM` | Twilio Console | Sì (per WhatsApp) |
| `OWNER_WHATSAPP` | Il tuo numero | Sì (per WhatsApp) |
| `RESEND_API_KEY` | Resend Dashboard | Sì (per email) |
| `FROM_EMAIL` | Dominio verificato Resend | Sì (per email) |
| `ADMIN_EMAIL` | Il tuo indirizzo | Sì (per email) |
| `NEXT_PUBLIC_HOTJAR_ID` | Hotjar Dashboard | No (analytics) |
| `CRON_SECRET` | Genera con `openssl rand -hex 32` | Sì |

---

## Verifica post-deployment

1. Apri il sito e verifica che la homepage carichi correttamente.
2. Testa il BookingBot → invia una prenotazione di prova.
3. Verifica che arrivi la notifica WhatsApp e l'email all'admin.
4. Accedi a `/admin` → verifica che la prenotazione appaia.
5. Testa login/logout admin.
6. Controlla Hotjar Dashboard → dovrebbe registrare la visita entro pochi minuti.
7. MongoDB Atlas → Collections → verifica che la prenotazione sia nel DB.
