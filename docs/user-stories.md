# LendLoop — User stories

The bullet points below each story describe its acceptance criteria. The [business rules](business-rules.md) distinguish [assignment requirements](assignment.md) from proposed decisions. See the [glossary](glossary.md) for terms and the [domain model](domain-model.md) for relationships and state changes.

## 1. Guest

### US-01 — Browse available tools

As a guest, I want to see the name and category of each available tool so that I can find out what I can borrow before signing in.

- The public page displays **LendLoop**, a short tagline, and a read-only list of tools available today.
- The public Convex response contains only the name and category of each tool. It excludes owner details, identifiers, and descriptions.
- An unavailable tool appears in neither the public response nor the page.

### US-02 — Sign in

As a guest, I want to sign in so that I can lend and borrow tools.

- **Sign in to lend or borrow** opens the Clerk sign-in flow.
- After sign-in, I can access the catalog and all three personal views.
- If I cancel sign-in, I remain a guest and Convex rejects protected actions.

## 2. User

### US-03 — Browse all tools

As a user, I want to browse all tools and see their availability so that I can decide which tools to request.

- The catalog shows every published tool, including those currently on loan.
- Each tool shows today's availability. A future booking alone does not make it unavailable today.

### US-04 — Filter tools by category

As a user, I want to filter tools by category so that I can find the kind of tool I need.

- Selecting a category shows only matching tools and preserves their availability labels.
- Clearing the filter restores all published tools.

### US-05 — Create a listing

As a user, I want to list a tool I own with its name, category, condition, and a short description so that neighbors can decide whether it meets their needs.

- A listing requires a name, category, condition, and short description.
- Convex assigns ownership to the signed-in user. Supplying another user's identity cannot transfer ownership.
- The new listing appears in **My listings** and the signed-in catalog.

### US-06 — View my listings

As a lender, I want to see the availability and outstanding loans for each of my listings so that I know when I can lend each tool again.

- **My listings** shows all my published tools and excludes other users' tools.
- Each listing shows today's availability and the status, start date, and due date of each scheduled, active, or overdue loan.
- A listing removed by an administrator stays in **My listings** while it has outstanding loans and is marked as removed.
- Returned loans are absent from both **My listings** and the data Convex returns to me as a lender.

### US-07 — Edit a listing

As a user, I want to edit my own listings so that I can keep the tool details up to date.

- I can update the name, category, condition, and description of my listing. The changes persist after a reload.
- Convex rejects an edit by another user and keeps the original values.

### US-08 — Delete a listing

As a user, I want to delete my own listings so that I can stop offering tools I no longer wish to lend.

- Convex prevents me from deleting a listing with any scheduled, active, or overdue loan.
- Once there are no outstanding loans, deleting the listing removes it from both catalogs and **My listings** and blocks new requests.
- Under the [removal policy](business-rules.md#br-06--removing-a-listing), pending requests are declined and their borrowers are notified.
- A different user without administrator permissions cannot remove my listing.

### US-09 — Request a tool

As a borrower, I want to request a tool for a specific date range so that I can borrow it when I need it.

- A valid request for another user's tool appears as pending for both participants.
- I can request a single day. Convex rejects missing dates, past start dates, and end dates before the start date.
- Convex rejects requests for my own tool or for [unavailable dates](business-rules.md#br-04--availability).

### US-10 — View my requests

As a borrower, I want to track my requests and any resulting loans so that I know whether I can borrow a tool and when it is due back.

- **My requests** shows only requests I submitted, with the tool, requested dates, and current decision.
- Approved requests also show the due date and current loan status, including a recorded return.

### US-11 — View incoming requests

As a lender, I want to see all incoming requests for my tools so that I can identify which ones need a response.

- **Incoming requests** shows requests for my tools with the borrower, tool, dates, and status.
- Only pending requests offer approval and decline actions.
- An approved request stays approved after the tool is returned. This view shows the request decision without the loan's status, return date, or return action.
- Only the borrower and the listing owner can retrieve the request through Convex.

### US-12 — Approve a request

As a lender, I want to approve a request for one of my tools so that the borrower can use it on the agreed dates.

- Approving a pending request changes its status to approved and creates one loan for the requested dates.
- Convex rechecks dates and availability. Two simultaneous approvals for overlapping dates on the same tool cannot both succeed.
- A repeat approval or an attempt by anyone other than the owner leaves the request and loans unchanged.

### US-13 — Decline a request

As a lender, I want to decline a request for one of my tools so that the borrower knows to make other arrangements.

- Declining a pending request updates both participants' views without creating a loan or reserving dates.
- Convex rejects attempts to decline a request that is already approved or declined, or one for another user's tool.

### US-14 — Mark a loan as returned

As a lender, I want to mark a loan as returned so that my tool becomes available for others to borrow again.

The following criteria use the [proposed lender confirmation policy](business-rules.md#br-07--returns).

- I can confirm a return for an active or overdue loan from **My listings**, even if an administrator removed the listing.
- The loan disappears from my outstanding loans. The borrower sees it as returned in **My requests**.
- A published tool becomes available again if no other loan blocks it. A removed listing disappears from **My listings** after the last outstanding loan is returned.
- Convex rejects an early attempt on a scheduled loan, a duplicate return, or confirmation by anyone other than the lender.

## 3. Administrator

### US-15 — Remove any listing

As an administrator, I want to remove any listing so that I can moderate the platform.

- I can remove any listing from both catalogs, even if it has outstanding loans. Convex blocks new requests for it.
- Under the [removal policy](business-rules.md#br-06--removing-a-listing), the lender retains access through **My listings** until the last outstanding loan is returned. The listing stays unpublished.
- A non-owner without administrator permissions cannot perform the same operation directly through Convex.

### US-16 — View all loans

As an administrator, I want to view all loans in the system so that I can monitor lending activity.

- I can see scheduled, active, overdue, and returned loans across all users, including loans for removed listings.
- Each entry identifies the tool, lender, borrower, dates, and loan status.
- Convex denies access to the system-wide loan list to users without administrator permissions.

### US-17 — Mark a lender as trusted

As an administrator, I want to mark a lender as a Trusted Lender so that other users can identify reliable lenders.

- After I mark a lender as trusted, signed-in users can see the designation on that lender's listings.
- The designation does not change the lender's permissions or expose their identity on the public page.
- Convex rejects attempts by users without administrator permissions to assign the designation.

## 4. Notifications and reminders

Both workflows must meet the [workflow safeguards](business-rules.md#br-10--workflow-safeguards). A logged mock notification counts as delivery for these checks.

### US-18 — Receive borrow request notifications

As a lender, I want to receive a notification when someone requests one of my tools so that I can respond promptly.

- Creating a request triggers a signed Convex webhook to n8n. The lender receives a notification identifying the tool and requested dates.
- The payload contains only the data needed for delivery. A rejected submission or invalid signature produces no notification.

### US-19 — Receive request status notifications

As a borrower, I want to receive a notification when the status of my request changes so that I can plan around the lender's response.

- Approval and decline each trigger a notification to the borrower identifying the tool, dates, and decision.
- A failed approval or decline leaves the status unchanged and sends no decision notification.

### US-20 — Receive overdue reminders

As a borrower, I want to receive a daily reminder while a loan is overdue so that I remember to return the tool.

- The daily n8n workflow fetches overdue loans from a Convex HTTP endpoint, reminds each affected borrower, and records the outcome in Convex.
- Convex rejects an invalid signature on either the fetch or the write-back without disclosing loan data or changing reminder records.
- A loan due today and a returned loan receive no reminders.
- Retrying the same run produces no duplicate reminder or result. A loan still overdue the next day receives a new reminder.
- A failed write-back is visible and can be retried without resending the reminder.

## 5. Optional features

### US-21 — View automation activity

As a user, I want to view recent automation activity associated with my borrow requests and loans so that I can track when notifications and reminders were sent.

The [assignment bonus](assignment.md#optional-bonus) covers loans. This story extends it to requests.

- A participant can see recent request notifications and their delivery times, even if the request is pending or declined.
- Borrowers can see recent reminders for their loans in **My requests**, such as “Reminder sent 2 days ago.”
- Lenders can see reminders only for outstanding loans in **My listings**. Returning a tool also ends lender access to that loan's reminder history.
- Each entry distinguishes successful delivery from failure. Unrelated users cannot read another user's activity.
