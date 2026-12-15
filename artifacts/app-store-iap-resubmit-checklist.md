# App Store IAP resubmit checklist (1.0.7)

Apple rejection: Guideline **2.1(b)** — IAP products not submitted with the binary.  
Need a **new build (16+)** and all three products attached on the version page.

## Products

| Product ID | Type | Must have |
|---|---|---|
| `embrace_hd_monthly` | Subscription | Availability, price, display name + description, review screenshot |
| `embrace_hd_yearly` | Subscription (1 Year Upfront only) | Same as above. Do **not** set up “Monthly with 12-Month Commitment” |
| `embrace_hd_lifetime` | Non-consumable | Availability, price, display name + description, review screenshot |

## Subscription group

- Group: **Embrace HD Premium**
- Group Display Name (EN-UK): **Embrace HD Premium**
- App Name Display: Use App Name

## Suggested localization copy

**Monthly**

- Display Name: `Embrace HD Monthly`
- Description: `Premium HD Status convert, billed monthly.`

**Yearly**

- Display Name: `Embrace HD Yearly`
- Description: `Premium HD Status convert, billed yearly.`

**Lifetime**

- Display Name: `Embrace HD Lifetime`
- Description: `One-time purchase. Unlock Premium HD Status convert without limits.`  
  (Fix typo: convertion → conversion if still present)

## Do not

- Click **Add for Review** on the individual product / group page alone for the first submission
- Set up Yearly **Monthly with a 12-Month Commitment**

## Resubmit steps (CORRECT App Store Connect flow)

ASC uses **Draft Submissions**. Do **not** submit the app alone first.

1. Confirm Monthly, Yearly, and Lifetime each have availability + localization + price + review screenshot
2. Mac: bump build → Archive → Upload → wait until processed
3. On **1.0.7**, select the new build
4. Build the draft in this order (each page → **Add for Review**):
   1. **Monthly**
   2. **Yearly**
   3. **Lifetime**
   4. Subscription group **Embrace HD Premium**
   5. **Last:** app version **1.0.7** (this puts the app into the same draft as the IAPs)
5. Open **Draft Submissions**
6. Confirm draft has: app version + Monthly + Yearly + Lifetime + group
7. Yellow warnings gone → **Submit for Review**
8. Reply to App Review

### Wrong flow (caused rejections)

- Submitting **1.0.7 alone** so it sits in Items Submitted / Ready for Review without IAPs
- Then trying to submit an IAP-only draft (ASC says “add an app version” because the version is already used)
- Looking for a **+** on the Draft panel (there isn’t one — use **Add for Review** on each item page)

### If app was submitted alone by mistake

1. Cancel / remove the alone **1.0.7** from Items Submitted
2. **Keep** the IAP draft
3. Go to **1.0.7** → **Add for Review** to join that draft
4. Submit the combined draft

## Demo login (App Review Information)

- Username: `+447733198767`
- Password / OTP: `908070`
- Notes: demo account skips WhatsApp activation; Convert shows in-app preview; Premium is Settings → Unlock Premium

## Reply draft

```
Hello App Review Team,

Thank you for the feedback. We are resubmitting with a new binary and have included these In-App Purchase products on the version submission (with App Review screenshots):

• embrace_hd_monthly
• embrace_hd_yearly
• embrace_hd_lifetime

They are available in the app under Settings → Unlock Premium.

Demo login remains:
Username: +447733198767
Password / OTP: 908070

Please let us know if anything is still missing.

Kind regards,
Gixza Limited
```

## Status notes (as of last session)

- Lifetime: localization + availability done (verify screenshot still present)
- Yearly: 1 Year Upfront availability + localization done
- Monthly: was missing availability + localization — confirm fixed before archive
- Build 15 was rejected; next upload must be build **16+**
