# NexaPilot MCP Server

[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-seethefuturecompany-nexapilot-mcp-b27dcf5c/badge.svg)](https://www.tensorblock.co/mcp/servers/github-seethefuturecompany-nexapilot-mcp-b27dcf5c)

Official **Model Context Protocol (MCP)** server for [NexaPilot](https://nexapilot.xyz) — your 24/7 autonomous AI collections & accounts receivable agent.

Connect **Claude Desktop**, **Cursor**, **Windsurf**, **Cline**, or any MCP-compatible AI assistant directly to your NexaPilot workspace to query overdue invoices, rank collection priorities, log new invoices across 17 currencies, inspect payment promises, and record payments (which automatically stops follow-up reminders).

- **Zero dependencies** (pure Node.js 18+)
- **Interactive no-signup demo:** https://nexapilot.xyz/demo
- **36-second product tour:** https://youtu.be/bwKtI6iPW1Q
- **API & Webhook docs:** https://nexapilot.xyz/developers
- **Free B2B Overdue Invoice Recovery Kit (25 EN/TR WhatsApp & Email Templates + CSV Tracker + n8n Workflow):** https://nexapilot.xyz/templates
- **40% Recurring Affiliate & White-Label Partner Program:** https://nexapilot.xyz/partners

---

## Available MCP Tools (7)

| Tool | Description |
| --- | --- |
| `get_overdue_summary` | Executive summary of overdue invoices grouped by currency + top priority balances to chase first |
| `list_invoices` | List invoices with paid amount, balance, days overdue, and status (`open`, `partial`, `overdue`, `paid`, `cancelled`) |
| `list_customers` | List B2B customers in your workspace |
| `create_customer` | Create a new customer with email and WhatsApp/SMS phone |
| `create_invoice` | Create a new invoice across 17 supported currencies (`USD`, `EUR`, `GBP`, `TRY`, `INR`, `AUD`, `CAD`, `CHF`, `AED`, `SGD`, `JPY`, `SEK`, `NOK`, `DKK`, `PLN`, `BRL`, `MXN`) |
| `record_payment` | Record a full or partial payment (automatically stops overdue reminders once paid) |
| `list_payment_promises` | List active, fulfilled, and broken customer payment promises |

---

## Quick Setup (Claude Desktop / Cursor / Windsurf)

1. Generate an API key (`np_live_...`) in **NexaPilot → Settings → Developers**.
2. Clone or download `mcp/server.mjs` (Node.js 18+ required, zero `npm install` needed):

```json
{
  "mcpServers": {
    "nexapilot": {
      "command": "node",
      "args": ["/path/to/nexapilot/mcp/server.mjs"],
      "env": {
        "NEXAPILOT_API_KEY": "np_live_your_api_key_here"
      }
    }
  }
}
```

### Example Prompts Inside Claude / Cursor
- *"Who owes us money right now? Summarize our overdue invoices by currency and rank the top 5 accounts to follow up with."*
- *"Show all broken payment promises from this month."*
- *"Record a $2,400 bank transfer payment against invoice INV-2026-104 so NexaPilot stops chasing them."*
