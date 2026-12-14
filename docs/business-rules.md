# LendLoop — Business rules

The [user stories](user-stories.md) describe what people can do. **Required** marks a rule from the [assignment](assignment.md). **Project decision** marks an agreed LendLoop rule. **Proposed** marks a working assumption for the first version.

## Access and ownership

### BR-01 — Public access

**Required.** Guests can browse available tools. The public query returns only the name and category of each tool. A guest cannot change data.

### BR-02 — Permissions

**Required.** Convex checks the authenticated identity, role, and ownership on each protected operation. A direct call must enforce the same restrictions as an action in the app.

| Action | Who can perform it |
| --- | --- |
| Create a listing | Any signed-in user, as its owner |
| Edit a listing | Its owner |
| Delete a listing as its owner | The owner, subject to [BR-06](#br-06--removing-a-listing) |
| Remove any listing from the catalogs | An administrator |
| View a request | The borrower who made it or the owner of the tool |
| Approve or decline a request | The owner of the tool |
| View all loans or mark a lender as trusted | An administrator |

**Proposed.** A user cannot request their own tool. The Trusted Lender designation grants no additional permissions. See [BR-07](#br-07--returns) for the proposed return policy.

## Availability and lending

### BR-03 — Dates

**Proposed.** Use one calendar and time zone for the neighborhood. Use UTC initially. A request starts today or later and ends on or after its start date. Both dates count, so a one-day loan is valid. A loan becomes overdue on the day after its due date if the lender has not recorded a return.

### BR-04 — Availability

**Proposed.** The catalog shows availability **today**. A date range is available if the listing is published, no unreturned loan overlaps any requested day, and no loan for the tool is overdue. Pending requests do not reserve dates. A return releases the remaining days of that loan.

For example, if Ana approves a loan for June 10–12, her drill is still available on June 8. A request for June 9–10 overlaps the booking. A request starting June 13 does not.

### BR-05 — Requests and approval

**Proposed.** A new request starts as `pending`. Check dates and availability at submission and again at approval. Only a pending request can be approved or declined.

Approving a request and creating its single loan must succeed or fail together. If two approvals compete for overlapping dates, only one can succeed. A failed approval leaves the request pending so the lender can decline it. Declining a request never creates a loan.

### BR-06 — Removing a listing

**Project decision.** An owner can delete a listing only when it has no [outstanding loans](glossary.md). An administrator can remove any listing from both the public and signed-in catalogs. Either action prevents new requests.

If an administrator removes a listing with outstanding loans, the owner can still see it and record returns in **My listings**. It disappears from that view as soon as the last outstanding loan is returned. A return never republishes a removed listing.

**Proposed.** When a listing is deleted or removed, the system declines its pending requests and notifies the borrowers.

### BR-07 — Returns

**Proposed.** Only the lender can confirm that the tool is back. The loan must have started and have no recorded return. Record the return once, stop future reminders, and recalculate availability. The original request stays approved.

**Project decision.** Convex limits lender access to outstanding loans. After a return, the lender can still see the request decision in **Incoming requests**. Access to the loan record and its reminders ends, including through direct queries. The borrower retains the returned loan in **My requests**, and administrators retain access to all loans.

## Automation

### BR-08 — Notification recipients

**Required.** Convex triggers an n8n notification when a request is created or changes status. Send only the information needed for that notification. A logged mock notification is acceptable.

| Event | Recipient | Story |
| --- | --- | --- |
| Request submitted | Lender | US-18 |
| Request approved or declined | Borrower | US-19 |
| Loan overdue at the daily check | Borrower | US-20 |

### BR-09 — Daily reminders

**Required.** Each day, n8n fetches overdue loans from Convex, sends reminders, and writes the results back to Convex. Retrying a run must not duplicate reminders or records.

**Proposed.** Identify a reminder by loan and calendar day. Keep the original day on retries. If delivery succeeded but the write-back failed, retry the write-back alone. The next day allows a new reminder if the loan is still overdue.

### BR-10 — Workflow safeguards

**Required.** Verify signed requests in both directions between Convex and n8n. Reject invalid signatures before sending notifications or changing data. Keep secrets in environment variables or n8n credentials and out of source code and exported workflows. Retry failures and make failed runs visible through an error workflow or equivalent mechanism.
