# RunnerLink

**Outsource the little things.** RunnerLink is a local hackathon prototype for everyday student-to-student tasks, starting around UCL Bloomsbury.

## Run locally

Use Node.js 22.16 or newer within the Node.js 22 line, or a newer supported LTS.

```sh
npm install
npm run dev
```

Open http://127.0.0.1:5173. Use the same origin for the entire demo, as browser storage is tied to the origin.

```sh
npm test
npm run build
```

## Pitch walkthrough

1. Select **Sign in**, then **Try Alex · requester**.
2. Open **Post**, choose **Use £6 grocery example**, tick the safety confirmation and select **Authorise demo payment and post**.
3. The campus feed opens with **Collect my prepaid groceries** at the top. Open the listing using **View task**.
4. In the header account switcher, select **Sam · Demo** while staying on the listing. Select **Accept task**, then **Start task**.
5. Select **Use demo evidence** to fill the note and handover code **2468**, then **Submit completion**.
6. Switch back to **Alex · Demo** and select **Confirm handover and release demo payment**. Alex can optionally rate Sam.
7. Switch back to **Sam · Demo**. Open **Profile**, then **View demo earnings**. The listing shows a **£5.10** release. The commission is **£0.90**.
8. To repeat with a clean slate, use the flask icon, select **Reset demo data**, then reopen the panel and select **Restore example tasks**. Reset clears local registrations, reports and transactions. Restore adds missing sample listings and refreshes expired open examples.

Alex and Sam can also sign in with `alex@example.test` and `sam@example.test`. Registration creates another local profile. Email entry is a demo account selector and requires no password.

## Architecture

- React, TypeScript and React Router render public pages, the marketplace, dashboard and account pages. Vite serves and builds the app.
- `src/model.ts` contains typed records, seed examples, task transitions, payout arithmetic and earnings derivation.
- `src/App.tsx` owns navigation, the current profile and data writes. Tasks, profiles and reports use localStorage. Account selection uses sessionStorage. Writes re-read shared data and use Web Locks where available to serialize across tabs.
- The task record holds a single release timestamp. The ledger is derived from completed tasks with a release timestamp, so confirming twice cannot create a second credit.
- The On My Way filter matches preset pickup zones and nearby groups without location permission or routing.
- Photo evidence is optional, capped at 500 KB and limited to JPEG, PNG or WebP. It uses the same browser storage quota as other demo data.

## Limits and future integration

Browser storage stays on the same device and origin, can be cleared, and should only contain fictional data. In browsers without Web Locks, simultaneous writes across tabs may race. Reports remain local and have no staffed moderation queue. The handover code is fixed for the demo. Payments, verification, insurance and eligibility checks are absent or simulated. RunnerLink is independent of UCL.

A production pilot would require server-side authentication and authorization, a transactional data store, real payment authorization and payout handling, limited-access evidence storage, safety moderation, and student status, insurance and work eligibility processes.

## Export an assigned task to Notion

RunnerLink can export to one shared Notion data source through its local Vite server. The requester and assigned runner can use the **Notion timeline** section once the task has been accepted. Export sends the task title, its identifier, and a date range from the deadline minus expected duration through the deadline.

1. Create a Notion database. Add a title property called **Name**, a Date property called **Timeline**, and a Text property called **RunnerLink ID**.
2. Add a Timeline view to that database and set it to use the **Timeline** date property.
3. Create a Notion internal connection with read and insert content capabilities. In Notion, add that connection to the database. Copy the data source ID from the database's data source management menu.
4. Copy `.env.example` to `.env.local`. Set `NOTION_TOKEN` and `NOTION_DATA_SOURCE_ID` and restart `npm run dev`. Keep the token out of the browser and version control.
5. Open an accepted task as its requester or runner. Select **Export to Notion**, then **Open in Notion**. A repeat export finds the existing row using **RunnerLink ID**. The row is a snapshot and does not sync subsequent task status changes.

The Vite dev and preview servers supply the endpoint on loopback. A static deployment needs a separate server handling it. RunnerLink's demo profiles are browser-local and do not provide server-side user authentication. Before exposing this endpoint in a production app, verify authentication, task ownership and assignment on the server, and use an authorized destination for each user or team.

- [Notion internal connections](https://developers.notion.com/guides/get-started/getting-started)
- [Notion Timeline view](https://www.notion.com/help/timelines)
