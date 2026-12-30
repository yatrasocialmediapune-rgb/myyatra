# Refer & Earn: connect the Google Sheet (about 10 minutes, once)

Do this signed in to the **Gmail account that should own the referral list** (the client's).

1. Open https://sheets.new and name the sheet **My Yatra Referrals**.
2. In the menu choose **Extensions → Apps Script**. Delete the sample code, paste everything from `Code.gs`, and press **Save**.
3. Pick **setup** in the function list at the top and press **Run**. Google asks for permission: choose the account and allow it.
   Google may say the app isn't verified, because it is your own private script. Choose **Advanced → Go to (project name)**.
4. Go back to the sheet. There are now two tabs, **Partners** and **Bookings**.
5. In Apps Script choose **Deploy → New deployment**, click the gear and pick **Web app**. Set:
   - Execute as: **Me**
   - Who has access: **Anyone**
6. Press **Deploy** and copy the **Web app URL**. It ends in `/exec`.
7. Put that address in `data/site.json` → `referral.endpoint`, build and push.

"Anyone" only lets the website send a registration in. Nobody can open or read the sheet unless you share it.

**If you change Code.gs later:** Deploy → Manage deployments → pencil → Version: **New version** → Deploy. The address stays the same.

**While `referral.endpoint` is empty** the page still works: the form opens WhatsApp with the person's details, and you reply with a code yourself.

## Using the sheet
- **Partners** fills in by itself. Don't edit the codes.
- **Bookings** is filled in by you: when a WhatsApp enquiry has a referral code, type the code in column B. The partner's name and number appear by themselves. Then keep the status and reward columns up to date.
