# LendLoop take-home assignment

Adapted from the take-home section of [Fluence International’s Full-Stack Developer posting on Citizen Remote](https://citizenremote.com/digital-nomad-jobs/fluence-international-inc/full-stack-developer-771460/). The [learning plan](../README.md) suggests an order for building the app.

Build a neighborhood board where people can list tools, request to borrow them, and receive automated notifications and reminders. The assignment allows the use of LLMs to write code.

## Required stack

- Next.js with the App Router and TypeScript
- Clerk for authentication
- Convex for data storage and backend logic
- n8n for workflow automation, self-hosted via Docker or on n8n Cloud

## Public page

- Use the fictional company name **LendLoop** and a short tagline such as “Borrow what you need. Lend what you don’t.”
- Show a read-only list of available tools from Convex. Expose only the tool name and category. Omit owner details.
- Connect a **Sign in to lend or borrow** button to Clerk.

## Signed-in experience

Use a simple, minimal layout. Show all tools with availability status and a category filter. Provide **My listings**, **My requests**, and **Incoming requests** views.

Only signed-in users can perform these actions, subject to the permissions below.

- List a tool with its name, category, condition, and a short description. Example categories include power tools, garden, kitchen, and camping.
- Request a tool for a date range.
- Approve or decline requests for tools they own.
- Mark a loan as returned.

## Roles and permissions

Enforce role and ownership checks in Convex functions. UI restrictions alone are insufficient.

| Role | Permissions |
| --- | --- |
| `user` | Create, edit, and delete their own listings. Act only on requests for their own tools or requests they made as a borrower. |
| `admin` | Remove any listing, view all loans, and mark a lender as a **Trusted Lender**. |

## Automation

Build at least two n8n workflows.

### Request notifications

When a borrow request is created or changes status, Convex calls an n8n webhook. The workflow notifies the relevant user using only the fields needed for that notification. Email, Slack, Discord, and logged mock notifications are all acceptable.

### Overdue reminders

Run a scheduled workflow daily. Fetch overdue loans from a Convex HTTP endpoint, send a reminder to each borrower, and write the reminder status back to Convex.

### Security and reliability

- Secure communication in both directions. Sign webhook payloads and verify signatures on the receiving side. HMAC with a shared secret is one option.
- Store secrets in environment variables and n8n credentials. Keep them out of source code and exported workflow JSON.
- Make write-backs idempotent so retries cannot duplicate records or reminders.
- Retry failures and use an error workflow or equivalent mechanism to make failed runs visible.

### Optional bonus

Show recent automation activity on each loan in the app, such as “Reminder sent 2 days ago.”

## Deliverables

- A GitHub repository containing the application source code and exported n8n workflow JSON files.
- A README covering local setup, including n8n (for example, with Docker Compose), environment variables, architecture, security decisions, and data minimization.
- A short note describing what would change for production.

## Evaluation criteria

- Code structure and clarity
- Security-minded design
- User experience and practicality
- n8n integration design, reliability, and error handling
- Documentation and reasoning
