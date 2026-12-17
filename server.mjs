#!/usr/bin/env node
/**
 * NexaPilot MCP Server (Model Context Protocol — stdio JSON-RPC 2.0)
 *
 * Connects Claude Desktop, Cursor, Windsurf, Cline, VS Code, or any MCP-compatible
 * AI agent directly to your NexaPilot accounts-receivable workspace.
 *
 * Environment variables:
 *   NEXAPILOT_API_KEY   Required. Your workspace API key (starts with np_live_).
 *   NEXAPILOT_API_BASE  Optional. Defaults to https://hynulduftdkfukmviljj.supabase.co/functions/v1/api
 *
 * Docs: https://nexapilot.xyz/developers
 */

import readline from "node:readline";

const API_BASE = (
  process.env.NEXAPILOT_API_BASE ||
  "https://hynulduftdkfukmviljj.supabase.co/functions/v1/api"
).replace(/\/+$/, "");

const API_KEY = process.env.NEXAPILOT_API_KEY || "";
const SERVER_INFO = { name: "nexapilot-mcp", version: "1.0.0" };
const PROTOCOL_VERSION = "2024-11-05";

const CURRENCIES = [
  "USD", "EUR", "GBP", "TRY", "INR", "AUD", "CAD", "CHF",
  "AED", "SGD", "JPY", "SEK", "NOK", "DKK", "PLN", "BRL", "MXN",
];

const TOOLS = [
  {
    name: "get_overdue_summary",
    description:
      "Get a real-time executive summary of overdue invoices in NexaPilot: totals grouped by currency, overdue count, and the highest-priority overdue invoices ranked by balance and days overdue.",
    inputSchema: {
      type: "object",
      properties: {
        limit: {
          type: "integer",
          description: "Maximum number of top overdue invoices to return (default 10).",
          default: 10,
        },
      },
    },
  },
  {
    name: "list_invoices",
    description:
      "List invoices from NexaPilot with paid amount, remaining balance, days overdue, and computed status.",
    inputSchema: {
      type: "object",
      properties: {
        status: {
          type: "string",
          enum: ["open", "partial", "overdue", "paid", "cancelled"],
          description: "Optional filter by computed invoice status.",
        },
      },
    },
  },
  {
    name: "list_customers",
    description: "List all B2B customers in your NexaPilot workspace.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "create_customer",
    description: "Create a new B2B customer in NexaPilot.",
    inputSchema: {
      type: "object",
      required: ["name"],
      properties: {
        name: { type: "string", description: "Customer contact name." },
        company: { type: "string", description: "Company or organization name." },
        email: { type: "string", description: "Billing email address." },
        phone: { type: "string", description: "WhatsApp / SMS phone number (E.164 format recommended)." },
        notes: { type: "string", description: "Internal notes." },
      },
    },
  },
  {
    name: "create_invoice",
    description: "Create a new invoice in NexaPilot (supports 17 currencies).",
    inputSchema: {
      type: "object",
      required: ["customer_id", "number", "due_date", "amount"],
      properties: {
        customer_id: { type: "string", description: "UUID of the customer in NexaPilot." },
        number: { type: "string", description: "Invoice number (e.g. INV-2026-104)." },
        due_date: { type: "string", description: "Due date in YYYY-MM-DD format." },
        amount: { type: "number", description: "Invoice total amount (> 0)." },
        issue_date: { type: "string", description: "Optional issue date in YYYY-MM-DD format." },
        currency: { type: "string", enum: CURRENCIES, description: "3-letter ISO currency code (default USD)." },
        notes: { type: "string", description: "Optional invoice notes." },
        payment_link: { type: "string", description: "Optional https:// payment link URL." },
      },
    },
  },
  {
    name: "record_payment",
    description:
      "Record a full or partial payment against an invoice in NexaPilot. Automatically stops overdue follow-up reminders once the invoice is paid.",
    inputSchema: {
      type: "object",
      required: ["invoice_id", "amount"],
      properties: {
        invoice_id: { type: "string", description: "UUID of the invoice." },
        amount: { type: "number", description: "Amount received (> 0)." },
        paid_at: { type: "string", description: "Optional payment date (YYYY-MM-DD)." },
        method: { type: "string", description: "Optional payment method (e.g. bank_transfer, stripe, upi, ach)." },
        note: { type: "string", description: "Optional payment note or reference." },
      },
    },
  },
  {
    name: "list_payment_promises",
    description:
      "List customer payment promises (promised dates, amounts, and pending/fulfilled/broken status).",
    inputSchema: { type: "object", properties: {} },
  },
];

async function apiRequest(path, { method = "GET", body } = {}) {
  if (!API_KEY) {
    throw new Error(
      "Missing NEXAPILOT_API_KEY environment variable. Create an API key in NexaPilot Settings -> Developers (https://nexapilot.xyz/developers)."
    );
  }
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${API_KEY}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json;
  try {
    json = text ? JSON.parse(text) : {};
  } catch {
    json = { raw: text };
  }
  if (!res.ok) {
    throw new Error(`NexaPilot API HTTP ${res.status}: ${json.error || text}`);
  }
  return json;
}

async function runTool(name, args = {}) {
  switch (name) {
    case "get_overdue_summary": {
      const limit = Math.max(1, Math.min(50, Number(args.limit) || 10));
      const [invRes, custRes] = await Promise.all([
        apiRequest("/invoices?status=overdue"),
        apiRequest("/customers"),
      ]);
      const invoices = Array.isArray(invRes.data) ? invRes.data : [];
      const customersById = new Map(
        (Array.isArray(custRes.data) ? custRes.data : []).map((c) => [c.id, c])
      );
      const totalsByCurrency = {};
      for (const inv of invoices) {
        const cur = inv.currency || "USD";
        const bal = Number(inv.balance ?? inv.amount ?? 0);
        totalsByCurrency[cur] = Number(((totalsByCurrency[cur] || 0) + bal).toFixed(2));
      }
      const ranked = [...invoices]
        .sort((a, b) => Number(b.balance ?? 0) - Number(a.balance ?? 0) || Number(b.days_overdue ?? 0) - Number(a.days_overdue ?? 0))
        .slice(0, limit)
        .map((inv) => {
          const c = customersById.get(inv.customer_id);
          return {
            invoice_id: inv.id,
            number: inv.number,
            customer_name: c?.name || null,
            company: c?.company || null,
            email: c?.email || null,
            currency: inv.currency,
            balance: inv.balance,
            due_date: inv.due_date,
            days_overdue: inv.days_overdue,
          };
        });
      return {
        overdue_count: invoices.length,
        totals_by_currency: totalsByCurrency,
        top_priority_overdue: ranked,
      };
    }
    case "list_invoices": {
      const qs = args.status ? `?status=${encodeURIComponent(args.status)}` : "";
      return await apiRequest(`/invoices${qs}`);
    }
    case "list_customers":
      return await apiRequest("/customers");
    case "create_customer":
      return await apiRequest("/customers", { method: "POST", body: args });
    case "create_invoice":
      return await apiRequest("/invoices", { method: "POST", body: args });
    case "record_payment":
      return await apiRequest("/payments", { method: "POST", body: args });
    case "list_payment_promises":
      return await apiRequest("/promises");
    default:
      throw new Error(`Unknown tool: ${name}`);
  }
}

function send(msg) {
  process.stdout.write(`${JSON.stringify(msg)}\n`);
}

async function handleMessage(msg) {
  const { id, method, params } = msg;
  if (method === "notifications/initialized") return;

  if (method === "initialize") {
    send({
      jsonrpc: "2.0",
      id,
      result: {
        protocolVersion: PROTOCOL_VERSION,
        capabilities: { tools: {} },
        serverInfo: SERVER_INFO,
      },
    });
    return;
  }

  if (method === "ping") {
    send({ jsonrpc: "2.0", id, result: {} });
    return;
  }

  if (method === "tools/list") {
    send({ jsonrpc: "2.0", id, result: { tools: TOOLS } });
    return;
  }

  if (method === "tools/call") {
    try {
      const data = await runTool(params?.name, params?.arguments || {});
      send({
        jsonrpc: "2.0",
        id,
        result: {
          content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
        },
      });
    } catch (err) {
      send({
        jsonrpc: "2.0",
        id,
        result: {
          isError: true,
          content: [{ type: "text", text: err instanceof Error ? err.message : String(err) }],
        },
      });
    }
    return;
  }

  if (id !== undefined) {
    send({
      jsonrpc: "2.0",
      id,
      error: { code: -32601, message: `Method not found: ${method}` },
    });
  }
}

const rl = readline.createInterface({ input: process.stdin, terminal: false });
rl.on("line", (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  try {
    const parsed = JSON.parse(trimmed);
    Promise.resolve(handleMessage(parsed)).catch((err) => {
      if (parsed?.id !== undefined) {
        send({
          jsonrpc: "2.0",
          id: parsed.id,
          error: { code: -32603, message: err instanceof Error ? err.message : String(err) },
        });
      }
    });
  } catch {
    // Ignore malformed lines on stdio
  }
});
