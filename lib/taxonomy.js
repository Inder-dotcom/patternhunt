// UI patterns, style modifiers and concept groups the ask is understood against.
// Each pattern: aliases (how people say it) and gh (how its implementations are named on GitHub).
// AI patterns also carry: desc (what exactly it is), find (how implementations title it),
// combos (word stems that together mean it, in any order: "suggestions in chat"), asks (words that
// mean it in an ask but are too loose to match results by) and design (how a designer titles the shot).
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
  "a screen recording of an app"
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
  "a diagram of boxes and arrows"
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
    "chat assistant"
   ],
   "find": [
    "ai chat",
    "chat ui",
    "assistant chat",
    "chatbot ui"
   ],
   "design": "ai chat interface"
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
   "design": "ai chat suggested prompts"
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
   "design": "ai thinking loading animation"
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
   "design": "ai inline suggestion ghost text"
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
    "agent interface"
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
   "design": "ai agent task progress"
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
   "design": "ai copilot sidebar"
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
    "chatbox"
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
   "design": "ai prompt input"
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
   "design": "ai answer citations sources"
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
   "design": "ai search answer"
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
    "tool invocation"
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
   "design": "ai tool call"
  },
  {
   "id": "ai-approval",
   "name": "AI action approval",
   "desc": "The agent pauses for permission: approve or deny a tool call or action before it runs.",
   "aliases": [
    "human in the loop",
    "approval prompt",
    "permission prompt",
    "tool approval",
    "tool approvals",
    "approve action",
    "agent approval",
    "approval flow",
    "permission request",
    "ask permission",
    "ask for permission",
    "action confirmation",
    "approve or deny",
    "allow or deny"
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
    ]
   ],
   "design": "ai agent approval permission"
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
   "design": "ai chat response feedback"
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
   "design": "ai model selector"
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
   "design": "ai chat attachments context"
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
   "design": "ai suggested edits accept reject"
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
    "ai field",
    "ai fields",
    "ai property",
    "ai properties",
    "ai autofill",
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
    "fill with ai",
    "autofill with ai",
    "ai editing table",
    "ai table editing",
    "ai spreadsheet editing",
    "copilot in excel",
    "gemini in sheets"
   ],
   "combos": [
    [
     "ai",
     "table|spreadsheet|sheet|grid|column|cell|row|formula|database|propert"
    ],
    [
     "ai",
     "edit|fill|generat|chang|updat|clean|transform|enrich|writ|sort|filter|format|complet|analy|summar|classif|extract|categor",
     "table|spreadsheet|sheet|grid|column|cell|row|formula|database|propert"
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
    "ai autofill",
    "ai field",
    "ai fields",
    "fill with ai",
    "autofill with ai",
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
   ]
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
   "design": "ai chat history sidebar"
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
   "design": "ai memory settings"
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
   "design": "ai image generator"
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
    "waveform"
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
   "design": "ai voice assistant"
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
   "design": "generative ui"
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
   "gh": "cmdk command palette"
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
   "gh": "autocomplete search react"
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
    "filter chips"
   ]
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
   "gh": "data grid table react"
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
   ]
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
   "gh": "kanban board"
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
   "gh": "admin dashboard template"
  },
  {
   "id": "chart",
   "name": "interactive chart",
   "aliases": [
    "chart",
    "charts",
    "graph",
    "data visualization",
    "dataviz",
    "line chart",
    "bar chart"
   ],
   "gh": "charting library"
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
   "gh": "calendar scheduler"
  },
  {
   "id": "date-picker",
   "name": "date picker",
   "aliases": [
    "date picker",
    "datepicker",
    "date range picker",
    "calendar picker"
   ],
   "gh": "date picker"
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
   "gh": "form validation library"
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
   ]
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
   ]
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
   ]
  },
  {
   "id": "tabs",
   "name": "tabs component",
   "aliases": [
    "tabs",
    "segmented control",
    "tab switcher"
   ]
  },
  {
   "id": "breadcrumbs",
   "name": "breadcrumbs",
   "aliases": [
    "breadcrumb",
    "breadcrumbs"
   ]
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
   "gh": "modal dialog"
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
   "gh": "bottom sheet"
  },
  {
   "id": "popover",
   "name": "popover and dropdown menu",
   "aliases": [
    "popover",
    "dropdown",
    "dropdown menu",
    "context menu",
    "menu",
    "select menu"
   ],
   "gh": "dropdown menu"
  },
  {
   "id": "tooltip",
   "name": "tooltip",
   "aliases": [
    "tooltip",
    "tooltips",
    "hint"
   ],
   "gh": "tooltip"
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
   "gh": "toast notification"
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
   ]
  },
  {
   "id": "empty-state",
   "name": "empty state",
   "aliases": [
    "empty state",
    "zero state",
    "blank slate",
    "no results"
   ]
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
   "gh": "file upload dropzone"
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
   "gh": "drag and drop sortable"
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
   "gh": "carousel slider"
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
   ]
  },
  {
   "id": "slider",
   "name": "range slider",
   "aliases": [
    "range slider",
    "slider input",
    "volume slider"
   ]
  },
  {
   "id": "color-picker",
   "name": "color picker",
   "aliases": [
    "color picker",
    "colour picker",
    "palette picker"
   ],
   "gh": "color picker"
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
   "gh": "rich text editor"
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
   "gh": "code editor"
  },
  {
   "id": "terminal",
   "name": "terminal interface",
   "aliases": [
    "terminal",
    "cli",
    "console",
    "command line"
   ],
   "gh": "terminal ui"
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
   "gh": "diff viewer"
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
   "gh": "infinite canvas whiteboard"
  },
  {
   "id": "node-editor",
   "name": "node-based editor",
   "aliases": [
    "node editor",
    "node based",
    "flow builder",
    "workflow builder",
    "node graph"
   ],
   "gh": "node editor flow"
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
   "gh": "spreadsheet"
  },
  {
   "id": "email",
   "name": "email inbox",
   "aliases": [
    "email",
    "inbox",
    "mail app",
    "email client"
   ]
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
   "gh": "chat ui"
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
   ]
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
   ]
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
   ]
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
   ]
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
   "gh": "map"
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
   ]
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
   ]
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
   ]
  },
  {
   "id": "crypto-wallet",
   "name": "crypto wallet",
   "aliases": [
    "crypto wallet",
    "web3",
    "nft",
    "defi"
   ]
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
   ]
  },
  {
   "id": "smart-home",
   "name": "smart home controls",
   "aliases": [
    "smart home",
    "home automation",
    "iot controls"
   ]
  },
  {
   "id": "music",
   "name": "music app",
   "aliases": [
    "music app",
    "spotify",
    "playlist"
   ]
  },
  {
   "id": "social-feed",
   "name": "social media feed",
   "aliases": [
    "feed",
    "social feed",
    "timeline",
    "posts",
    "stories"
   ]
  },
  {
   "id": "dating",
   "name": "dating app",
   "aliases": [
    "dating app",
    "swipe cards",
    "tinder"
   ]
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
   ]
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
   ]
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
   ]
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
   ]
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
    "style guide"
   ]
  },
  {
   "id": "admin",
   "name": "admin panel CRUD",
   "aliases": [
    "admin panel",
    "crud",
    "back office",
    "internal tool",
    "record detail"
   ]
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
   ]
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
    "gantt",
    "roadmap"
   ]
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
    "logs",
    "observability",
    "monitoring"
   ]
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
   ]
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
    "gen-ui"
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
   "strong": ["ai", "llm", "llms", "gpt", "chatgpt", "copilot", "claude", "openai", "gemini", "anthropic", "ollama", "genai", "mistral", "llama", "deepseek", "qwen", "grok", "agentic", "chatbot", "rag", "mcp", "lobechat", "librechat", "webui"],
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
  }
 ]
};
