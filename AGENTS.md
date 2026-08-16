# Channel Manager Development Guidelines

## 1. Project Overview

This repository contains an open-source, self-hostable multi-channel messaging platform designed to unify customer communications across:

* WhatsApp
* Instagram
* Facebook Messenger
* Telegram
* Email
* Custom Webhooks

The platform provides a unified inbox where customer conversations from different communication channels can be normalized into a common internal message model.

The primary goal is to build a reliable, modular, secure, and maintainable platform without depending on paid third-party middleware services.

### Important distinction

The application itself must not require paid middleware APIs.

However, external communication platforms may have their own:

* API policies
* account requirements
* verification requirements
* rate limits
* usage restrictions
* infrastructure costs
* commercial terms

Never claim that communication through every external platform is guaranteed to be completely free.

---

# 2. Primary Technology Stack

Use the following stack unless there is a documented technical reason to change it.

### Backend

* Node.js
* TypeScript
* Express.js
* PostgreSQL
* REST APIs
* Webhooks
* WebSocket or Server-Sent Events where appropriate

### Frontend

* React
* TypeScript
* Vite
* Responsive UI

### Database

* PostgreSQL
* SQL migrations
* UUID primary keys
* Foreign-key relationships
* Appropriate indexes
* Transaction-safe operations

### Testing

* Unit tests
* Integration tests
* Webhook tests
* API tests

Use the repository's existing testing framework if one already exists.

---

# 3. Repository Structure

```text
channel-manager/
├── AGENTS.md
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── repositories/
│   │   ├── integrations/
│   │   ├── webhooks/
│   │   ├── models/
│   │   ├── types/
│   │   └── utils/
│   └── tests/
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── layouts/
│   │   ├── services/
│   │   ├── hooks/
│   │   ├── stores/
│   │   ├── types/
│   │   └── utils/
│   └── tests/
│
├── database/
│   ├── migrations/
│   ├── seeds/
│   └── schema.sql
│
├── integrations/
│   ├── whatsapp/
│   ├── instagram/
│   ├── messenger/
│   ├── telegram/
│   ├── email/
│   └── webhooks/
│
├── tests/
│   ├── unit/
│   ├── integration/
│   └── fixtures/
│
└── README.md
```

Do not create unnecessary directories.

If the existing repository differs from this structure, inspect the repository first and preserve the existing architecture unless there is a strong reason to refactor it.

---

# 4. Core Architectural Principle

The application must use a **channel adapter architecture**.

The core messaging system must not contain platform-specific logic.

Each channel integration should translate its platform-specific events into the internal unified messaging format.

Conceptually:

```text
WhatsApp ───────┐
Instagram ──────┤
Messenger ──────┤
Telegram ───────┤──> Channel Adapter ──> Unified Message
Email ──────────┤
Webhook ────────┘
```

The reverse direction should work similarly:

```text
Unified Message
       │
       ▼
Channel Adapter
       │
       ▼
External Platform
```

This allows additional channels to be added without modifying the core messaging engine.

---

# 5. Unified Message Model

All incoming messages must eventually be normalized into a common internal representation.

Minimum structure:

```ts
interface UnifiedMessage {
  id: string;
  channel: ChannelType;
  conversationId: string;
  senderId: string;
  senderName?: string;
  text?: string;
  timestamp: string;
  metadata?: Record<string, unknown>;
}
```

The model may be expanded when required.

For example:

```ts
interface UnifiedMessage {
  id: string;
  channel: ChannelType;
  conversationId: string;
  senderId: string;
  senderName?: string;
  recipientId?: string;
  text?: string;
  attachments?: MessageAttachment[];
  direction: "inbound" | "outbound";
  status?: MessageStatus;
  timestamp: string;
  metadata?: Record<string, unknown>;
}
```

Do not force every channel to expose identical platform-specific fields.

Use `metadata` for channel-specific information that does not belong in the core model.

---

# 6. Channel Adapter Interface

Every integration should follow a common interface.

Example:

```ts
interface ChannelAdapter {
  channel: ChannelType;

  verifyWebhook(request: unknown): boolean;

  parseIncomingMessage(request: unknown): UnifiedMessage[];

  sendMessage(
    conversationId: string,
    message: OutgoingMessage
  ): Promise<SendMessageResult>;
}
```

The exact interface may evolve as the system develops.

The important requirement is that the core application communicates with channels through adapters rather than directly calling platform APIs throughout the codebase.

---

# 7. Webhook Requirements

Webhook handlers must be:

* Secure
* Idempotent
* Testable
* Fast
* Observable
* Safe against malformed input

Never assume that an external platform will send valid data.

Every webhook handler should validate:

1. Request authenticity where supported
2. Required fields
3. Event type
4. Message identifiers
5. Timestamps where relevant
6. Payload structure

Duplicate webhook events must not create duplicate messages.

Use an idempotency strategy based on the external event/message identifier.

---

# 8. Security Rules

Never commit:

* API keys
* Access tokens
* Refresh tokens
* Passwords
* Webhook secrets
* Database credentials
* Private keys

Use environment variables.

Example:

```env
DATABASE_URL=
JWT_SECRET=
META_APP_SECRET=
META_VERIFY_TOKEN=
TELEGRAM_BOT_TOKEN=
EMAIL_PROVIDER_CONFIG=
```

Never expose server-side secrets to the frontend.

Never place platform access tokens in frontend source code.

Never log secrets or authentication tokens.

Sensitive values must be redacted from logs.

---

# 9. Database Principles

Use PostgreSQL as the source of truth.

The database should support at minimum:

* users
* workspaces/organizations
* channels
* channel_accounts
* contacts
* conversations
* messages
* message_attachments
* webhook_events
* audit_logs

Use UUIDs for primary identifiers unless there is a documented reason not to.

Use foreign keys for relationships.

Add indexes for frequently queried fields such as:

* conversation_id
* channel
* sender_id
* timestamp
* external_message_id
* workspace_id

Never modify production schema manually when a migration should be used.

Every schema change must have a migration.

---

# 10. Multi-Tenant Design

The system should be designed so multiple organizations can use the same application safely.

Where applicable, records should belong to a workspace/organization.

Users must only be able to access data belonging to organizations they are authorized to access.

Never rely only on frontend filtering for authorization.

Authorization must be enforced by the backend.

---

# 11. API Design

Use RESTful APIs with clear resource boundaries.

Examples:

```text
GET    /api/conversations
GET    /api/conversations/:id
GET    /api/conversations/:id/messages
POST   /api/conversations/:id/messages

GET    /api/contacts
GET    /api/contacts/:id

GET    /api/channels
POST   /api/channels
DELETE /api/channels/:id

POST   /api/webhooks/:channel
```

Use consistent error responses.

Example:

```json
{
  "error": {
    "code": "INVALID_REQUEST",
    "message": "The request is invalid."
  }
}
```

Do not expose internal stack traces to clients in production.

---

# 12. Frontend Principles

The frontend should provide a unified inbox experience.

The core interface should eventually support:

```text
┌───────────────────────────────────────────────┐
│ Channel Manager                               │
├──────────────┬────────────────────────────────┤
│ Conversations│ Conversation                  │
│              │                                │
│ WhatsApp     │ Customer Name                  │
│ Instagram    │ ─────────────────────────────  │
│ Messenger    │ Customer message               │
│ Telegram     │                                │
│ Email        │ Customer message               │
│              │                                │
│              │ ─────────────────────────────  │
│              │ [ Write a message... ] [Send] │
└──────────────┴────────────────────────────────┘
```

The interface should clearly identify the originating channel.

Do not create separate duplicated conversation UIs for every platform.

Use reusable components.

---

# 13. Channel Isolation

A failure in one integration must not crash the entire messaging system.

For example:

```text
Telegram API failure
        │
        ▼
Telegram adapter reports error
        │
        ▼
Core messaging system continues running
        │
        ├── WhatsApp continues
        ├── Instagram continues
        └── Messenger continues
```

Channel-specific failures should be isolated and logged.

---

# 14. Error Handling

Never silently swallow errors.

Errors should contain enough information to diagnose the problem without exposing secrets.

Use structured logging where practical.

External API failures should distinguish between:

* Authentication errors
* Permission errors
* Rate limits
* Invalid requests
* Temporary failures
* Network failures
* Unknown failures

Retry only when retrying is safe.

Do not blindly retry non-idempotent operations.

---

# 15. Testing Requirements

Every significant feature must include tests.

At minimum test:

### Unit tests

* Message normalization
* Channel detection
* Payload parsing
* Validation
* Authentication logic
* Authorization logic
* Error handling

### Integration tests

* Webhook endpoints
* Database operations
* Conversation creation
* Message creation
* Channel adapters
* API endpoints

### Regression tests

When fixing a bug, create a regression test whenever practical.

Never remove existing tests simply to make the test suite pass.

---

# 16. Development Workflow

Before making changes:

1. Inspect the repository.
2. Read the relevant existing code.
3. Understand the current architecture.
4. Identify existing tests.
5. Avoid unnecessary rewrites.

When implementing a feature:

1. Make the smallest coherent change.
2. Follow existing conventions.
3. Add or update tests.
4. Run formatting/linting if configured.
5. Run the complete test suite.
6. Inspect changed files.
7. Verify that no secrets were introduced.
8. Update documentation when behavior or architecture changes.

---

# 17. Verification

After creating or modifying files, inspect the resulting files.

Run the project's test suite.

The preferred command is:

```bash
npm test
```

If the repository contains separate frontend and backend projects, run the appropriate test commands for each project.

Do not report a task as complete if tests are failing unless the failure is clearly unrelated and explicitly documented.

---

# 18. Jules Instructions

Jules must work incrementally.

Do not attempt to implement the entire platform in one task.

For every task:

1. Inspect the repository first.
2. Explain the existing implementation briefly.
3. Identify the files that need to change.
4. Implement the requested change.
5. Add tests.
6. Run tests.
7. Inspect the final changes.
8. Report what changed and what remains.

Do not perform unrelated refactoring.

Do not replace working architecture without a documented reason.

Do not introduce a new framework or major dependency without justification.

Prefer simple, maintainable solutions over unnecessary abstractions.

---

# 19. Dependency Policy

Prefer:

* Node.js standard functionality
* Open-source libraries
* Official platform SDKs/APIs
* Standard HTTP APIs
* PostgreSQL
* Open-source frontend libraries

Before adding a dependency, determine whether the functionality can reasonably be implemented using the existing stack.

Do not add dependencies merely for convenience.

Avoid dependencies that introduce unnecessary vendor lock-in.

---

# 20. Definition of Done

A task is complete only when:

* The feature is implemented.
* Existing functionality is preserved.
* Tests are added or updated.
* Tests pass.
* No secrets are committed.
* Error handling is implemented.
* Documentation is updated when necessary.
* The implementation follows the channel-adapter architecture.
* The final repository is in a buildable/testable state.

---

# 21. Product Philosophy

The most important architectural rule is:

**The core application should know about conversations and messages, not about the implementation details of individual platforms.**

Channels are adapters.

The unified messaging system is the product.

New channels should be addable without rewriting the core system.
