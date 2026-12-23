# Google Business Scraper

Find local businesses on Google, see which ones don't have a website, and keep track of who you've contacted. It runs on your own computer and opens in your web browser.

![The Google Business Scraper dashboard](docs/screenshot.png)

## What it does

- **Finds businesses.** Type a business type, city and state (for example `plumber`, `Austin`, `TX`) and get up to 60 results with name, phone, address and website.
- **Spots missing websites.** Every business without a website on its Google listing is flagged, and you can show only those.
- **Tracks your progress.** Mark each lead as New, Contacted, Meeting Scheduled, Proposal Sent, Won or Lost.
- **Writes your emails.** Save templates and fill them in for each business. You copy the result into your own email; the app never sends anything.
- **Exports to a spreadsheet.** Download your list as a CSV file for Excel or Google Sheets.

You can try everything with made-up businesses before setting up a Google account. Just skip Step 3.

## Setup

You don't need to know how to code. You'll copy and paste a few commands.

### Step 1: Install Node.js

Node.js is the free program that runs this app. Download the version marked **LTS** from [nodejs.org](https://nodejs.org) and install it with the default options.

### Step 2: Download the app

1. At the top of this page, click the green **Code** button, then **Download ZIP**.
2. Unzip the file, and move the folder somewhere easy to find, such as your Desktop.
3. Open a command window in that folder:
   - **Windows:** open the folder that contains `package.json`, click the address bar, type `cmd` and press Enter.
   - **Mac:** open the **Terminal** app, type `cd` and a space, drag the folder that contains `package.json` into the window, and press Return.
4. Paste this and press Enter. It takes about a minute, and you only do it once:

   ```
   npm install
   ```

### Step 3: Add your Google API key

An API key is like a password that lets the app search Google for you. You need **one key**, for one Google service: **Places API (New)**.

**Get the key**

1. Sign in to the [Google Cloud console](https://console.cloud.google.com/projectcreate) and create a project. Any name works.
2. Open the [Billing page](https://console.cloud.google.com/projectselector/billing), choose your project and link a billing account. Google requires this even if you stay within the free allowance. See [What it costs](#what-it-costs).
3. Open [Places API (New)](https://console.cloud.google.com/apis/library/places.googleapis.com) and click **Enable**. Make sure the name includes "(New)".
4. Open [Keys & Credentials](https://console.cloud.google.com/projectselector/google/maps-apis/credentials) and click **Create credentials**, then **API key**.
5. Under **Select API restrictions**, keep only **Places API (New)**, then click **Create**.
6. Copy the key.

**Put the key in the app**

1. In the same command window as before, paste the line for your computer. It creates your settings file and opens it:

   **Windows**
   ```
   copy .env.example .env && notepad .env
   ```

   **Mac**
   ```
   cp .env.example .env && open -e .env
   ```

2. Paste your key straight after `GOOGLE_PLACES_API_KEY=`, with no spaces or quotation marks:

   ```
   GOOGLE_PLACES_API_KEY=paste-your-key-here
   ```

3. Save and close the file.

> **Keep your key private.** Anyone who has it can run up charges on your account. Don't share your `.env` file or post it online.

### Step 4: Start the app

```
npm start
```

Then open **http://localhost:3000** in your browser.

Keep the command window open while you use the app. To stop, press **Ctrl + C** in that window. Next time, open a command window in the folder and run `npm start` again.

## How to use it

1. **Find leads.** Enter a business type, city and two-letter state, then click **Find Leads**. Businesses already in your list are skipped.
2. **Narrow the list.** Search by name, city or niche, filter by status, or tick **No Website Only**.
3. **Write an email.** Click **Email** next to a business, choose a template, copy the subject and body into your email program, then click **Mark as Generated**.
4. **Edit your templates.** Placeholders such as `{{businessName}}` and `{{city}}` are filled in for each business. The template editor lists all of them.
5. **Update the status** as each conversation moves along.
6. **Export.** Click **Export CSV** to download the businesses currently shown.

## What it costs

The app is free. Google charges for searches beyond a monthly free allowance.

As of December 2026, that allowance is 1,000 requests a month for the type of search this app makes, then $35 per 1,000. Each click of **Find Leads** uses one to three requests, so about 330 full searches a month are free. Check [Google's price list](https://developers.google.com/maps/billing-and-pricing/pricing) for current figures.

**To avoid surprise charges, set a daily limit:** in the Google Cloud console, go to **Google Maps Platform > Quotas**, select **Places API (New)**, and set the daily limit for Text Search requests to **32** or less. A budget alert only emails you; a quota actually stops requests.

## Where your data is stored

Your leads and templates are saved on your computer, in the `backend` folder:

| File | Contains |
|---|---|
| `backend/leads.json` | Your leads, statuses and progress |
| `backend/templates.json` | Your email templates |

- **Back up:** copy both files somewhere safe.
- **Update the app:** download the new version, then copy these two files and your `.env` file into it.
- **Start over, or clear the made-up demo businesses:** stop the app and delete `leads.json`. A new empty one is created for you.

The app has no login, so run it only on your own computer and a network you trust. Don't put it on a public server.

## Troubleshooting

| Problem | What to do |
|---|---|
| `npm` is not recognized / command not found | Install Node.js (Step 1), then close and reopen the command window. |
| `Could not read package.json` | The command window is in the wrong folder. Open the one that contains `package.json`. |
| The businesses look made up | The app can't find your key. Check that the file is named exactly `.env` (not `.env.txt`), is in the same folder as `package.json`, and has been saved. Then restart the app. |
| `API key not valid` | Copy the key again, and check for extra spaces or quotation marks. |
| A message says Places API (New) is disabled or blocked | Enable **Places API (New)** and check that your key is allowed to use it (Step 3). Wait a few minutes and try again. |
| A message mentions billing | Link a billing account to your project (Step 3). |
| A message mentions quota | You've reached your limit. Wait until tomorrow, or raise it in the Google Cloud console. |
| `EADDRINUSE` | Something else is using port 3000. Change `PORT=3000` to `PORT=3001` in `.env`, restart, and open http://localhost:3001. |
| `0 new leads added` | Those businesses are already in your list, or Google found none. Try another business type or a nearby city. |

Changes to `.env` only take effect after you stop and restart the app.

Still stuck? Open an issue from the **Issues** tab at the top of this page. Never include your API key.

## For developers

Node.js 20.18.1 or later, Express, and plain HTML, CSS and JavaScript. Data is kept in JSON files, so there's no database or build step.

```
backend/
  server.js               Starts the app
  routes.js               API routes
  scraper.js              Google Places search and demo data
  leadsController.js      Lead endpoints
  templateController.js   Template endpoints
  storage.js              Reads and writes leads.json
  templateStorage.js      Reads and writes templates.json
frontend/                 The page you see in the browser
```

`npm run dev` restarts the server when a backend file changes.

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/scrape` | Search Google and save new leads |
| `GET` | `/api/leads` | List all leads |
| `GET` | `/api/leads/search` | Filter by `q`, `websiteMissing`, `status` or `niche` |
| `PUT` / `DELETE` | `/api/leads/:id` | Update or delete a lead |
| `GET` / `POST` | `/api/templates` | List or create templates |
| `PUT` / `DELETE` | `/api/templates/:id` | Update or delete a template |

## Responsible use

This is an independent project. It is not affiliated with or endorsed by Google. You are responsible for following the [Google Maps Platform terms](https://cloud.google.com/maps-platform/terms), including the limits on storing Google's data, and the email and privacy laws that apply where you and your contacts are.

## License

[ISC](LICENSE) © Aiden Perez
