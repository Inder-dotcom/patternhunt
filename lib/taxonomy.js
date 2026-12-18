// UI patterns, style modifiers and concept groups the ask is understood against.
// Each pattern: aliases (how people say it) and gh (how its implementations are named on GitHub).
// AI patterns also carry: desc (what exactly it is), find (how implementations title it),
// combos (word stems that together mean it, in any order: "suggestions in chat"), asks (words that
// mean it in an ask but are too loose to match results by) and design (how a designer titles the shot).
// shipped: the products known for the pattern, searched on their own pages ("site|Brand|feature";
// Brand "-" is a pattern library), best first.
export default {
 "templates": [
  "a screenshot of a {} user interface",
  "a UI design of a {}",
  "a {} in a modern app"
 ],
 "ui": [
  "a screenshot of a website",
  "a screenshot of a mobile app",
  "a user interface design",
  "a software dashboard",
  "an app screen mockup",
  "a screen recording of an app",
  "a chat interface with messages",
  "a landing page with a headline and buttons",
  "a mobile app screen with text and buttons",
  "a web app with a sidebar and content"
 ],
 "notUi": [
  "a photo of food",
  "a photo of a person",
  "a landscape photograph",
  "a painting",
  "a photo of furniture",
  "a book cover",
  "a logo",
  "a cartoon illustration",
  "a photo of a building",
  "a meme with text",
  "a chart in a printed report",
  "a screenshot of a video game",
  "pixel art",
  "a screenshot of source code",
  "a screenshot of a log file in a terminal",
  "a diagram of boxes and arrows",
  "a portrait photo of a person's face",
  "an AI-generated portrait",
  "a fashion photo of a model",
  "a group photo of people",
  "a close-up of a face",
  "an app icon",
  "a single icon on a plain background",
  "a grid of icons",
  "a 3D icon",
  "an abstract gradient",
  "a glowing orb",
  "an abstract 3D render",
  "an abstract colorful shape",
  "a character illustration",
  "a 3D cartoon character",
  "a typographic poster"
 ],
 "patterns": [
  {
   "id": "ai-chat",
   "name": "AI chat interface",
   "desc": "A conversation with an assistant: the message thread and its composer.",
   "aliases": [
    "ai chat",
    "chat with ai",
    "chatgpt interface",
    "chatgpt ui",
    "assistant chat",
    "llm chat",
    "conversational ai",
    "chatbot ui",
    "ai chatbot",
    "ai conversation",
    "chat assistant",
    "ai assistant app",
    "ai chat app",
    "chatbot app",
    "chatbot interface",
    "chatgpt app",
    "chatgpt mobile",
    "claude app",
    "gemini app",
    "perplexity app",
    "copilot chat"
   ],
   "find": [
    "ai chat",
    "chat ui",
    "assistant chat",
    "chatbot ui"
   ],
   "design": "ai chat interface",
   "shipped": ["claude.com|Claude|chat", "openai.com|ChatGPT|conversation", "raycast.com|Raycast|AI chat", "notion.com|Notion|AI chat", "perplexity.ai|Perplexity|answer thread", "diabrowser.com|Dia|chat with your tabs", "intercom.com|Fin|AI agent messenger"]
  },
  {
   "id": "ai-suggestions",
   "name": "suggested prompts and replies",
   "desc": "Tappable suggestions in an AI chat: starter prompts, follow-up questions, smart replies.",
   "aliases": [
    "suggested prompts",
    "suggested prompt",
    "prompt suggestions",
    "prompt suggestion",
    "suggested replies",
    "suggested reply",
    "smart replies",
    "smart reply",
    "quick replies",
    "quick reply",
    "follow up questions",
    "follow up question",
    "follow up suggestions",
    "followup questions",
    "followup suggestions",
    "suggested questions",
    "suggested follow ups",
    "starter prompts",
    "conversation starters",
    "suggestion chips",
    "prompt chips",
    "related questions",
    "chat suggestions",
    "suggested actions"
   ],
   "find": [
    "suggested prompts",
    "follow-up questions",
    "suggested questions",
    "prompt suggestions",
    "suggested replies",
    "starter prompts",
    "quick replies",
    "follow-up suggestions"
   ],
   "combos": [
    [
     "suggest",
     "chat"
    ],
    [
     "suggest",
     "prompt"
    ],
    [
     "suggest",
     "repl"
    ],
    [
     "suggest",
     "question"
    ],
    [
     "suggest",
     "message"
    ],
    [
     "suggest",
     "follow"
    ],
    [
     "follow",
     "up",
     "question"
    ],
    [
     "follow",
     "up",
     "suggest"
    ],
    [
     "quick",
     "repl"
    ],
    [
     "smart",
     "repl"
    ],
    [
     "starter",
     "prompt"
    ],
    [
     "suggest",
     "chip"
    ],
    [
     "prompt",
     "chip"
    ],
    [
     "convers",
     "starter"
    ]
   ],
   "design": "ai chat suggested prompts",
   "shipped": ["shapeof.ai|-|suggestions", "perplexity.ai|Perplexity|related follow-up questions", "shortwave.com|Shortwave|AI suggested replies", "superhuman.com|Superhuman|instant reply", "shapeof.ai|-|follow up", "notion.com|Notion|AI suggested prompts"]
  },
  {
   "id": "ai-loading",
   "name": "AI thinking and processing state",
   "desc": "What the UI shows while the model works: thinking indicator, reasoning trace, streaming output.",
   "aliases": [
    "thinking state",
    "thinking indicator",
    "thinking animation",
    "thinking block",
    "thinking ui",
    "ai thinking",
    "ai loading",
    "ai loader",
    "ai loading state",
    "ai working state",
    "reasoning trace",
    "reasoning steps",
    "reasoning ui",
    "show reasoning",
    "show thinking",
    "chain of thought",
    "thought process",
    "thinking process",
    "streaming response",
    "streaming text",
    "streaming output",
    "response streaming",
    "generating response"
   ],
   "asks": [
    "thinking",
    "reasoning",
    "ai processing",
    "ai processing state",
    "processing state",
    "ai is thinking",
    "ai working",
    "ai waiting"
   ],
   "find": [
    "thinking indicator",
    "thinking block",
    "show thinking",
    "reasoning steps",
    "thinking animation",
    "streaming response",
    "thinking process",
    "reasoning display"
   ],
   "combos": [
    [
     "ai",
     "process"
    ],
    [
     "ai",
     "think"
    ],
    [
     "ai",
     "load"
    ],
    [
     "ai",
     "wait"
    ],
    [
     "ai",
     "stream"
    ],
    [
     "ai",
     "reason"
    ],
    [
     "llm",
     "process"
    ],
    [
     "llm",
     "load"
    ],
    [
     "model",
     "think"
    ],
    [
     "think",
     "indicator"
    ],
    [
     "think",
     "state"
    ],
    [
     "think",
     "block"
    ],
    [
     "think",
     "animat"
    ],
    [
     "reason",
     "trace"
    ],
    [
     "reason",
     "step"
    ],
    [
     "reason",
     "display"
    ],
    [
     "stream",
     "respon"
    ],
    [
     "stream",
     "text"
    ],
    [
     "stream",
     "output"
    ],
    [
     "stream",
     "token"
    ],
    [
     "generat",
     "respon"
    ],
    [
     "process",
     "state"
    ],
    [
     "thought",
     "process"
    ]
   ],
   "design": "ai thinking loading animation",
   "shipped": ["shapeof.ai|-|stream of thought", "openai.com|ChatGPT|thinking", "claude.com|Claude|extended thinking", "perplexity.ai|Perplexity|research steps", "cursor.com|Cursor|agent thinking"]
  },
  {
   "id": "ai-inline",
   "name": "inline AI suggestions",
   "desc": "Suggestions inside the text being written: ghost text, tab to accept, inline rewrite.",
   "aliases": [
    "inline ai",
    "ghost text",
    "ai autocomplete",
    "ai completion",
    "ai completions",
    "inline suggestion",
    "inline suggestions",
    "inline completion",
    "inline completions",
    "code completion",
    "code suggestions",
    "next edit suggestion",
    "next edit suggestions",
    "tab to accept",
    "tab completion",
    "ai rewrite",
    "ai writing assistant",
    "writing suggestions"
   ],
   "find": [
    "inline completion",
    "ghost text",
    "inline suggestions",
    "next edit",
    "tab completion",
    "ai autocomplete",
    "inline suggestion"
   ],
   "combos": [
    [
     "inline",
     "suggest"
    ],
    [
     "inline",
     "complet"
    ],
    [
     "ghost",
     "text"
    ],
    [
     "tab",
     "accept"
    ],
    [
     "suggest",
     "editor"
    ],
    [
     "suggest",
     "code"
    ],
    [
     "suggest",
     "writ"
    ],
    [
     "complet",
     "editor"
    ],
    [
     "ai",
     "autocomplet"
    ],
    [
     "ai",
     "rewrit"
    ]
   ],
   "design": "ai inline suggestion ghost text",
   "shipped": ["cursor.com|Cursor|tab completion", "notion.com|Notion|AI writing inline", "zed.dev|Zed|edit prediction", "grammarly.com|Grammarly|inline suggestions", "github.com|GitHub Copilot|code suggestions", "superhuman.com|Superhuman|write with AI"]
  },
  {
   "id": "ai-agent",
   "name": "AI agent task run",
   "desc": "An agent working through a task: its plan, step list, live progress and status.",
   "aliases": [
    "ai agent",
    "ai agents",
    "agentic",
    "agent run",
    "agent progress",
    "agent steps",
    "agent plan",
    "agent status",
    "agent activity",
    "agent timeline",
    "agent panel",
    "agent mode",
    "autonomous agent",
    "background agent",
    "task plan",
    "plan mode",
    "agent ui",
    "agent interface",
    "agent activity log",
    "agent activity feed"
   ],
   "find": [
    "agent panel",
    "agent mode",
    "agent steps",
    "agent progress",
    "agent status",
    "task plan",
    "background agent",
    "agent timeline"
   ],
   "combos": [
    [
     "agent",
     "step"
    ],
    [
     "agent",
     "plan"
    ],
    [
     "agent",
     "progress"
    ],
    [
     "agent",
     "status"
    ],
    [
     "agent",
     "activity"
    ],
    [
     "agent",
     "run"
    ],
    [
     "agent",
     "task"
    ],
    [
     "agent",
     "timeline"
    ],
    [
     "agent",
     "log"
    ]
   ],
   "design": "ai agent task progress",
   "shipped": ["cursor.com|Cursor|agent", "openai.com|ChatGPT|agent", "notion.com|Notion|agents", "shapeof.ai|-|action plan", "replit.com|Replit|Agent", "lovable.dev|Lovable|agent mode", "manus.im|Manus|agent", "airtable.com|Airtable|field agents", "palantir.com|Palantir AIP|Agent Studio", "salesforce.com|Agentforce|agent", "microsoft.com|Copilot Studio|agents"]
  },
  {
   "id": "ai-copilot",
   "name": "AI copilot side panel",
   "desc": "An assistant docked beside the product: a side panel that knows what is on screen.",
   "aliases": [
    "copilot",
    "ai sidebar",
    "ai side panel",
    "ai assistant panel",
    "ai helper",
    "assistant panel",
    "assistant sidebar",
    "copilot panel",
    "copilot sidebar",
    "ai panel"
   ],
   "find": [
    "ai assistant",
    "assistant panel",
    "copilot panel",
    "ai sidebar",
    "ai panel"
   ],
   "combos": [
    [
     "assist",
     "panel"
    ],
    [
     "assist",
     "sidebar"
    ],
    [
     "copilot",
     "panel"
    ],
    [
     "ai",
     "sidebar"
    ],
    [
     "ai",
     "panel"
    ]
   ],
   "design": "ai copilot sidebar",
   "shipped": ["notion.com|Notion|AI sidebar", "microsoft.com|Microsoft 365 Copilot|Copilot pane", "intercom.com|Intercom|Copilot", "diabrowser.com|Dia|chat sidebar", "shortwave.com|Shortwave|AI assistant", "github.com|GitHub Copilot|Copilot Chat", "palantir.com|Palantir AIP|AIP Assist", "salesforce.com|Agentforce|Agentforce Assistant"]
  },
  {
   "id": "ai-prompt",
   "name": "AI prompt input",
   "desc": "The box you write to the model in: prompt input with attachments, modes and send.",
   "aliases": [
    "prompt box",
    "prompt input",
    "prompt field",
    "prompt bar",
    "prompt editor",
    "ai input",
    "ask ai",
    "composer",
    "chat input",
    "chat composer",
    "message composer",
    "chat box",
    "chatbox",
    "prompt library",
    "saved prompts",
    "prompt templates",
    "prompt gallery"
   ],
   "find": [
    "prompt input",
    "chat input",
    "composer",
    "prompt box",
    "message input",
    "chat box"
   ],
   "combos": [
    [
     "prompt",
     "input"
    ],
    [
     "prompt",
     "box"
    ],
    [
     "prompt",
     "field"
    ],
    [
     "chat",
     "input"
    ],
    [
     "chat",
     "composer"
    ],
    [
     "message",
     "input"
    ],
    [
     "ai",
     "input"
    ]
   ],
   "design": "ai prompt input",
   "shipped": ["shapeof.ai|-|open input", "perplexity.ai|Perplexity|ask anything", "v0.app|v0|prompt", "lovable.dev|Lovable|prompt", "krea.ai|Krea|prompt", "claude.com|Claude|chat input"]
  },
  {
   "id": "ai-citations",
   "name": "AI answer citations",
   "desc": "Answers that show their sources: inline citation markers, source cards, hover previews.",
   "aliases": [
    "citations",
    "citation",
    "inline citations",
    "source citations",
    "show sources",
    "source cards",
    "sources panel",
    "cited sources",
    "footnote citations"
   ],
   "find": [
    "citations",
    "inline citations",
    "show sources",
    "source citations",
    "citation"
   ],
   "combos": [
    [
     "ai",
     "source"
    ],
    [
     "ai",
     "cit"
    ],
    [
     "source",
     "answer"
    ],
    [
     "source",
     "card"
    ],
    [
     "show",
     "source"
    ]
   ],
   "design": "ai answer citations sources",
   "shipped": ["perplexity.ai|Perplexity|sources citations", "shapeof.ai|-|citations", "openai.com|ChatGPT|search citations", "notion.com|Notion|AI answers sources", "claude.com|Claude|web search citations", "blog.google|Google|AI Mode sources"]
  },
  {
   "id": "ai-search",
   "name": "AI search answer",
   "desc": "Search that answers: a synthesized answer above results, with sources.",
   "aliases": [
    "ai search",
    "answer engine",
    "perplexity",
    "ai answer",
    "ai answers",
    "ai overview",
    "search with ai",
    "ai search results"
   ],
   "find": [
    "ai search",
    "ai answer",
    "answer engine",
    "ai overview"
   ],
   "combos": [
    [
     "ai",
     "search"
    ]
   ],
   "design": "ai search answer",
   "shipped": ["perplexity.ai|Perplexity|answer engine", "blog.google|Google|AI Mode search", "openai.com|ChatGPT|search", "notion.com|Notion|AI enterprise search", "kagi.com|Kagi|quick answer", "arc.net|Arc Search|browse for me"]
  },
  {
   "id": "ai-tools",
   "name": "AI tool calls",
   "desc": "How the assistant shows the actions it takes: tool and function call cards with inputs and results.",
   "aliases": [
    "tool call",
    "tool calls",
    "tool calling",
    "tool use",
    "tool usage",
    "function call",
    "function calls",
    "function calling",
    "tool result",
    "tool results",
    "mcp tools",
    "mcp tool",
    "tool invocation",
    "mcp connectors",
    "mcp servers",
    "mcp server",
    "ai connectors",
    "ai integrations"
   ],
   "find": [
    "tool call",
    "tool calls",
    "function call",
    "tool use",
    "tool result",
    "mcp tool"
   ],
   "combos": [
    [
     "tool",
     "call"
    ],
    [
     "function",
     "call"
    ],
    [
     "tool",
     "usage"
    ],
    [
     "tool",
     "result"
    ],
    [
     "tool",
     "output"
    ],
    [
     "ai",
     "tool"
    ]
   ],
   "design": "ai tool call",
   "shipped": ["shapeof.ai|-|connectors", "cursor.com|Cursor|agent tools", "claude.com|Claude|connectors", "openai.com|ChatGPT|apps", "microsoft.com|Copilot Studio|actions"]
  },
  {
   "id": "ai-approval",
   "name": "AI action approval",
   "desc": "The agent pauses for permission: approve or deny a tool call or action before it runs, or set how much it may do alone.",
   "aliases": [
    "human in the loop",
    "approval prompt",
    "permission prompt",
    "tool approval",
    "tool approvals",
    "approve action",
    "agent approval",
    "permission request",
    "ask permission",
    "ask for permission",
    "action confirmation",
    "approve or deny",
    "allow or deny",
    "autonomy dial",
    "autonomy level",
    "autonomy levels",
    "autonomy slider",
    "autonomy settings",
    "agent autonomy",
    "auto approve",
    "auto run",
    "always allow"
   ],
   "find": [
    "tool approval",
    "approval",
    "permission prompt",
    "human in the loop",
    "permission request",
    "ask permission"
   ],
   "combos": [
    [
     "approv",
     "tool"
    ],
    [
     "approv",
     "agent"
    ],
    [
     "approv",
     "action"
    ],
    [
     "approv",
     "ai"
    ],
    [
     "permission",
     "tool"
    ],
    [
     "permission",
     "agent"
    ],
    [
     "permission",
     "ai"
    ],
    [
     "human",
     "loop"
    ],
    [
     "confirm",
     "tool"
    ],
    [
     "confirm",
     "agent"
    ],
    [
     "allow",
     "deny"
    ],
    [
     "approv",
     "deny"
    ],
    [
     "autonom",
     "dial|level|slider|setting"
    ]
   ],
   "design": "ai agent approval permission",
   "shipped": ["shapeof.ai|-|controls", "cursor.com|Cursor|agent approve command", "openai.com|ChatGPT|agent confirm action", "claude.com|Claude Code|permissions"],
   "covers": [
    "approval"
   ]
  },
  {
   "id": "ai-feedback",
   "name": "AI response feedback and actions",
   "desc": "Actions on an answer: thumbs up or down, copy, regenerate, retry, edit.",
   "aliases": [
    "ai feedback",
    "thumbs up down",
    "thumbs up",
    "thumbs down",
    "response feedback",
    "answer feedback",
    "message actions",
    "response actions",
    "regenerate response",
    "regenerate",
    "retry response",
    "rate response",
    "feedback buttons"
   ],
   "find": [
    "thumbs up",
    "regenerate",
    "message actions",
    "feedback buttons",
    "response feedback",
    "retry response"
   ],
   "combos": [
    [
     "thumb",
     "up"
    ],
    [
     "thumb",
     "down"
    ],
    [
     "regenerat",
     "respon"
    ],
    [
     "regenerat",
     "answer"
    ],
    [
     "message",
     "action"
    ],
    [
     "respon",
     "action"
    ],
    [
     "feedback",
     "respon"
    ],
    [
     "feedback",
     "answer"
    ],
    [
     "feedback",
     "message"
    ],
    [
     "rate",
     "respon"
    ],
    [
     "ai",
     "feedback"
    ]
   ],
   "design": "ai chat response feedback",
   "shipped": ["shapeof.ai|-|regenerate", "openai.com|ChatGPT|regenerate response", "shapeof.ai|-|variations"]
  },
  {
   "id": "ai-model-picker",
   "name": "AI model picker",
   "desc": "Choosing which model answers: model switcher or selector.",
   "aliases": [
    "model picker",
    "model selector",
    "model switcher",
    "model dropdown",
    "model selection",
    "model menu",
    "choose model",
    "select model",
    "switch model",
    "model chooser"
   ],
   "find": [
    "model selector",
    "model picker",
    "model switcher",
    "model dropdown",
    "model selection"
   ],
   "combos": [
    [
     "model",
     "pick"
    ],
    [
     "model",
     "select"
    ],
    [
     "model",
     "switch"
    ],
    [
     "model",
     "dropdown"
    ],
    [
     "model",
     "choos"
    ],
    [
     "model",
     "menu"
    ]
   ],
   "design": "ai model selector",
   "shipped": ["shapeof.ai|-|model management", "cursor.com|Cursor|models", "perplexity.ai|Perplexity|choose model", "raycast.com|Raycast|AI models", "openai.com|ChatGPT|model picker"]
  },
  {
   "id": "ai-context",
   "name": "AI context and attachments",
   "desc": "What the assistant can see: attached files, @-mentioned context, context window and token usage.",
   "aliases": [
    "context window",
    "context usage",
    "token usage",
    "token count",
    "token counter",
    "add context",
    "context picker",
    "context chips",
    "mention files",
    "context management"
   ],
   "find": [
    "context window",
    "token usage",
    "add context",
    "context picker",
    "context usage",
    "token count"
   ],
   "combos": [
    [
     "context",
     "window"
    ],
    [
     "context",
     "usage"
    ],
    [
     "context",
     "pick"
    ],
    [
     "context",
     "chip"
    ],
    [
     "add",
     "context"
    ],
    [
     "token",
     "usage"
    ],
    [
     "token",
     "count"
    ],
    [
     "attach",
     "chat"
    ],
    [
     "attach",
     "prompt"
    ],
    [
     "mention",
     "context"
    ],
    [
     "ai",
     "context"
    ],
    [
     "ai",
     "attach"
    ]
   ],
   "design": "ai chat attachments context",
   "shipped": ["shapeof.ai|-|attachments", "cursor.com|Cursor|context mentions", "claude.com|Claude|projects knowledge", "zed.dev|Zed|agent context", "notion.com|Notion|AI add context"]
  },
  {
   "id": "ai-edits",
   "name": "AI suggested edits review",
   "desc": "Reviewing what the AI proposes to change: accept or reject edits, inline diff of AI changes.",
   "aliases": [
    "suggested edits",
    "suggested edit",
    "suggested changes",
    "accept reject",
    "accept or reject",
    "accept reject changes",
    "ai edits",
    "ai diff",
    "ai changes",
    "review ai changes",
    "apply changes",
    "proposed changes",
    "apply edits",
    "edit suggestions"
   ],
   "find": [
    "accept reject",
    "suggested edits",
    "accept changes",
    "apply changes",
    "inline diff",
    "suggested changes"
   ],
   "combos": [
    [
     "accept",
     "reject"
    ],
    [
     "suggest",
     "edit"
    ],
    [
     "suggest",
     "chang"
    ],
    [
     "propos",
     "chang"
    ],
    [
     "propos",
     "edit"
    ],
    [
     "apply",
     "chang"
    ],
    [
     "apply",
     "edit"
    ],
    [
     "ai",
     "diff"
    ],
    [
     "ai",
     "edit"
    ]
   ],
   "design": "ai suggested edits accept reject",
   "shipped": ["cursor.com|Cursor|review changes", "openai.com|ChatGPT|canvas edits", "zed.dev|Zed|agent review changes", "notion.com|Notion|AI suggested edits", "grammarly.com|Grammarly|accept suggestions", "github.com|GitHub Copilot|suggested changes"]
  },
  {
   "id": "ai-table",
   "name": "AI in tables and spreadsheets",
   "desc": "AI working inside a table or spreadsheet: AI columns that fill every row, cells filled or rewritten by AI, data cleaned or changed by asking in plain words.",
   "aliases": [
    "ai table",
    "ai tables",
    "ai spreadsheet",
    "ai spreadsheets",
    "ai data table",
    "ai data grid",
    "ai grid",
    "ai column",
    "ai columns",
    "ai property",
    "ai properties",
    "ai cell",
    "ai cells",
    "ai formula",
    "ai formulas",
    "ai enrichment",
    "ai powered table",
    "ai powered spreadsheet",
    "ai powered data table",
    "spreadsheet ai",
    "table ai",
    "sheets ai",
    "magic column",
    "ai editing table",
    "ai table editing",
    "ai spreadsheet editing",
    "copilot in excel",
    "gemini in sheets",
    "ai attribute",
    "ai attributes",
    "ai agent column",
    "ai agent field"
   ],
   "combos": [
    [
     "ai",
     "table|spreadsheet|sheet|grid|column|cell|row|formula|database|propert|record|attribut"
    ],
    [
     "ai",
     "edit|fill|generat|chang|updat|clean|transform|enrich|writ|sort|filter|format|complet|analy|summar|classif|extract|categor",
     "table|spreadsheet|sheet|grid|column|cell|row|formula|database|propert|record|attribut"
    ],
    [
     "ai",
     "field",
     "table|row|column|record|base|database|grid|sheet|spreadsheet"
    ],
    [
     "copilot",
     "excel"
    ],
    [
     "gemini",
     "sheet"
    ],
    [
     "autofill",
     "column|field|cell|row|table|propert"
    ],
    [
     "spreadsheet|table|grid|sheet|database",
     "assistant|copilot|agent"
    ],
    [
     "fill|generat|enrich|summar|classif|extract|categor|transform",
     "column|field|cell|row|propert|table|spreadsheet|sheet|grid"
    ],
    [
     "edit|rewrit|modif",
     "cell|column"
    ]
   ],
   "find": [
    "ai column",
    "ai columns",
    "ai cell",
    "ai formula",
    "ai spreadsheet",
    "ai table",
    "ai enrichment",
    "ai property"
   ],
   "design": "ai table",
   "covers": [
    "data-table",
    "spreadsheet"
   ],
   "shipped": ["notion.com|Notion|AI autofill", "airtable.com|Airtable|AI field", "attio.com|Attio|AI attributes", "clay.com|Clay|AI column", "coda.io|Coda|AI column", "shapeof.ai|-|auto fill", "microsoft.com|Copilot|in Excel", "workspace.google.com|Gemini|in Google Sheets", "clickup.com|ClickUp|AI fields", "miro.com|Miro|AI tables", "rows.com|Rows|AI analyst", "quadratic.ai|Quadratic|AI spreadsheet"]
  },
  {
   "id": "ai-error",
   "name": "AI error and fallback states",
   "desc": "When the model fails: rate limits, failed responses, retry and fallback messaging.",
   "aliases": [
    "ai error",
    "ai error state",
    "rate limit error",
    "rate limited",
    "failed response",
    "response failed",
    "model error",
    "ai failure",
    "ai fallback"
   ],
   "find": [
    "rate limit",
    "error message",
    "failed response",
    "retry",
    "model error"
   ],
   "combos": [
    [
     "ai",
     "error"
    ],
    [
     "ai",
     "fail"
    ],
    [
     "llm",
     "error"
    ],
    [
     "model",
     "error"
    ],
    [
     "rate",
     "limit"
    ],
    [
     "respon",
     "fail"
    ],
    [
     "ai",
     "fallback"
    ]
   ],
   "design": "ai chat error state"
  },
  {
   "id": "ai-history",
   "name": "AI chat history",
   "desc": "Past conversations: history sidebar, search, rename, pin and folders of chats.",
   "aliases": [
    "chat history",
    "conversation history",
    "conversation list",
    "chat list",
    "past chats",
    "recent chats",
    "history sidebar",
    "conversations sidebar",
    "chat sidebar",
    "thread list"
   ],
   "find": [
    "chat history",
    "conversation history",
    "conversation list",
    "chat list",
    "history sidebar",
    "recent chats"
   ],
   "combos": [
    [
     "chat",
     "history"
    ],
    [
     "convers",
     "history"
    ],
    [
     "convers",
     "list"
    ],
    [
     "chat",
     "list"
    ],
    [
     "ai",
     "history"
    ],
    [
     "history",
     "sidebar"
    ]
   ],
   "design": "ai chat history sidebar",
   "shipped": ["openai.com|ChatGPT|chat history", "perplexity.ai|Perplexity|library threads", "raycast.com|Raycast|AI chat history"]
  },
  {
   "id": "ai-memory",
   "name": "AI memory and personalization",
   "desc": "What the assistant remembers about you: memory panel, saved facts, custom instructions.",
   "aliases": [
    "ai memory",
    "memory panel",
    "saved memories",
    "memories",
    "custom instructions",
    "assistant memory",
    "memory settings"
   ],
   "find": [
    "memories",
    "memory panel",
    "custom instructions",
    "memory settings"
   ],
   "combos": [
    [
     "ai",
     "memor"
    ],
    [
     "memor",
     "panel"
    ],
    [
     "memor",
     "setting"
    ],
    [
     "custom",
     "instruct"
    ],
    [
     "ai",
     "personaliz"
    ]
   ],
   "design": "ai memory settings",
   "shipped": ["shapeof.ai|-|memory", "openai.com|ChatGPT|memory", "claude.com|Claude|memory", "perplexity.ai|Perplexity|memory"]
  },
  {
   "id": "ai-image-gen",
   "name": "AI image generation interface",
   "desc": "Making images from a prompt: generation grid, variations, upscale and edit.",
   "aliases": [
    "image generation",
    "text to image",
    "midjourney",
    "generative art ui",
    "ai image",
    "ai images",
    "image generator",
    "ai image generator",
    "ai image editing",
    "ai photo editing",
    "generative fill",
    "inpainting",
    "ai image editor"
   ],
   "find": [
    "image generation",
    "text to image",
    "generate image",
    "image generator"
   ],
   "combos": [
    [
     "image",
     "generat"
    ],
    [
     "ai",
     "image"
    ],
    [
     "ai",
     "edit|fill|generat|chang|remov|expand|retouch|enhanc",
     "image|photo|picture"
    ],
    [
     "generat",
     "fill"
    ]
   ],
   "design": "ai image generator",
   "shipped": ["krea.ai|Krea|image generation", "docs.midjourney.com|Midjourney|editor", "adobe.com|Firefly|generate image", "ideogram.ai|Ideogram|canvas", "shapeof.ai|-|inpainting", "openai.com|ChatGPT|images", "runwayml.com|Runway|image"]
  },
  {
   "id": "ai-voice",
   "name": "voice assistant interface",
   "desc": "Talking to the assistant: voice mode, live waveform, transcription.",
   "aliases": [
    "voice ai",
    "voice assistant",
    "voice mode",
    "voice chat",
    "voice input",
    "realtime voice",
    "talk to ai",
    "speech",
    "dictation",
    "waveform",
    "voice agent",
    "voice agents",
    "voice ai agent",
    "ai voice agent",
    "ai phone call",
    "ai phone calls",
    "phone agent",
    "ai receptionist",
    "ai calling"
   ],
   "find": [
    "voice mode",
    "voice assistant",
    "voice chat",
    "voice input"
   ],
   "combos": [
    [
     "voice",
     "ai"
    ],
    [
     "voice",
     "mode"
    ],
    [
     "voice",
     "assist"
    ],
    [
     "ai",
     "speech"
    ],
    [
     "ai",
     "talk"
    ]
   ],
   "design": "ai voice assistant",
   "shipped": ["openai.com|ChatGPT|voice mode", "claude.com|Claude|voice mode", "perplexity.ai|Perplexity|voice assistant", "wisprflow.ai|Wispr Flow|dictation", "elevenlabs.io|ElevenLabs|voice agent"]
  },
  {
   "id": "gen-ui",
   "name": "generative UI",
   "desc": "Interface the model renders on the fly: cards, widgets and artifacts inside the answer.",
   "aliases": [
    "generative ui",
    "gen ui",
    "ai generated interface",
    "dynamic ui",
    "artifact preview",
    "artifact panel"
   ],
   "asks": [
    "artifacts"
   ],
   "find": [
    "generative ui",
    "gen ui",
    "artifact preview",
    "dynamic ui"
   ],
   "design": "generative ui",
   "shipped": ["claude.com|Claude|artifacts", "openai.com|ChatGPT|apps cards", "vercel.com|AI SDK|generative UI", "v0.app|v0|generated UI", "claude.com|Claude Design|prototype"]
  },
  {
   "id": "ai-builder",
   "name": "AI agent builder",
   "desc": "Where people make an agent: its instructions, tools and knowledge, and the flow between agents.",
   "aliases": [
    "agent builder",
    "ai agent builder",
    "agent builders",
    "agent studio",
    "agent designer",
    "agent editor",
    "agent workflow",
    "agent workflows",
    "agentic workflow",
    "agentic workflows",
    "multi agent",
    "multi agent system",
    "multi agent orchestration",
    "agent orchestration",
    "orchestration canvas",
    "gpt builder",
    "custom gpt",
    "custom gpts",
    "assistant builder",
    "bot builder",
    "chatbot builder",
    "copilot builder",
    "copilot studio",
    "agent configuration",
    "agent setup",
    "build an agent",
    "create an agent"
   ],
   "find": [
    "agent builder",
    "agent studio",
    "agent workflow",
    "multi-agent",
    "build agents"
   ],
   "combos": [
    [
     "agent",
     "build"
    ],
    [
     "agent",
     "studio"
    ],
    [
     "agent",
     "orchestrat"
    ],
    [
     "multi",
     "agent"
    ],
    [
     "agent",
     "workflow"
    ],
    [
     "agent",
     "canvas"
    ],
    [
     "agent",
     "config"
    ],
    [
     "build",
     "agent"
    ],
    [
     "creat",
     "agent"
    ],
    [
     "gpt",
     "build"
    ]
   ],
   "covers": [
    "canvas",
    "node-editor",
    "ai-agent",
    "ai-tools"
   ],
   "design": "ai agent builder",
   "shipped": ["openai.com|OpenAI|Agent Builder", "palantir.com|Palantir AIP|Agent Studio", "salesforce.com|Agentforce|Agentforce Builder", "microsoft.com|Copilot Studio|agent", "n8n.io|n8n|AI Agent", "zapier.com|Zapier|Agents", "glean.com|Glean|Agent Builder", "dust.tt|Dust|agent builder"]
  },
  {
   "id": "ai-trace",
   "name": "agent trace and run inspector",
   "desc": "What an agent or model did, step by step: a trace of each call and tool use, its input and output, timing and cost.",
   "aliases": [
    "agent trace",
    "agent traces",
    "agent tracing",
    "agent run trace",
    "llm trace",
    "llm traces",
    "llm tracing",
    "llm observability",
    "ai observability",
    "agent observability",
    "trace view",
    "trace viewer",
    "trace timeline",
    "trace waterfall",
    "run trace",
    "run inspector",
    "tool call trace",
    "tool call timeline",
    "tool calls timeline",
    "span tree",
    "trace tree",
    "agent debugger",
    "llm logs",
    "agent log",
    "agent logs",
    "prompt logs"
   ],
   "find": [
    "trace view",
    "agent trace",
    "llm tracing",
    "trace timeline",
    "run trace"
   ],
   "combos": [
    [
     "agent",
     "trace|tracing"
    ],
    [
     "llm",
     "trace|tracing"
    ],
    [
     "trace|tracing",
     "view"
    ],
    [
     "trace|tracing",
     "timeline"
    ],
    [
     "tool",
     "call",
     "trace|timeline"
    ],
    [
     "run",
     "trace|inspector"
    ],
    [
     "span",
     "tree|timeline|waterfall"
    ],
    [
     "trace",
     "waterfall"
    ],
    [
     "llm",
     "observab"
    ],
    [
     "agent",
     "observab"
    ],
    [
     "agent",
     "debug"
    ]
   ],
   "covers": [
    "timeline",
    "log-explorer",
    "ai-tools",
    "data-table"
   ],
   "design": "ai agent trace",
   "shipped": ["langchain.com|LangSmith|tracing", "langfuse.com|Langfuse|tracing", "braintrust.dev|Braintrust|logs", "openai.com|OpenAI|traces", "arize.com|Arize Phoenix|tracing", "datadoghq.com|Datadog|LLM Observability"]
  },
  {
   "id": "ai-explain",
   "name": "AI explainability and disclosure",
   "desc": "Why the AI said it and how sure it is: confidence, the reasons behind an answer, and labels that disclose AI.",
   "aliases": [
    "ai explainability",
    "explainability",
    "explainable ai",
    "ai transparency",
    "ai disclosure",
    "ai disclosures",
    "ai label",
    "ai labels",
    "ai badge",
    "ai generated label",
    "ai generated badge",
    "confidence score",
    "confidence scores",
    "confidence indicator",
    "confidence level",
    "ai confidence",
    "model confidence",
    "uncertainty indicator",
    "why this recommendation",
    "why am i seeing this",
    "ai attribution",
    "ai provenance",
    "content credentials",
    "responsible ai"
   ],
   "find": [
    "ai label",
    "confidence score",
    "explainability",
    "ai disclosure"
   ],
   "combos": [
    [
     "ai",
     "label"
    ],
    [
     "ai",
     "disclos"
    ],
    [
     "ai",
     "transparen"
    ],
    [
     "ai",
     "explain"
    ],
    [
     "confiden",
     "score|indicator|level|meter|badge|interval"
    ],
    [
     "uncertain",
     "indicator|state"
    ],
    [
     "ai",
     "badge"
    ],
    [
     "ai",
     "provenan"
    ],
    [
     "why",
     "recommend"
    ]
   ],
   "design": "ai explainability confidence",
   "shipped": ["carbondesignsystem.com|IBM Carbon|AI label", "shapeof.ai|-|disclosure", "pair.withgoogle.com|Google PAIR|explainability", "microsoft.com|Microsoft HAX Toolkit|guidelines", "adobe.com|Adobe|Content Credentials"]
  },
  {
   "id": "ai-research",
   "name": "AI deep research report",
   "desc": "An AI researching for minutes: its plan, the sources it reads as it goes, and the long cited report it writes.",
   "aliases": [
    "deep research",
    "deep research report",
    "ai research",
    "ai research report",
    "research agent",
    "ai research agent",
    "research mode",
    "ai research assistant",
    "research assistant"
   ],
   "find": [
    "deep research",
    "research report",
    "research agent",
    "research mode"
   ],
   "combos": [
    [
     "deep",
     "research"
    ],
    [
     "research",
     "agent"
    ],
    [
     "ai",
     "research"
    ]
   ],
   "covers": [
    "ai-search",
    "ai-agent"
   ],
   "design": "ai deep research",
   "shipped": ["openai.com|ChatGPT|deep research", "perplexity.ai|Perplexity|Research", "claude.com|Claude|Research", "gemini.google.com|Gemini|Deep Research", "elicit.com|Elicit|research reports"]
  },
  {
   "id": "ai-video-gen",
   "name": "AI video generation",
   "desc": "Making video with AI: the prompt, settings and references, generations as they render, and the editor that refines them.",
   "aliases": [
    "ai video generation",
    "ai video generator",
    "ai video",
    "ai videos",
    "text to video",
    "image to video",
    "video generation",
    "video generator",
    "generative video",
    "ai video tool",
    "ai film",
    "ai avatar video"
   ],
   "find": [
    "ai video",
    "text to video",
    "video generation",
    "video generator"
   ],
   "combos": [
    [
     "ai",
     "video"
    ],
    [
     "video",
     "generat"
    ],
    [
     "generat",
     "video"
    ],
    [
     "ai",
     "film"
    ],
    [
     "ai",
     "avatar",
     "video"
    ]
   ],
   "covers": [
    "code-editor",
    "video-editor",
    "media-player"
   ],
   "design": "ai video generation",
   "shipped": ["runwayml.com|Runway|video generation", "openai.com|Sora|video", "lumalabs.ai|Luma Dream Machine|video", "krea.ai|Krea|video", "pika.art|Pika|video", "synthesia.io|Synthesia|AI video editor"]
  },
  {
   "id": "ai-evals",
   "name": "AI evals and prompt playground",
   "desc": "Testing models and prompts: a playground that compares outputs side by side, and eval runs scored against datasets.",
   "aliases": [
    "ai evals",
    "llm evals",
    "evals",
    "eval",
    "eval dashboard",
    "evals dashboard",
    "model evaluation",
    "ai model evaluation",
    "llm evaluation",
    "ai evaluation",
    "prompt playground",
    "model playground",
    "ai playground",
    "llm playground",
    "prompt testing",
    "prompt comparison",
    "model comparison",
    "compare models",
    "prompt management",
    "experiment tracking"
   ],
   "find": [
    "evals",
    "prompt playground",
    "model evaluation",
    "eval results"
   ],
   "combos": [
    [
     "eval",
     "dashboard|run|result|score|report"
    ],
    [
     "model",
     "evaluat|comparison|compar"
    ],
    [
     "llm",
     "eval|judge"
    ],
    [
     "ai",
     "eval"
    ],
    [
     "prompt",
     "playground|test|compar|experiment"
    ]
   ],
   "covers": [
    "dashboard",
    "chart",
    "data-table"
   ],
   "design": "ai evals dashboard",
   "shipped": ["braintrust.dev|Braintrust|playground", "langchain.com|LangSmith|evaluation", "openai.com|OpenAI|evals", "lmarena.ai|LMArena|side by side", "vellum.ai|Vellum|evaluations", "promptfoo.dev|promptfoo|eval viewer"]
  },
  {
   "id": "command-palette",
   "name": "command palette",
   "aliases": [
    "command palette",
    "command menu",
    "command bar",
    "cmd k",
    "cmdk",
    "⌘k",
    "spotlight search",
    "quick switcher",
    "launcher",
    "cmd k menu",
    "cmd+k menu",
    "command k menu",
    "cmdk menu"
   ],
   "gh": "cmdk command palette",
   "shipped": ["linear.app|Linear|command menu", "raycast.com|Raycast|launcher", "superhuman.com|Superhuman|command", "vercel.com|Vercel|command menu", "arc.net|Arc|command bar", "github.com|GitHub|command palette"]
  },
  {
   "id": "search",
   "name": "search bar with autocomplete",
   "aliases": [
    "search",
    "autocomplete",
    "typeahead",
    "search suggestions",
    "search bar",
    "search results"
   ],
   "gh": "autocomplete search react",
   "shipped": ["algolia.com|Algolia|autocomplete", "linear.app|Linear|search", "notion.com|Notion|search", "github.com|GitHub|search"]
  },
  {
   "id": "filters",
   "name": "filter and sort controls",
   "aliases": [
    "filters",
    "filtering",
    "faceted search",
    "sort",
    "filter panel",
    "filter chips",
    "filter builder",
    "advanced filters",
    "condition builder",
    "filter conditions",
    "nested filters",
    "filter groups"
   ],
   "shipped": ["linear.app|Linear|filters", "airtable.com|Airtable|filter records", "notion.com|Notion|database filters", "attio.com|Attio|filters"]
  },
  {
   "id": "data-table",
   "name": "data table",
   "aliases": [
    "data table",
    "data grid",
    "datagrid",
    "table view",
    "spreadsheet",
    "table ui",
    "table",
    "tables"
   ],
   "gh": "data grid table react",
   "shipped": ["airtable.com|Airtable|grid view", "attio.com|Attio|table view", "notion.com|Notion|table view", "retool.com|Retool|table", "linear.app|Linear|list view", "blueprintjs.com|Palantir Blueprint|table", "palantir.com|Palantir Foundry|object table"]
  },
  {
   "id": "bulk-actions",
   "name": "bulk actions",
   "aliases": [
    "bulk edit",
    "bulk editing",
    "bulk actions",
    "bulk action",
    "bulk action bar",
    "batch actions",
    "batch edit",
    "mass edit",
    "multi select actions",
    "multi-select actions",
    "selection toolbar"
   ],
   "gh": [
    "bulk actions",
    "bulk edit",
    "batch actions"
   ],
   "shipped": ["linear.app|Linear|bulk edit issues", "attio.com|Attio|bulk actions", "notion.com|Notion|select multiple rows", "github.com|GitHub|bulk edit issues"]
  },
  {
   "id": "kanban",
   "name": "kanban board",
   "aliases": [
    "kanban",
    "board view",
    "trello",
    "task board",
    "drag cards"
   ],
   "gh": "kanban board",
   "shipped": ["linear.app|Linear|board view", "trello.com|Trello|board", "notion.com|Notion|board view", "asana.com|Asana|board view", "github.com|GitHub|project board"]
  },
  {
   "id": "dashboard",
   "name": "analytics dashboard",
   "aliases": [
    "dashboard",
    "analytics",
    "metrics",
    "kpi",
    "admin dashboard",
    "saas dashboard",
    "reporting"
   ],
   "gh": "admin dashboard template",
   "shipped": ["stripe.com|Stripe|dashboard", "vercel.com|Vercel|observability", "mercury.com|Mercury|dashboard", "posthog.com|PostHog|dashboards", "linear.app|Linear|insights", "ramp.com|Ramp|dashboard", "palantir.com|Palantir Foundry|Workshop", "nasa.github.io|NASA Open MCT|display layout"]
  },
  {
   "id": "chart",
   "name": "interactive chart",
   "aliases": [
    "chart",
    "charts",
    "data visualization",
    "dataviz",
    "line chart",
    "bar chart"
   ],
   "gh": "charting library",
   "shipped": ["mercury.com|Mercury|cash flow chart", "posthog.com|PostHog|trends", "robinhood.com|Robinhood|chart", "amplitude.com|Amplitude|charts", "stripe.com|Stripe|revenue chart", "nasa.github.io|NASA Open MCT|plot"],
   "asks": [
    "graph"
   ]
  },
  {
   "id": "calendar",
   "name": "calendar scheduling view",
   "aliases": [
    "calendar",
    "scheduling",
    "schedule",
    "booking calendar",
    "week view"
   ],
   "gh": "calendar scheduler",
   "shipped": ["notion.com|Notion Calendar|calendar", "cal.com|Cal.com|calendar", "amie.so|Amie|calendar", "flexibits.com|Fantastical|calendar", "vimcal.com|Vimcal|calendar"]
  },
  {
   "id": "date-picker",
   "name": "date picker",
   "aliases": [
    "date picker",
    "datepicker",
    "date range picker",
    "calendar picker",
    "time picker",
    "datetime picker",
    "date time picker",
    "date and time picker"
   ],
   "gh": "date picker",
   "shipped": ["developer.apple.com|Apple HIG|pickers", "m3.material.io|Material 3|date pickers", "atlassian.design|Atlassian|date picker", "cal.com|Cal.com|date picker"]
  },
  {
   "id": "form",
   "name": "form with validation",
   "aliases": [
    "form",
    "forms",
    "input fields",
    "validation",
    "form design",
    "multi step form"
   ],
   "gh": "form validation library",
   "shipped": ["typeform.com|Typeform|form", "tally.so|Tally|form", "atlassian.design|Atlassian|forms", "m3.material.io|Material 3|text fields"]
  },
  {
   "id": "stepper",
   "name": "multi-step wizard",
   "aliases": [
    "stepper",
    "wizard",
    "multi step",
    "progress steps",
    "checkout steps"
   ],
   "shipped": ["atlassian.design|Atlassian|progress tracker", "stripe.com|Stripe|onboarding steps"]
  },
  {
   "id": "onboarding",
   "name": "app onboarding flow",
   "aliases": [
    "onboarding",
    "first run",
    "welcome screens",
    "walkthrough",
    "product tour",
    "getting started"
   ],
   "gh": "product tour onboarding"
  },
  {
   "id": "signup",
   "name": "sign up screen",
   "aliases": [
    "sign up",
    "signup",
    "registration",
    "create account"
   ]
  },
  {
   "id": "login",
   "name": "login screen",
   "aliases": [
    "login",
    "log in",
    "sign in",
    "auth screen",
    "passkey",
    "2fa",
    "otp"
   ]
  },
  {
   "id": "settings",
   "name": "settings page",
   "aliases": [
    "settings",
    "preferences",
    "account settings",
    "configuration"
   ]
  },
  {
   "id": "profile",
   "name": "user profile page",
   "aliases": [
    "profile",
    "user profile",
    "account page",
    "profile card"
   ]
  },
  {
   "id": "navigation",
   "name": "sidebar navigation",
   "aliases": [
    "sidebar",
    "side nav",
    "navigation",
    "nav menu",
    "left navigation",
    "app shell"
   ],
   "shipped": ["linear.app|Linear|sidebar", "notion.com|Notion|sidebar", "arc.net|Arc|sidebar", "slack.com|Slack|sidebar", "developer.apple.com|Apple HIG|sidebars"]
  },
  {
   "id": "navbar",
   "name": "top navigation bar",
   "aliases": [
    "navbar",
    "header",
    "top bar",
    "mega menu",
    "nav bar"
   ]
  },
  {
   "id": "tab-bar",
   "name": "mobile tab bar",
   "aliases": [
    "tab bar",
    "bottom navigation",
    "bottom nav",
    "tabbar"
   ],
   "shipped": ["developer.apple.com|Apple HIG|tab bars", "m3.material.io|Material 3|navigation bar"]
  },
  {
   "id": "tabs",
   "name": "tabs component",
   "aliases": [
    "tabs",
    "segmented control",
    "tab switcher"
   ],
   "shipped": ["m3.material.io|Material 3|tabs", "developer.apple.com|Apple HIG|segmented controls", "atlassian.design|Atlassian|tabs"]
  },
  {
   "id": "breadcrumbs",
   "name": "breadcrumbs",
   "aliases": [
    "breadcrumb",
    "breadcrumbs"
   ],
   "shipped": ["atlassian.design|Atlassian|breadcrumbs", "primer.style|Primer|breadcrumbs"]
  },
  {
   "id": "modal",
   "name": "modal dialog",
   "aliases": [
    "modal",
    "dialog",
    "popup",
    "confirmation dialog",
    "lightbox"
   ],
   "gh": "modal dialog",
   "shipped": ["m3.material.io|Material 3|dialogs", "developer.apple.com|Apple HIG|alerts", "atlassian.design|Atlassian|modal dialog"]
  },
  {
   "id": "bottom-sheet",
   "name": "bottom sheet",
   "aliases": [
    "bottom sheet",
    "action sheet",
    "drawer",
    "sheet"
   ],
   "gh": "bottom sheet",
   "shipped": ["developer.apple.com|Apple HIG|sheets", "m3.material.io|Material 3|bottom sheets"]
  },
  {
   "id": "popover",
   "name": "popover and dropdown menu",
   "aliases": [
    "popover",
    "dropdown",
    "dropdown menu",
    "menu",
    "select menu"
   ],
   "gh": "dropdown menu",
   "shipped": ["developer.apple.com|Apple HIG|popovers", "m3.material.io|Material 3|menus", "developer.apple.com|Apple HIG|menus"]
  },
  {
   "id": "tooltip",
   "name": "tooltip",
   "aliases": [
    "tooltip",
    "tooltips",
    "hint"
   ],
   "gh": "tooltip",
   "shipped": ["m3.material.io|Material 3|tooltips", "atlassian.design|Atlassian|tooltip"]
  },
  {
   "id": "toast",
   "name": "toast notification",
   "aliases": [
    "toast",
    "toasts",
    "snackbar",
    "notification toast",
    "alert banner"
   ],
   "gh": "toast notification",
   "shipped": ["m3.material.io|Material 3|snackbar", "sonner.emilkowal.ski|Sonner|toast", "atlassian.design|Atlassian|flag"]
  },
  {
   "id": "notifications",
   "name": "notification center",
   "aliases": [
    "notifications",
    "notification center",
    "inbox notifications",
    "activity feed",
    "alerts"
   ],
   "shipped": ["linear.app|Linear|inbox", "github.com|GitHub|notifications inbox", "developer.apple.com|Apple HIG|notifications"]
  },
  {
   "id": "empty-state",
   "name": "empty state",
   "aliases": [
    "empty state",
    "zero state",
    "blank slate",
    "no results"
   ],
   "shipped": ["atlassian.design|Atlassian|empty state", "primer.style|Primer|blankslate"]
  },
  {
   "id": "error-page",
   "name": "error page",
   "aliases": [
    "error page",
    "error state",
    "404",
    "not found page",
    "error states",
    "error message"
   ],
   "asks": [
    "error",
    "errors"
   ]
  },
  {
   "id": "skeleton",
   "name": "skeleton loading",
   "aliases": [
    "skeleton",
    "skeleton loader",
    "shimmer",
    "loading placeholder"
   ],
   "gh": "skeleton loader"
  },
  {
   "id": "loader",
   "name": "loading animation",
   "aliases": [
    "loader",
    "spinner",
    "loading animation",
    "progress bar",
    "progress indicator"
   ],
   "gh": "loading spinner"
  },
  {
   "id": "upload",
   "name": "file upload dropzone",
   "aliases": [
    "file upload",
    "upload",
    "dropzone",
    "drag and drop upload",
    "uploader"
   ],
   "gh": "file upload dropzone",
   "shipped": ["uppy.io|Uppy|file uploader", "dropbox.com|Dropbox|upload files"]
  },
  {
   "id": "drag-drop",
   "name": "drag and drop reorder",
   "aliases": [
    "drag and drop",
    "drag & drop",
    "reorder",
    "sortable list",
    "dnd"
   ],
   "gh": "drag and drop sortable",
   "shipped": ["atlassian.design|Pragmatic drag and drop|", "notion.com|Notion|drag and drop blocks"]
  },
  {
   "id": "carousel",
   "name": "carousel slider",
   "aliases": [
    "carousel",
    "slider",
    "swiper",
    "image slider"
   ],
   "gh": "carousel slider",
   "shipped": ["m3.material.io|Material 3|carousel"]
  },
  {
   "id": "gallery",
   "name": "image gallery grid",
   "aliases": [
    "gallery",
    "image grid",
    "masonry",
    "photo gallery"
   ]
  },
  {
   "id": "accordion",
   "name": "accordion",
   "aliases": [
    "accordion",
    "collapsible",
    "faq"
   ]
  },
  {
   "id": "toggle",
   "name": "toggle switch",
   "aliases": [
    "toggle",
    "switch",
    "toggle switch"
   ],
   "shipped": ["developer.apple.com|Apple HIG|toggles", "m3.material.io|Material 3|switch"]
  },
  {
   "id": "slider",
   "name": "range slider",
   "aliases": [
    "range slider",
    "slider input",
    "volume slider"
   ],
   "shipped": ["developer.apple.com|Apple HIG|sliders", "m3.material.io|Material 3|sliders"]
  },
  {
   "id": "color-picker",
   "name": "color picker",
   "aliases": [
    "color picker",
    "colour picker",
    "palette picker"
   ],
   "gh": "color picker",
   "shipped": ["figma.com|Figma|color picker", "developer.apple.com|Apple HIG|color wells", "framer.com|Framer|color picker"]
  },
  {
   "id": "rich-text",
   "name": "rich text editor",
   "aliases": [
    "rich text editor",
    "text editor",
    "wysiwyg",
    "block editor",
    "document editor",
    "notion editor"
   ],
   "gh": "rich text editor",
   "shipped": ["notion.com|Notion|editor blocks", "craft.do|Craft|editor", "tiptap.dev|Tiptap|editor", "linear.app|Linear|editor"]
  },
  {
   "id": "code-editor",
   "name": "code editor IDE",
   "aliases": [
    "code editor",
    "ide",
    "editor",
    "syntax highlighting",
    "vs code"
   ],
   "gh": "code editor",
   "shipped": ["cursor.com|Cursor|editor", "zed.dev|Zed|editor", "code.visualstudio.com|VS Code|editor", "replit.com|Replit|workspace"]
  },
  {
   "id": "terminal",
   "name": "terminal interface",
   "aliases": [
    "terminal",
    "cli",
    "command line"
   ],
   "gh": "terminal ui",
   "shipped": ["warp.dev|Warp|terminal blocks", "ghostty.org|Ghostty|terminal"],
   "asks": [
    "console"
   ]
  },
  {
   "id": "diff",
   "name": "code diff review",
   "aliases": [
    "diff",
    "code review",
    "pull request",
    "review changes",
    "accept reject changes"
   ],
   "gh": "diff viewer",
   "shipped": ["github.com|GitHub|pull request files changed", "graphite.dev|Graphite|code review", "cursor.com|Cursor|review diff", "zed.dev|Zed|diff"]
  },
  {
   "id": "canvas",
   "name": "infinite canvas whiteboard",
   "aliases": [
    "infinite canvas",
    "whiteboard",
    "canvas",
    "figjam",
    "miro",
    "spatial canvas"
   ],
   "gh": "infinite canvas whiteboard",
   "shipped": ["figma.com|FigJam|whiteboard", "tldraw.com|tldraw|canvas", "miro.com|Miro|canvas", "excalidraw.com|Excalidraw|whiteboard"]
  },
  {
   "id": "node-editor",
   "name": "node-based editor",
   "aliases": [
    "node editor",
    "node based",
    "flow builder",
    "workflow builder",
    "node graph",
    "workflow automation",
    "workflow automations",
    "automation builder",
    "workflow automation builder",
    "automation workflow",
    "workflow editor",
    "automation editor",
    "visual workflow"
   ],
   "gh": "node editor flow",
   "shipped": ["n8n.io|n8n|workflow editor", "zapier.com|Zapier|Canvas", "rive.app|Rive|state machine", "krea.ai|Krea|nodes", "comfy.org|ComfyUI|nodes", "retool.com|Retool|workflows", "palantir.com|Palantir Foundry|Pipeline Builder"]
  },
  {
   "id": "spreadsheet",
   "name": "spreadsheet interface",
   "aliases": [
    "spreadsheet",
    "excel",
    "cells",
    "formula bar"
   ],
   "gh": "spreadsheet",
   "shipped": ["rows.com|Rows|spreadsheet", "quadratic.ai|Quadratic|spreadsheet", "equals.com|Equals|spreadsheet", "microsoft.com|Excel|spreadsheet", "airtable.com|Airtable|grid view"]
  },
  {
   "id": "email",
   "name": "email inbox",
   "aliases": [
    "email",
    "inbox",
    "mail app",
    "email client"
   ],
   "shipped": ["superhuman.com|Superhuman|inbox", "shortwave.com|Shortwave|inbox", "notion.com|Notion Mail|inbox", "hey.com|HEY|imbox"]
  },
  {
   "id": "chat",
   "name": "messaging chat app",
   "aliases": [
    "chat",
    "messaging",
    "messages",
    "chat bubbles",
    "messenger",
    "dm"
   ],
   "gh": "chat ui",
   "shipped": ["slack.com|Slack|messages", "discord.com|Discord|chat", "telegram.org|Telegram|chats"]
  },
  {
   "id": "comments",
   "name": "comment thread",
   "aliases": [
    "comments",
    "comment thread",
    "annotations",
    "discussion",
    "mentions"
   ],
   "shipped": ["figma.com|Figma|comments", "notion.com|Notion|comments", "linear.app|Linear|comments"]
  },
  {
   "id": "collaboration",
   "name": "multiplayer cursors and presence",
   "aliases": [
    "multiplayer",
    "live cursors",
    "presence",
    "collaboration",
    "co-editing",
    "realtime collaboration"
   ],
   "shipped": ["figma.com|Figma|multiplayer cursors", "liveblocks.io|Liveblocks|presence cursors", "tldraw.com|tldraw|multiplayer", "notion.com|Notion|collaboration"]
  },
  {
   "id": "video-call",
   "name": "video call interface",
   "aliases": [
    "video call",
    "video conferencing",
    "zoom call",
    "facetime",
    "meeting ui"
   ],
   "shipped": ["zoom.com|Zoom|meetings", "tuple.app|Tuple|pair programming", "whereby.com|Whereby|video call", "riverside.fm|Riverside|studio"]
  },
  {
   "id": "media-player",
   "name": "media player controls",
   "aliases": [
    "media player",
    "video player",
    "music player",
    "audio player",
    "playback controls"
   ],
   "gh": "video player"
  },
  {
   "id": "pricing",
   "name": "pricing page",
   "aliases": [
    "pricing",
    "pricing page",
    "pricing table",
    "plans",
    "plan comparison"
   ]
  },
  {
   "id": "checkout",
   "name": "checkout flow",
   "aliases": [
    "checkout",
    "payment",
    "cart",
    "purchase",
    "payment form",
    "apple pay"
   ],
   "shipped": ["stripe.com|Stripe Checkout|checkout", "shopify.com|Shopify|checkout", "apple.com|Apple Pay|checkout"]
  },
  {
   "id": "product-page",
   "name": "ecommerce product page",
   "aliases": [
    "product page",
    "pdp",
    "product detail",
    "shop"
   ]
  },
  {
   "id": "product-card",
   "name": "product card",
   "aliases": [
    "product card",
    "card",
    "cards",
    "card ui"
   ]
  },
  {
   "id": "landing",
   "name": "landing page hero",
   "aliases": [
    "landing page",
    "hero section",
    "homepage",
    "hero",
    "website hero"
   ]
  },
  {
   "id": "footer",
   "name": "website footer",
   "aliases": [
    "footer"
   ]
  },
  {
   "id": "testimonials",
   "name": "testimonials section",
   "aliases": [
    "testimonials",
    "reviews",
    "social proof"
   ]
  },
  {
   "id": "feature-section",
   "name": "feature section",
   "aliases": [
    "features section",
    "feature grid",
    "bento grid",
    "bento"
   ]
  },
  {
   "id": "portfolio",
   "name": "portfolio website",
   "aliases": [
    "portfolio",
    "personal website",
    "case study page"
   ]
  },
  {
   "id": "blog",
   "name": "blog article layout",
   "aliases": [
    "blog",
    "article page",
    "reading",
    "editorial layout"
   ]
  },
  {
   "id": "map",
   "name": "map interface",
   "aliases": [
    "map",
    "maps",
    "location",
    "ride hailing",
    "delivery tracking"
   ],
   "gh": "map",
   "shipped": ["mapbox.com|Mapbox|maps", "felt.com|Felt|map", "apple.com|Apple Maps|maps", "palantir.com|Palantir Gotham|map"]
  },
  {
   "id": "booking",
   "name": "booking flow",
   "aliases": [
    "booking",
    "reservation",
    "travel booking",
    "hotel booking",
    "flight search"
   ],
   "shipped": ["cal.com|Cal.com|booking page", "airbnb.com|Airbnb|reserve"]
  },
  {
   "id": "banking",
   "name": "banking app",
   "aliases": [
    "banking",
    "bank app",
    "finance app",
    "wallet",
    "payments app"
   ],
   "shipped": ["mercury.com|Mercury|banking", "revolut.com|Revolut|app", "monzo.com|Monzo|app", "ramp.com|Ramp|cards"]
  },
  {
   "id": "trading",
   "name": "stock trading interface",
   "aliases": [
    "trading",
    "stocks",
    "crypto exchange",
    "portfolio tracker",
    "candlestick"
   ],
   "shipped": ["robinhood.com|Robinhood|trading", "public.com|Public|investing", "tradingview.com|TradingView|chart"]
  },
  {
   "id": "crypto-wallet",
   "name": "crypto wallet",
   "aliases": [
    "crypto wallet",
    "web3",
    "nft",
    "defi"
   ],
   "shipped": ["phantom.com|Phantom|wallet", "rainbow.me|Rainbow|wallet", "family.co|Family|wallet", "coinbase.com|Coinbase Wallet|wallet"]
  },
  {
   "id": "health",
   "name": "health and fitness app",
   "aliases": [
    "health app",
    "fitness",
    "workout",
    "activity tracking",
    "health dashboard"
   ],
   "shipped": ["apple.com|Apple Health|health", "ouraring.com|Oura|app", "whoop.com|WHOOP|app", "strava.com|Strava|activity"]
  },
  {
   "id": "smart-home",
   "name": "smart home controls",
   "aliases": [
    "smart home",
    "home automation",
    "iot controls"
   ],
   "shipped": ["apple.com|Apple Home|home app", "homey.app|Homey|smart home app"]
  },
  {
   "id": "music",
   "name": "music app",
   "aliases": [
    "music app",
    "spotify",
    "playlist"
   ],
   "shipped": ["spotify.com|Spotify|app", "apple.com|Apple Music|app"]
  },
  {
   "id": "social-feed",
   "name": "social media feed",
   "aliases": [
    "feed",
    "social feed",
    "posts",
    "stories",
    "twitter timeline",
    "home timeline"
   ]
  },
  {
   "id": "dating",
   "name": "dating app",
   "aliases": [
    "dating app",
    "swipe cards",
    "tinder"
   ],
   "shipped": ["hinge.co|Hinge|app", "bumble.com|Bumble|app"]
  },
  {
   "id": "watch",
   "name": "smartwatch interface",
   "aliases": [
    "watch",
    "watchos",
    "smartwatch",
    "watch face",
    "wearable"
   ],
   "shipped": ["developer.apple.com|Apple HIG|watchOS", "apple.com|Apple Watch|watchOS"]
  },
  {
   "id": "spatial",
   "name": "spatial computing interface",
   "aliases": [
    "vision pro",
    "visionos",
    "spatial computing",
    "ar interface",
    "vr interface",
    "mixed reality"
   ],
   "shipped": ["developer.apple.com|Apple HIG|visionOS", "apple.com|Apple Vision Pro|visionOS"]
  },
  {
   "id": "car",
   "name": "car infotainment interface",
   "aliases": [
    "car ui",
    "infotainment",
    "automotive",
    "dashboard car",
    "hmi"
   ],
   "shipped": ["developer.apple.com|Apple HIG|CarPlay", "apple.com|CarPlay|", "rivian.com|Rivian|software", "polestar.com|Polestar|infotainment"]
  },
  {
   "id": "game-hud",
   "name": "game UI HUD",
   "aliases": [
    "game ui",
    "hud",
    "game menu",
    "inventory"
   ]
  },
  {
   "id": "widget",
   "name": "home screen widget",
   "aliases": [
    "widget",
    "widgets",
    "home screen widget",
    "live activity",
    "dynamic island"
   ],
   "shipped": ["developer.apple.com|Apple HIG|widgets", "apple.com|iOS|widgets"]
  },
  {
   "id": "microinteraction",
   "name": "button microinteraction",
   "aliases": [
    "microinteraction",
    "micro interaction",
    "button animation",
    "hover effect",
    "micro-interaction"
   ]
  },
  {
   "id": "motion",
   "name": "UI motion transition",
   "aliases": [
    "motion",
    "animation",
    "transition",
    "page transition",
    "animated ui",
    "motion design"
   ]
  },
  {
   "id": "scroll",
   "name": "scroll animation website",
   "aliases": [
    "scroll animation",
    "scrollytelling",
    "parallax",
    "scroll effect"
   ]
  },
  {
   "id": "3d",
   "name": "3D interactive website",
   "aliases": [
    "3d",
    "three.js",
    "webgl",
    "3d website",
    "interactive 3d"
   ]
  },
  {
   "id": "cursor-effect",
   "name": "custom cursor effect",
   "aliases": [
    "custom cursor",
    "cursor effect",
    "cursor animation"
   ]
  },
  {
   "id": "typography",
   "name": "kinetic typography",
   "aliases": [
    "kinetic typography",
    "text animation",
    "typographic",
    "big type"
   ]
  },
  {
   "id": "design-system",
   "name": "design system components",
   "aliases": [
    "design system",
    "component library",
    "ui kit components",
    "style guide",
    "design tokens",
    "design token",
    "token system"
   ],
   "shipped": ["atlassian.design|Atlassian|components", "primer.style|Primer|components", "carbondesignsystem.com|Carbon|components", "m3.material.io|Material 3|components", "fluent2.microsoft.design|Fluent 2|components", "lightningdesignsystem.com|Salesforce Lightning|components", "blueprintjs.com|Palantir Blueprint|components", "cloudscape.design|Cloudscape|components", "nasa.github.io|NASA|web design system"]
  },
  {
   "id": "admin",
   "name": "admin panel CRUD",
   "aliases": [
    "admin panel",
    "crud",
    "back office",
    "internal tool",
    "record detail",
    "admin console",
    "admin portal"
   ],
   "shipped": ["retool.com|Retool|admin panel", "supabase.com|Supabase|table editor", "forestadmin.com|Forest Admin|admin panel"]
  },
  {
   "id": "crm",
   "name": "CRM interface",
   "aliases": [
    "crm",
    "pipeline",
    "deals",
    "contacts",
    "sales pipeline"
   ],
   "shipped": ["attio.com|Attio|CRM", "folk.app|folk|CRM", "twenty.com|Twenty|CRM", "hubspot.com|HubSpot|CRM"]
  },
  {
   "id": "project-mgmt",
   "name": "project management app",
   "aliases": [
    "project management",
    "issue tracker",
    "tasks",
    "todo",
    "task list",
    "roadmap"
   ],
   "shipped": ["linear.app|Linear|issues", "asana.com|Asana|projects", "notion.com|Notion|projects", "clickup.com|ClickUp|tasks"]
  },
  {
   "id": "docs",
   "name": "documentation site",
   "aliases": [
    "documentation",
    "docs site",
    "api docs",
    "developer docs"
   ]
  },
  {
   "id": "devtools",
   "name": "developer tools dashboard",
   "aliases": [
    "developer tools",
    "devtools",
    "deployments",
    "monitoring",
    "developer console",
    "cloud console",
    "developer dashboard"
   ],
   "shipped": ["vercel.com|Vercel|dashboard", "sentry.io|Sentry|issues", "posthog.com|PostHog|product analytics", "railway.com|Railway|canvas"]
  },
  {
   "id": "file-manager",
   "name": "file manager",
   "aliases": [
    "file manager",
    "file browser",
    "files",
    "folders",
    "drive"
   ],
   "shipped": ["dropbox.com|Dropbox|files", "box.com|Box|files"]
  },
  {
   "id": "audit-log",
   "name": "audit log",
   "desc": "Who did what and when: a filterable record of events with actor, action, target and time.",
   "aliases": [
    "audit log",
    "audit logs",
    "audit trail",
    "audit trails",
    "audit history",
    "activity log",
    "activity logs",
    "event log",
    "event logs",
    "events log",
    "security log",
    "security logs",
    "access log",
    "access logs",
    "system log",
    "compliance log"
   ],
   "find": [
    "audit log",
    "audit logs",
    "activity log",
    "audit trail",
    "event log"
   ],
   "combos": [
    [
     "audit",
     "logs|trail|history|event|record"
    ]
   ],
   "covers": [
    "data-table",
    "timeline",
    "filters",
    "admin",
    "settings"
   ],
   "design": "audit log",
   "shipped": ["workos.com|WorkOS|Audit Logs", "github.com|GitHub|audit log", "linear.app|Linear|audit log", "vercel.com|Vercel|audit logs", "figma.com|Figma|activity logs", "okta.com|Okta|system log"]
  },
  {
   "id": "permissions",
   "name": "roles and permissions",
   "desc": "Who can do what: members and their roles, a permission matrix, invites and access requests.",
   "aliases": [
    "roles and permissions",
    "roles permissions",
    "permissions",
    "permission settings",
    "permissions settings",
    "user permissions",
    "user roles",
    "roles",
    "rbac",
    "role based access",
    "role based access control",
    "access control",
    "access controls",
    "access management",
    "access request",
    "access requests",
    "request access",
    "user management",
    "manage users",
    "manage members",
    "member management",
    "members and roles",
    "team management",
    "members settings",
    "invite members",
    "invite team",
    "invite teammates",
    "invite users",
    "workspace members",
    "permission matrix",
    "seat management",
    "identity and access management",
    "iam"
   ],
   "find": [
    "roles and permissions",
    "permissions",
    "user management",
    "invite members",
    "access control"
   ],
   "combos": [
    [
     "role",
     "permission"
    ],
    [
     "user",
     "manag"
    ],
    [
     "access",
     "control|request|manag|polic"
    ],
    [
     "invite",
     "member|teammate|user|people"
    ],
    [
     "member",
     "role|permission|manag"
    ],
    [
     "permission",
     "matri|setting|level|group"
    ]
   ],
   "covers": [
    "settings",
    "admin",
    "data-table",
    "form",
    "modal"
   ],
   "design": "roles and permissions settings",
   "shipped": ["linear.app|Linear|members", "vercel.com|Vercel|team members", "clerk.com|Clerk|organization members", "notion.com|Notion|members", "github.com|GitHub|repository roles", "figma.com|Figma|admin"]
  },
  {
   "id": "share-dialog",
   "name": "share dialog",
   "desc": "Sharing a file or page: invite people, set what each can do, copy a link and choose who else can see it.",
   "aliases": [
    "share dialog",
    "share modal",
    "share menu",
    "share popover",
    "share panel",
    "sharing dialog",
    "sharing modal",
    "sharing settings",
    "share settings",
    "share link",
    "share flow",
    "invite people",
    "invite collaborators",
    "publish to web",
    "link sharing"
   ],
   "find": [
    "share dialog",
    "share modal",
    "share menu",
    "sharing settings"
   ],
   "combos": [
    [
     "share|sharing",
     "dialog|modal|popover|panel|menu|setting|permission"
    ],
    [
     "invite",
     "collaborat|people|guest"
    ]
   ],
   "covers": [
    "modal",
    "popover",
    "permissions",
    "form"
   ],
   "design": "share dialog",
   "shipped": ["figma.com|Figma|share", "notion.com|Notion|share menu", "loom.com|Loom|share", "dropbox.com|Dropbox|share", "framer.com|Framer|invite"]
  },
  {
   "id": "graph-explorer",
   "name": "knowledge graph explorer",
   "desc": "Exploring connected data: nodes and links to expand, filter and inspect, from an ontology to data lineage.",
   "aliases": [
    "knowledge graph",
    "knowledge graphs",
    "knowledge graph explorer",
    "graph explorer",
    "graph view",
    "graph visualization",
    "graph visualisation",
    "network graph",
    "network visualization",
    "network diagram",
    "ontology",
    "ontology explorer",
    "object explorer",
    "ontology object explorer",
    "data lineage",
    "lineage graph",
    "data lineage graph",
    "lineage",
    "dependency graph",
    "relationship graph",
    "relationship map",
    "link analysis",
    "entity graph",
    "force directed graph",
    "force graph",
    "node link diagram",
    "connection graph",
    "graph database"
   ],
   "find": [
    "knowledge graph",
    "graph view",
    "graph explorer",
    "lineage graph",
    "network graph",
    "ontology"
   ],
   "combos": [
    [
     "knowledge",
     "graph|map"
    ],
    [
     "graph",
     "explor|view|visuali|canvas"
    ],
    [
     "network",
     "graph|visuali|diagram"
    ],
    [
     "lineage",
     "graph|view|map"
    ],
    [
     "data",
     "lineage"
    ],
    [
     "dependen",
     "graph|map"
    ],
    [
     "ontolog",
     "explor|view|graph"
    ],
    [
     "object",
     "explor"
    ],
    [
     "link",
     "analys"
    ],
    [
     "entity",
     "graph|relation"
    ],
    [
     "relationship",
     "graph|map|view"
    ]
   ],
   "covers": [
    "chart",
    "canvas"
   ],
   "design": "knowledge graph visualization",
   "shipped": ["palantir.com|Palantir Gotham|graph", "neo4j.com|Neo4j Bloom|graph", "obsidian.md|Obsidian|graph view", "dagster.io|Dagster|asset graph", "getdbt.com|dbt|lineage", "palantir.com|Palantir Foundry|Vertex"]
  },
  {
   "id": "notebook",
   "name": "data notebook",
   "desc": "Analysis in cells: code or SQL cells with their charts and tables inline, and prose between them.",
   "aliases": [
    "data notebook",
    "data notebooks",
    "notebook",
    "notebooks",
    "jupyter",
    "jupyter notebook",
    "python notebook",
    "sql notebook",
    "notebook interface",
    "notebook ui",
    "analysis notebook",
    "collaborative notebook",
    "computational notebook",
    "notebook cells",
    "reactive notebook"
   ],
   "find": [
    "notebook",
    "data notebook",
    "notebook cells",
    "sql cells"
   ],
   "combos": [
    [
     "notebook",
     "cell|interface|editor|view"
    ],
    [
     "data",
     "notebook"
    ],
    [
     "sql|python",
     "notebook|cell"
    ]
   ],
   "covers": [
    "code-editor",
    "chart",
    "data-table"
   ],
   "design": "data notebook",
   "shipped": ["hex.tech|Hex|notebook", "observablehq.com|Observable|notebooks", "deepnote.com|Deepnote|notebook", "marimo.io|marimo|notebook", "jupyter.org|JupyterLab|notebook", "databricks.com|Databricks|notebooks"]
  },
  {
   "id": "query-editor",
   "name": "SQL query editor",
   "desc": "Asking a database: a SQL editor or visual query builder, with the schema beside it and the results below.",
   "aliases": [
    "sql editor",
    "sql query editor",
    "query editor",
    "sql query",
    "sql queries",
    "sql client",
    "sql ide",
    "sql workbench",
    "database client",
    "database gui",
    "db client",
    "query builder",
    "visual query builder",
    "query console",
    "database explorer",
    "schema browser",
    "schema explorer"
   ],
   "find": [
    "sql editor",
    "query editor",
    "query builder",
    "sql query"
   ],
   "combos": [
    [
     "sql",
     "editor|query|client|ide|workbench|console|result"
    ],
    [
     "query",
     "editor|builder|console"
    ],
    [
     "database|db",
     "client|gui|explor"
    ],
    [
     "schema",
     "browser|explor|view"
    ]
   ],
   "covers": [
    "code-editor",
    "data-table",
    "terminal"
   ],
   "design": "sql query editor",
   "shipped": ["supabase.com|Supabase|SQL editor", "metabase.com|Metabase|query builder", "tableplus.com|TablePlus|query editor", "retool.com|Retool|query editor", "neon.tech|Neon|SQL editor", "snowflake.com|Snowflake|worksheets"]
  },
  {
   "id": "log-explorer",
   "name": "log explorer",
   "desc": "Searching what systems logged: a live stream of log lines, a query bar, facets and a volume histogram.",
   "aliases": [
    "log explorer",
    "logs explorer",
    "log viewer",
    "logs viewer",
    "logs",
    "log search",
    "logs search",
    "log stream",
    "live logs",
    "live tail",
    "log management",
    "log analytics",
    "logging",
    "logs dashboard",
    "logs ui",
    "log ui",
    "observability",
    "observability platform",
    "distributed tracing",
    "apm",
    "telemetry explorer",
    "metrics explorer",
    "runtime logs",
    "build logs",
    "deployment logs"
   ],
   "find": [
    "log explorer",
    "logs",
    "log viewer",
    "log search",
    "live tail"
   ],
   "combos": [
    [
     "logs|logging",
     "explor|viewer|view|search|stream|dashboard|query|tail|ui"
    ],
    [
     "live",
     "tail"
    ],
    [
     "observab",
     "dashboard|platform|tool"
    ]
   ],
   "covers": [
    "data-table",
    "chart",
    "search",
    "devtools",
    "terminal",
    "dashboard"
   ],
   "design": "log explorer",
   "shipped": ["datadoghq.com|Datadog|Log Explorer", "axiom.co|Axiom|stream", "betterstack.com|Better Stack|logs", "vercel.com|Vercel|logs", "grafana.com|Grafana|logs", "sentry.io|Sentry|logs"]
  },
  {
   "id": "incident",
   "name": "incident management",
   "desc": "Running an incident: severity and status, responders, a live timeline of updates, and the postmortem after.",
   "aliases": [
    "incident management",
    "incident",
    "incidents",
    "incident response",
    "incident timeline",
    "incident page",
    "incident dashboard",
    "incident report",
    "on call",
    "oncall",
    "on call schedule",
    "on call rotation",
    "status page",
    "status pages",
    "postmortem",
    "postmortems",
    "post mortem",
    "alerting",
    "alert management",
    "outage",
    "outages",
    "war room",
    "escalation policy"
   ],
   "find": [
    "incident",
    "incidents",
    "on-call",
    "status page",
    "postmortem"
   ],
   "combos": [
    [
     "incident",
     "timeline|manag|respon|page|dashboard|report|status|channel"
    ],
    [
     "status",
     "page"
    ],
    [
     "on",
     "call",
     "schedul|rotation"
    ],
    [
     "postmortem|retro",
     "incident"
    ]
   ],
   "covers": [
    "timeline",
    "dashboard",
    "notifications",
    "data-table"
   ],
   "design": "incident management dashboard",
   "shipped": ["incident.io|incident.io|incidents", "pagerduty.com|PagerDuty|incident response", "rootly.com|Rootly|incidents", "firehydrant.com|FireHydrant|incidents", "betterstack.com|Better Stack|status page", "instatus.com|Instatus|status page"]
  },
  {
   "id": "ops-console",
   "name": "mission control operations console",
   "desc": "Operating something live at scale: real-time telemetry, maps, alerts and timelines on one dense screen.",
   "aliases": [
    "mission control",
    "mission control dashboard",
    "mission control ui",
    "command center",
    "command centre",
    "command and control",
    "operations center",
    "operations centre",
    "operations console",
    "ops console",
    "ops dashboard",
    "operations dashboard",
    "control room",
    "control tower",
    "noc dashboard",
    "soc dashboard",
    "security operations",
    "security operations center",
    "network operations",
    "network operations center",
    "telemetry",
    "telemetry dashboard",
    "real time monitoring",
    "realtime monitoring",
    "live monitoring",
    "fleet management",
    "fleet dashboard",
    "fleet tracking",
    "situational awareness",
    "common operating picture",
    "ground station",
    "satellite tracking",
    "air traffic control"
   ],
   "find": [
    "mission control",
    "command center",
    "operations center",
    "telemetry",
    "real-time monitoring",
    "control room"
   ],
   "combos": [
    [
     "mission",
     "control"
    ],
    [
     "command",
     "center|centre|control"
    ],
    [
     "operation",
     "center|centre|console|dashboard|room"
    ],
    [
     "ops",
     "console|dashboard|center"
    ],
    [
     "control",
     "room|tower"
    ],
    [
     "fleet",
     "manag|dashboard|track"
    ],
    [
     "telemetr",
     "dashboard|view|display"
    ],
    [
     "real",
     "time",
     "monitor"
    ],
    [
     "realtime|live",
     "monitor"
    ]
   ],
   "covers": [
    "dashboard",
    "map",
    "chart",
    "timeline",
    "data-table",
    "notifications"
   ],
   "design": "mission control dashboard",
   "shipped": ["nasa.github.io|NASA Open MCT|telemetry", "anduril.com|Anduril|Lattice", "palantir.com|Palantir Gotham|operations", "samsara.com|Samsara|fleet management", "datadoghq.com|Datadog|dashboards", "flexport.com|Flexport|control tower"]
  },
  {
   "id": "timeline",
   "name": "activity timeline",
   "desc": "Events in time order: who did what and when, often grouped by day, with comments and changes between.",
   "aliases": [
    "activity timeline",
    "event timeline",
    "history timeline",
    "record timeline",
    "vertical timeline",
    "horizontal timeline",
    "activity history",
    "activity stream",
    "timeline component",
    "interactive timeline",
    "chronological timeline",
    "event history"
   ],
   "asks": [
    "timeline"
   ],
   "find": [
    "activity timeline",
    "event timeline",
    "timeline component",
    "activity history"
   ],
   "combos": [
    [
     "activit",
     "timeline|history|stream"
    ],
    [
     "event",
     "timeline|history"
    ],
    [
     "history",
     "timeline"
    ],
    [
     "record",
     "timeline|history"
    ]
   ],
   "design": "activity timeline",
   "shipped": ["lightningdesignsystem.com|Salesforce Lightning|activity timeline", "linear.app|Linear|issue activity", "attio.com|Attio|activity", "github.com|GitHub|timeline", "hubspot.com|HubSpot|activity timeline"]
  },
  {
   "id": "gantt",
   "name": "gantt and timeline view",
   "desc": "Work on a calendar axis: bars for tasks or projects, dependencies, milestones and a today line.",
   "aliases": [
    "gantt",
    "gantt chart",
    "gantt charts",
    "gantt view",
    "timeline view",
    "project timeline",
    "roadmap timeline",
    "timeline roadmap",
    "roadmap view",
    "resource planning",
    "resource timeline",
    "release planning",
    "schedule timeline",
    "swimlane timeline"
   ],
   "find": [
    "gantt",
    "gantt chart",
    "timeline view",
    "roadmap timeline"
   ],
   "combos": [
    [
     "gantt",
     "chart|view|timeline"
    ],
    [
     "project",
     "timeline"
    ],
    [
     "roadmap",
     "timeline|view"
    ],
    [
     "timeline",
     "view"
    ],
    [
     "resource",
     "plan|timeline"
    ]
   ],
   "covers": [
    "chart",
    "timeline",
    "project-mgmt",
    "calendar"
   ],
   "design": "gantt chart timeline",
   "shipped": ["linear.app|Linear|timeline", "notion.com|Notion|timeline view", "asana.com|Asana|timeline", "monday.com|monday.com|Gantt", "airtable.com|Airtable|timeline view"]
  },
  {
   "id": "tree-view",
   "name": "tree view",
   "desc": "Nested items to expand and collapse: file trees, outlines and hierarchies, with selection and drag to reorder.",
   "aliases": [
    "tree view",
    "treeview",
    "tree views",
    "file tree",
    "file trees",
    "tree navigation",
    "tree nav",
    "nested list",
    "nested navigation",
    "hierarchy view",
    "hierarchy tree",
    "hierarchical list",
    "outline view",
    "tree table",
    "tree grid",
    "treegrid",
    "folder tree",
    "layers panel",
    "layer list"
   ],
   "asks": [
    "tree"
   ],
   "find": [
    "tree view",
    "file tree",
    "treeview",
    "tree navigation",
    "nested tree"
   ],
   "combos": [
    [
     "tree",
     "view|nav|table|grid|list|component|structure"
    ],
    [
     "file|folder|page|layer",
     "tree"
    ],
    [
     "nested",
     "list|item|nav|tree"
    ]
   ],
   "covers": [
    "navigation",
    "file-manager",
    "data-table",
    "accordion"
   ],
   "design": "tree view",
   "shipped": ["primer.style|GitHub Primer|TreeView", "blueprintjs.com|Palantir Blueprint|tree", "carbondesignsystem.com|IBM Carbon|tree view", "fluent2.microsoft.design|Fluent 2|tree", "figma.com|Figma|layers panel", "github.com|GitHub|file tree"]
  },
  {
   "id": "inspector",
   "name": "inspector properties panel",
   "desc": "The panel that edits what is selected: grouped properties, number scrubbers, colour, layout and type controls.",
   "aliases": [
    "inspector",
    "inspector panel",
    "properties panel",
    "property panel",
    "properties inspector",
    "property inspector",
    "property editor",
    "properties editor",
    "properties sidebar",
    "design panel",
    "style panel",
    "styles panel",
    "attributes panel",
    "config panel",
    "configuration panel"
   ],
   "find": [
    "properties panel",
    "inspector",
    "design panel",
    "property editor"
   ],
   "combos": [
    [
     "propert",
     "panel|inspector|editor|sidebar|pane"
    ],
    [
     "inspector",
     "panel|pane|sidebar|view"
    ],
    [
     "styles",
     "panel|pane"
    ],
    [
     "attribut",
     "panel|inspector"
    ]
   ],
   "covers": [
    "form",
    "slider",
    "color-picker",
    "settings"
   ],
   "design": "properties panel inspector",
   "shipped": ["figma.com|Figma|properties panel", "framer.com|Framer|properties", "webflow.com|Webflow|Style panel", "rive.app|Rive|inspector", "spline.design|Spline|properties panel"]
  },
  {
   "id": "context-menu",
   "name": "context menu",
   "desc": "The menu a right-click or long press opens: actions for that item, with shortcuts, submenus and dividers.",
   "aliases": [
    "context menu",
    "context menus",
    "right click menu",
    "right click",
    "contextual menu",
    "action menu",
    "actions menu",
    "more menu",
    "more actions menu",
    "kebab menu",
    "meatball menu",
    "overflow menu",
    "long press menu",
    "action panel",
    "actions panel"
   ],
   "find": [
    "context menu",
    "right-click menu",
    "action menu",
    "contextual menu"
   ],
   "combos": [
    [
     "context",
     "menu"
    ],
    [
     "right",
     "click"
    ],
    [
     "action|actions",
     "menu|panel"
    ],
    [
     "overflow|kebab|meatball",
     "menu"
    ],
    [
     "long",
     "press",
     "menu"
    ]
   ],
   "covers": [
    "popover"
   ],
   "design": "context menu",
   "shipped": ["linear.app|Linear|context menu", "raycast.com|Raycast|action panel", "developer.apple.com|Apple HIG|context menus", "figma.com|Figma|right-click menu", "m3.material.io|Material 3|menus"]
  },
  {
   "id": "version-history",
   "name": "version history",
   "desc": "Going back in time: saved versions with who changed what, a preview of each, compare and restore.",
   "aliases": [
    "version history",
    "version control",
    "page history",
    "revision history",
    "revisions",
    "edit history",
    "change history",
    "document history",
    "file history",
    "restore version",
    "restore previous version",
    "version list",
    "versioning",
    "compare versions",
    "version compare",
    "undo history"
   ],
   "find": [
    "version history",
    "page history",
    "revision history",
    "restore version"
   ],
   "combos": [
    [
     "version",
     "histor|list|compar|restor|control"
    ],
    [
     "revision",
     "histor|list"
    ],
    [
     "edit|change|document|file",
     "histor"
    ],
    [
     "restor",
     "version|previous"
    ]
   ],
   "covers": [
    "timeline",
    "diff"
   ],
   "design": "version history",
   "shipped": ["figma.com|Figma|version history", "notion.com|Notion|page history", "framer.com|Framer|version history", "dropbox.com|Dropbox|version history", "github.com|GitHub|commit history"]
  },
  {
   "id": "pagination",
   "name": "pagination",
   "desc": "Moving through long results: page numbers, next and previous, rows per page, or load more.",
   "aliases": [
    "pagination",
    "paginations",
    "paging",
    "pager",
    "page numbers",
    "load more",
    "load more button",
    "rows per page",
    "next previous"
   ],
   "find": [
    "pagination",
    "pager",
    "page numbers",
    "load more"
   ],
   "design": "pagination",
   "shipped": ["carbondesignsystem.com|IBM Carbon|pagination", "primer.style|GitHub Primer|pagination", "atlassian.design|Atlassian|pagination", "polaris.shopify.com|Shopify Polaris|pagination", "designsystem.digital.gov|USWDS|pagination"]
  },
  {
   "id": "split-view",
   "name": "split view master detail",
   "desc": "A list beside the selected item: pick on one side, read and act on the other, often with resizable panes.",
   "aliases": [
    "split view",
    "split views",
    "master detail",
    "master detail view",
    "list detail",
    "list detail view",
    "list and detail",
    "two pane",
    "two pane layout",
    "three pane",
    "three pane layout",
    "split pane",
    "split panes",
    "resizable panels",
    "resizable panes",
    "side peek",
    "peek view",
    "detail pane",
    "preview pane",
    "reading pane"
   ],
   "find": [
    "split view",
    "master detail",
    "list detail",
    "two-pane",
    "side peek"
   ],
   "combos": [
    [
     "split",
     "view|pane|panel"
    ],
    [
     "master",
     "detail"
    ],
    [
     "two|three",
     "pane|panel"
    ],
    [
     "resiz",
     "pane|panel"
    ],
    [
     "detail",
     "pane|panel"
    ]
   ],
   "design": "master detail split view",
   "shipped": ["developer.apple.com|Apple HIG|split views", "m3.material.io|Material 3|list-detail", "notion.com|Notion|side peek"]
  },
  {
   "id": "api-keys",
   "name": "API keys management",
   "desc": "Developers’ keys: create, name and scope them, reveal once, copy, rotate and revoke, with last-used dates.",
   "aliases": [
    "api keys",
    "api key",
    "api key management",
    "api keys management",
    "api keys page",
    "api tokens",
    "api token",
    "access tokens",
    "personal access tokens",
    "secret keys",
    "developer keys",
    "api credentials",
    "token management",
    "create api key",
    "developer settings"
   ],
   "find": [
    "api keys",
    "api key",
    "access tokens",
    "create api key"
   ],
   "combos": [
    [
     "api",
     "key|token|credential|secret"
    ],
    [
     "access",
     "token"
    ],
    [
     "secret",
     "key"
    ],
    [
     "personal",
     "access",
     "token"
    ]
   ],
   "covers": [
    "settings",
    "data-table",
    "modal"
   ],
   "design": "api keys management",
   "shipped": ["stripe.com|Stripe|API keys", "resend.com|Resend|API keys", "openai.com|OpenAI|API keys", "vercel.com|Vercel|tokens", "github.com|GitHub|personal access tokens", "anthropic.com|Claude Console|API keys"]
  },
  {
   "id": "billing",
   "name": "billing and usage",
   "desc": "What an account uses and pays: plan, usage against limits, credits, invoices and payment method.",
   "aliases": [
    "billing",
    "billing page",
    "billing settings",
    "billing dashboard",
    "billing usage",
    "billing and usage",
    "usage and billing",
    "usage page",
    "usage dashboard",
    "usage based billing",
    "usage billing",
    "usage meter",
    "usage meters",
    "usage limits",
    "usage stats",
    "invoices",
    "invoice history",
    "invoice list",
    "subscription management",
    "manage subscription",
    "manage plan",
    "plan and billing",
    "plan usage",
    "credits usage",
    "payment methods",
    "billing portal",
    "customer portal"
   ],
   "find": [
    "billing",
    "billing page",
    "usage dashboard",
    "invoices",
    "plan usage"
   ],
   "combos": [
    [
     "billing",
     "usage|page|setting|dashboard|portal|histor|overview"
    ],
    [
     "usage",
     "dashboard|meter|limit|page|stat|chart|graph"
    ],
    [
     "invoice",
     "list|histor|page|table"
    ],
    [
     "manag",
     "subscription|plan"
    ],
    [
     "subscription",
     "manag|setting|page"
    ],
    [
     "credit",
     "usage"
    ]
   ],
   "covers": [
    "dashboard",
    "chart",
    "settings",
    "data-table"
   ],
   "design": "billing usage dashboard",
   "shipped": ["vercel.com|Vercel|usage", "openai.com|OpenAI|usage", "supabase.com|Supabase|usage", "stripe.com|Stripe|customer portal", "cursor.com|Cursor|usage", "linear.app|Linear|billing"]
  },
  {
   "id": "feature-flags",
   "name": "feature flags",
   "desc": "Turning features on for some people: flags with targeting rules, percentage rollouts and environments.",
   "aliases": [
    "feature flags",
    "feature flag",
    "feature toggles",
    "feature toggle",
    "feature gates",
    "feature gate",
    "feature management",
    "gradual rollout",
    "percentage rollout",
    "staged rollout",
    "experimentation",
    "experimentation platform",
    "ab testing",
    "a b testing",
    "ab test",
    "a b test",
    "ab tests",
    "a b tests",
    "split testing",
    "targeting rules"
   ],
   "find": [
    "feature flags",
    "feature flag",
    "feature toggles",
    "a b test"
   ],
   "combos": [
    [
     "gradual|percentage|staged",
     "rollout"
    ]
   ],
   "covers": [
    "toggle",
    "settings",
    "data-table",
    "dashboard"
   ],
   "design": "feature flags dashboard",
   "shipped": ["launchdarkly.com|LaunchDarkly|feature flags", "posthog.com|PostHog|feature flags", "statsig.com|Statsig|feature gates", "vercel.com|Vercel|Flags", "growthbook.io|GrowthBook|feature flags"]
  },
  {
   "id": "approval",
   "name": "approval workflow",
   "desc": "A request that needs sign-off: who approves and in what order, its status, comments and the decision.",
   "aliases": [
    "approval workflow",
    "approval workflows",
    "approval flow",
    "approval flows",
    "approvals",
    "approval process",
    "approval request",
    "approval requests",
    "approval queue",
    "approval chain",
    "approval policy",
    "approval policies",
    "pending approval",
    "pending approvals",
    "multi step approval",
    "request approval",
    "expense approval",
    "purchase approval",
    "review queue",
    "review and approve",
    "approve or reject",
    "sign off"
   ],
   "find": [
    "approval workflow",
    "approvals",
    "approval request",
    "pending approval"
   ],
   "combos": [
    [
     "approv",
     "workflow|request|queue|chain|process|polic|step|pending"
    ],
    [
     "pending",
     "approv"
    ],
    [
     "review",
     "queue|approv"
    ],
    [
     "approv",
     "reject"
    ],
    [
     "expense|purchase|spend",
     "approv"
    ]
   ],
   "covers": [
    "stepper",
    "timeline",
    "form",
    "data-table"
   ],
   "design": "approval workflow",
   "shipped": ["ramp.com|Ramp|approvals", "brex.com|Brex|approvals", "ziphq.com|Zip|approvals", "servicenow.com|ServiceNow|approvals"]
  },
  {
   "id": "video-editor",
   "name": "video editor",
   "desc": "Editing video: a preview, clips on timeline tracks, cuts, captions and effects.",
   "aliases": [
    "video editor",
    "video editing",
    "video editing app",
    "video timeline",
    "timeline editor",
    "clip editor",
    "video editor ui",
    "editing timeline",
    "multitrack editor",
    "audio editor",
    "podcast editor"
   ],
   "find": [
    "video editor",
    "video editing",
    "editing timeline",
    "timeline editor"
   ],
   "combos": [
    [
     "video",
     "edit"
    ],
    [
     "edit",
     "timeline"
    ],
    [
     "clip",
     "editor"
    ],
    [
     "audio|podcast",
     "editor"
    ]
   ],
   "covers": [
    "media-player",
    "timeline",
    "code-editor"
   ],
   "design": "video editor timeline",
   "shipped": ["descript.com|Descript|editor", "capcut.com|CapCut|editor", "screen.studio|Screen Studio|editor", "adobe.com|Premiere Pro|timeline", "tella.tv|Tella|editor", "kapwing.com|Kapwing|editor"]
  }
 ],
 "modifiers": [
  {
   "id": "mobile",
   "name": "mobile app screens",
   "aliases": [
    "mobile",
    "ios",
    "iphone",
    "android",
    "mobile app",
    "ios app",
    "android app",
    "app screens"
   ]
  },
  {
   "id": "desktop",
   "name": "desktop app window",
   "aliases": [
    "desktop",
    "mac",
    "macos",
    "windows",
    "desktop app",
    "mac app",
    "macos app",
    "windows app",
    "native app"
   ]
  },
  {
   "id": "web",
   "name": "website",
   "aliases": [
    "web",
    "website",
    "web app",
    "landing"
   ]
  },
  {
   "id": "dark",
   "name": "dark mode",
   "aliases": [
    "dark",
    "dark mode",
    "dark theme"
   ]
  },
  {
   "id": "enterprise",
   "name": "enterprise SaaS product",
   "aliases": [
    "enterprise",
    "b2b",
    "saas",
    "admin"
   ]
  },
  {
   "id": "minimal",
   "name": "minimal clean interface",
   "aliases": [
    "minimal",
    "clean",
    "simple"
   ]
  },
  {
   "id": "playful",
   "name": "playful colorful interface",
   "aliases": [
    "playful",
    "colorful",
    "fun",
    "vibrant"
   ]
  },
  {
   "id": "premium",
   "name": "premium polished interface",
   "aliases": [
    "premium",
    "flagship",
    "polished",
    "luxury",
    "high end",
    "cutting edge",
    "sleek"
   ]
  },
  {
   "id": "glass",
   "name": "glassmorphism frosted glass UI",
   "aliases": [
    "glassmorphism",
    "glass",
    "frosted glass",
    "liquid glass"
   ]
  }
 ],
 "groups": [
  {
   "aliases": [
    "ai",
    "ai interaction",
    "ai interactions",
    "ai ux",
    "ai ui",
    "ai interface",
    "ai interfaces",
    "ai pattern",
    "ai product",
    "ai feature",
    "ai features",
    "llm",
    "genai",
    "generative ai",
    "agentic ui"
   ],
   "search": [
    "ai chat",
    "agent panel",
    "ai assistant",
    "inline assist"
   ],
   "of": [
    "ai-chat",
    "ai-suggestions",
    "ai-loading",
    "ai-inline",
    "ai-agent",
    "ai-copilot",
    "ai-prompt",
    "ai-citations",
    "ai-search",
    "ai-tools",
    "ai-approval",
    "ai-feedback",
    "ai-model-picker",
    "ai-context",
    "ai-edits",
    "ai-table",
    "ai-error",
    "ai-history",
    "ai-memory",
    "ai-image-gen",
    "ai-voice",
    "gen-ui",
    "ai-builder",
    "ai-trace",
    "ai-explain",
    "ai-research",
    "ai-video-gen",
    "ai-evals"
   ],
   "domain": [
    "ai",
    "llm",
    "llms",
    "gpt",
    "chatgpt",
    "assistant",
    "assistants",
    "chatbot",
    "copilot",
    "agent",
    "agents",
    "agentic",
    "model",
    "models",
    "claude",
    "openai",
    "gemini",
    "anthropic",
    "ollama",
    "mistral",
    "llama",
    "deepseek",
    "qwen",
    "grok",
    "perplexity",
    "prompt",
    "prompts",
    "rag",
    "genai",
    "inference",
    "completion",
    "completions",
    "tokens",
    "reasoning",
    "mcp",
    "webui",
    "lobechat",
    "librechat"
   ],
   "strong": [
    "ai",
    "llm",
    "llms",
    "gpt",
    "chatgpt",
    "copilot",
    "claude",
    "openai",
    "gemini",
    "anthropic",
    "ollama",
    "genai",
    "mistral",
    "llama",
    "deepseek",
    "qwen",
    "grok",
    "agentic",
    "chatbot",
    "rag",
    "mcp",
    "lobechat",
    "librechat",
    "webui"
   ],
   "scoped": true,
   "prefix": "ai-",
   "label": "AI"
  },
  {
   "label": "AI suggestions",
   "aliases": [
    "ai suggestion",
    "ai suggestions",
    "suggestion",
    "suggestions",
    "smart suggestions"
   ],
   "search": [
    "suggested prompts",
    "inline suggestions",
    "follow-up questions",
    "ghost text"
   ],
   "of": [
    "ai-suggestions",
    "ai-inline"
   ]
  },
  {
   "aliases": [
    "fintech",
    "finance"
   ],
   "of": [
    "banking",
    "trading",
    "crypto-wallet",
    "checkout"
   ],
   "label": "fintech",
   "domain": [
    "finance",
    "fintech",
    "bank",
    "banking",
    "payment",
    "payments",
    "wallet",
    "trading",
    "money",
    "invest",
    "investing",
    "budget",
    "card",
    "stocks",
    "crypto"
   ]
  },
  {
   "aliases": [
    "ecommerce",
    "e-commerce",
    "shopping",
    "store"
   ],
   "of": [
    "product-page",
    "product-card",
    "checkout"
   ],
   "label": "e-commerce",
   "domain": [
    "shop",
    "store",
    "ecommerce",
    "commerce",
    "cart",
    "product",
    "products",
    "checkout",
    "shopify",
    "retail"
   ]
  },
  {
   "aliases": [
    "overlay",
    "overlays"
   ],
   "of": [
    "modal",
    "bottom-sheet",
    "popover",
    "tooltip"
   ],
   "label": "overlays"
  },
  {
   "aliases": [
    "feedback",
    "system feedback",
    "status"
   ],
   "of": [
    "toast",
    "notifications",
    "empty-state",
    "loader",
    "skeleton",
    "error-page"
   ],
   "label": "system feedback"
  },
  {
   "aliases": [
    "loading",
    "loading state"
   ],
   "of": [
    "loader",
    "skeleton",
    "ai-loading"
   ],
   "label": "loading"
  },
  {
   "aliases": [
    "productivity"
   ],
   "of": [
    "project-mgmt",
    "kanban",
    "calendar",
    "docs",
    "rich-text"
   ],
   "label": "productivity"
  },
  {
   "aliases": [
    "auth",
    "authentication"
   ],
   "of": [
    "login",
    "signup"
   ],
   "label": "auth"
  },
  {
   "aliases": [
    "input",
    "inputs",
    "controls"
   ],
   "of": [
    "form",
    "toggle",
    "slider",
    "date-picker",
    "color-picker"
   ],
   "label": "inputs"
  },
  {
   "aliases": [
    "website",
    "web design",
    "marketing site"
   ],
   "of": [
    "landing",
    "feature-section",
    "pricing",
    "footer",
    "testimonials"
   ],
   "label": "website"
  },
  {
   "aliases": [
    "data tools",
    "data platform",
    "data app",
    "data apps",
    "analytics tools",
    "bi tool",
    "bi tools",
    "business intelligence"
   ],
   "of": [
    "dashboard",
    "chart",
    "data-table",
    "notebook",
    "query-editor",
    "graph-explorer",
    "spreadsheet"
   ],
   "label": "data tools"
  },
  {
   "aliases": [
    "developer platform",
    "developer tooling",
    "devops",
    "cloud platform",
    "platform engineering",
    "infrastructure ui"
   ],
   "of": [
    "devtools",
    "log-explorer",
    "incident",
    "feature-flags",
    "api-keys",
    "terminal",
    "billing"
   ],
   "label": "developer platform"
  },
  {
   "aliases": [
    "admin settings",
    "workspace settings",
    "organization settings",
    "org settings",
    "governance",
    "compliance",
    "security settings",
    "enterprise admin"
   ],
   "of": [
    "permissions",
    "audit-log",
    "billing",
    "api-keys",
    "settings",
    "admin"
   ],
   "label": "admin and governance"
  }
 ]
};
