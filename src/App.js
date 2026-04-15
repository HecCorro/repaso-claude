import { useState, useMemo } from "react";

const DOMAINS = {
  D1:  { label: "Agentic Architecture",  bg: "#E6F1FB", text: "#0C447C" },
  D2:  { label: "Tool Design & MCP",     bg: "#E1F5EE", text: "#085041" },
  D3:  { label: "Claude Code",           bg: "#FAEEDA", text: "#633806" },
  D3b: { label: "Claude Code CI/CD",     bg: "#EAF3DE", text: "#27500A" },
  D4:  { label: "Prompt Engineering",    bg: "#FAECE7", text: "#712B13" },
  D5:  { label: "Context & Reliability", bg: "#EEEDFE", text: "#3C3489" },
};

const CARDS = [
  // ── D1 Agentic Architecture ──────────────────────────────────────────────
  {id:1,d:"D1",f:"When does the agentic loop continue, and when does it stop?",
   b:'Continue: stop_reason = "tool_use" → execute the tool, append result to history, repeat.\nStop: stop_reason = "end_turn" → present the result to the user.\n\nAnti-patterns: parsing assistant text for "Task complete", using an arbitrary iteration cap as the primary stop condition, checking for assistant text content as a completion signal.'},
  {id:2,d:"D1",f:"Do subagents automatically inherit the coordinator's context?",
   b:"NO. All context must be passed EXPLICITLY in each subagent's prompt.\n\nSubagents have isolated context — they do not share memory across invocations and do not inherit the coordinator's conversation history."},
  {id:3,d:"D1",f:"What must allowedTools include for a coordinator to spawn subagents?",
   b:'It must include "Task".\n\nThe Task tool is the official spawning mechanism in the Claude Agent SDK. Without it in allowedTools, the coordinator cannot invoke subagents.'},
  {id:4,d:"D1",f:"When should you use programmatic enforcement vs prompt-based guidance?",
   b:"Programmatic (hooks, prerequisite gates): when compliance must be DETERMINISTIC — e.g., verify customer identity before any financial operation.\n\nPrompt-based: has a non-zero failure rate. Only for preferences/recommendations, NEVER for critical business rules."},
  {id:5,d:"D1",f:"How do you spawn subagents in parallel?",
   b:"Emit multiple Task tool calls in a SINGLE coordinator response (not across separate turns).\n\nAll Tasks in one response execute concurrently — this is the key technique to reduce total latency in multi-agent systems."},
  {id:6,d:"D1",f:"What does a PostToolUse hook do?",
   b:"Intercepts tool results BEFORE the model processes them — enabling transformation, normalization, or filtering.\n\nExample: normalize dates from different MCP tools (Unix timestamp → ISO 8601, 'Mar 5, 2025' → '2025-03-05') before the agent sees them."},
  {id:7,d:"D1",f:"What must a structured handoff include when escalating to a human?",
   b:"Customer ID, root cause analysis, refund amount (if any), and recommended action.\n\nCritical: the human operator does NOT have access to the conversation transcript — the handoff must be fully self-contained."},
  {id:8,d:"D1",f:"What is the risk of overly narrow task decomposition?",
   b:"Incomplete topic coverage.\n\nExample: decomposing 'AI impact on creative industries' into only 3 visual arts subtasks → music, literature, and film get completely missed.\n\nThe coordinator must analyze full scope before assigning subtasks. Subagents executing correctly doesn't mean the right things were assigned."},
  {id:9,d:"D1",f:"What is fork_session and when should you use it?",
   b:"Creates independent branches from a shared analysis baseline to explore divergent approaches.\n\nExample: comparing Redux vs Context API from a common codebase analysis.\n\nDistinct from --resume, which continues a specific prior session by name."},
  {id:10,d:"D1",f:"What is the hub-and-spoke pattern?",
   b:"All inter-agent communication flows through the COORDINATOR — subagents never communicate directly with each other.\n\nBenefits: full observability, consistent error handling, controlled information flow.\n\nThe coordinator handles: task decomposition, delegation, result aggregation, error recovery."},
  {id:11,d:"D1",f:"How does iterative refinement work in multi-agent research?",
   b:"1. Coordinator evaluates synthesis output for coverage gaps\n2. Re-delegates to search/analysis subagents with targeted queries\n3. Re-invokes synthesis\n4. Repeats until coverage is sufficient\n\nKey: coordinator prompts should specify GOALS and quality criteria, not step-by-step procedural instructions — enabling subagent adaptability."},
  {id:12,d:"D1",f:"When is starting a new session better than resuming?",
   b:"When tool results are STALE (files changed since last session) or context has degraded over time.\n\nResumption risk: the agent reasons over outdated tool data.\n\nBetter approach: inject a structured summary into a fresh session — 'Here's what we found: ...' — rather than resuming with stale context."},
  {id:13,d:"D1",f:"When use dynamic decomposition vs fixed prompt chaining?",
   b:"Prompt chaining (fixed): predictable, repeatable tasks with a known structure — code review in fixed stages, document migrations.\n\nDynamic decomposition: open-ended investigations where subtasks only become clear based on intermediate findings — 'Add tests to a legacy codebase' → first map structure, then adapt."},
  {id:14,d:"D1",f:"What does AgentDefinition configure?",
   b:"name / description — agent identification\nsystem_prompt — behavioral instructions\nallowed_tools — list of permitted tools (principle of least privilege)\n\nFor a coordinator: allowed_tools must include 'Task' plus any other tools the coordinator itself uses directly."},

  // ── D2 Tool Design & MCP ────────────────────────────────────────────────
  {id:15,d:"D2",f:"Why are tool descriptions critical for reliability?",
   b:"They are the PRIMARY mechanism LLMs use to select tools.\n\nMinimal descriptions → unreliable selection when tools overlap.\n\nGood descriptions include:\n• What the tool does and returns\n• Input formats and example values\n• Edge cases and constraints\n• When to use this vs similar alternatives"},
  {id:16,d:"D2",f:"What are the three tool_choice options?",
   b:'"auto" — model may return text without calling any tool (default).\n\n"any" — model MUST call a tool (whichever it selects). Use to guarantee structured output.\n\n{"type":"tool","name":"..."} — model MUST call a SPECIFIC tool. Use to enforce execution order.'},
  {id:17,d:"D2",f:"What is the difference between .mcp.json and ~/.claude.json?",
   b:".mcp.json (project-level): shared MCP servers for the team, in version control, all contributors have access.\n\n~/.claude.json (user-level): personal/experimental servers, NOT shared via VCS.\n\nBoth are discovered at connection time and available simultaneously to the agent."},
  {id:18,d:"D2",f:"What must a structured MCP error include?",
   b:"• isError: true\n• errorCategory: transient / validation / business / permission\n• isRetryable: boolean\n• Human-readable message\n• partial_results (if any)\n• alternative_approaches (if applicable)\n\nGeneric 'Operation failed' gives the coordinator nothing to act on."},
  {id:19,d:"D2",f:"How many tools should each agent have?",
   b:"Optimal: 4–5 tools relevant to the agent's role.\n\n18+ tools degrades selection reliability — more choices = more decision complexity.\n\nAgents with tools outside their specialization tend to misuse them (e.g., a synthesis agent attempting web searches)."},
  {id:20,d:"D2",f:"What is the difference between MCP tools and MCP resources?",
   b:"Tools: functions the agent calls to take ACTIONS (CRUD operations, API calls, commands).\n\nResources: read-only DATA catalogs the agent reads for context (docs, schemas, issue summaries).\n\nResources eliminate exploratory tool calls — the agent gets an immediate 'map' of available data."},
  {id:21,d:"D2",f:"When do you use Grep vs Glob?",
   b:"Grep: search WITHIN file contents for patterns (function names, error messages, import statements).\n\nGlob: find files by NAME or EXTENSION pattern (**/*.test.tsx).\n\nIncremental strategy: Glob to find files → Grep to search within → Read to load full content."},
  {id:22,d:"D2",f:"What are the four MCP error categories?",
   b:"Transient: timeout, 503, network failure → isRetryable: true\n\nValidation: invalid input format → isRetryable: false (fix the input)\n\nBusiness: policy violation (refund > $500) → isRetryable: false + user-facing explanation\n\nPermission: access denied → isRetryable: false (escalate)"},
  {id:23,d:"D2",f:"What is the principle of least privilege for tool distribution?",
   b:"Each subagent has access ONLY to tools needed for its specific role.\n\nExample:\n• Search agent: web_search, fetch_url\n• Synthesis agent: verify_fact (scoped), read_document\n• NOT: giving synthesis agent all web search tools\n\nScoped access prevents cross-specialization misuse and improves selection reliability."},
  {id:24,d:"D2",f:"When should you use Edit vs Read+Write?",
   b:"Edit: targeted modifications using UNIQUE text matching — efficient when anchor text is unambiguous.\n\nRead + Write fallback: when Edit fails because the target text appears multiple times (non-unique match).\n\nWorkflow: try Edit first → if it fails due to non-unique match → Read full file → modify → Write entire file."},

  // ── D3 Claude Code ───────────────────────────────────────────────────────
  {id:25,d:"D3",f:"What is the full CLAUDE.md hierarchy? (from official docs)",
   b:"1. Managed policy (org-wide, IT-deployed) — cannot be excluded\n2. User-level (~/.claude/CLAUDE.md) — personal, all projects, NOT in VCS\n3. Project-level (./CLAUDE.md or ./.claude/CLAUDE.md) — team-shared, in VCS\n4. Directory-level (subdirectory CLAUDE.md files) — loads on demand when Claude reads files in that directory\n5. CLAUDE.local.md — personal project-specific, gitignored\n\nAll discovered files are CONCATENATED, not overriding."},
  {id:26,d:"D3",f:"Where should team-shared slash commands live?",
   b:"In .claude/commands/ inside the project repository (legacy, still supported).\nOR in .claude/skills/<skill-name>/SKILL.md (current format — adds features).\n\nBoth are version-controlled and available to everyone who clones the repo.\n\nPersonal commands: ~/.claude/commands/ or ~/.claude/skills/ — NOT shared via VCS."},
  {id:27,d:"D3",f:"What does context: fork do in a skill's frontmatter?",
   b:"Runs the skill in an isolated subagent context — verbose skill output does NOT pollute the main conversation.\n\nIdeal for: codebase analysis, brainstorming, any skill that generates large intermediate output.\n\nKey difference from skills without fork: the main session's context budget is preserved."},
  {id:28,d:"D3",f:"When should you use plan mode vs direct execution?",
   b:"Plan mode (--permission-mode plan or Shift+Tab): multi-step changes, architectural decisions, 45+ files, multiple valid approaches, unfamiliar codebase.\n\nDirect execution: single-file bug with clear stack trace, adding one validation check, well-understood changes.\n\nPlan mode is READ-ONLY — Claude investigates and proposes, you approve before any edits are made.\n\nCombined: plan → user approves → direct execution to implement."},
  {id:29,d:"D3",f:"What does @path syntax do in CLAUDE.md?",
   b:"Imports external files into context at session start (not just references — the file content is expanded inline).\n\nSyntax: @./standards/coding-style.md (no space after @)\n\nSupports relative and absolute paths. Max nesting depth: 5 levels.\n\nAlso works for: @README, @package.json — any file you want Claude to read at startup."},
  {id:30,d:"D3",f:"What is .claude/rules/ and what makes it powerful?",
   b:"Alternative to a monolithic CLAUDE.md — organize rules by topic:\n.claude/rules/testing.md, api-conventions.md, security.md\n\nPower feature: YAML frontmatter with 'paths' for CONDITIONAL loading:\n---\npaths: [\"**/*.test.tsx\"]\n---\n→ Rule loads ONLY when editing matching files\n\nReduces context usage. Rules without paths load at every session launch."},
  {id:31,d:"D3",f:"What is the difference between Skills and CLAUDE.md? (from docs)",
   b:"CLAUDE.md: ALWAYS-LOADED at session start. Facts Claude needs in every session: build commands, conventions, project layout.\n\nSkills: loaded ON-DEMAND when you invoke /skill-name OR when Claude determines they're relevant to your prompt. Body loads only when used — large reference material costs almost nothing until needed.\n\nMove CLAUDE.md content to a skill when an entry grows into a procedure rather than a fact."},
  {id:32,d:"D3",f:"What is auto memory in Claude Code?",
   b:"Notes that Claude writes itself based on your corrections, preferences, and patterns it discovers.\n\nLoaded at start of every session (first 200 lines or 25KB).\n\nExamples of what Claude saves: build commands, debugging insights, naming preferences discovered during sessions.\n\nDistinct from CLAUDE.md (which YOU write). Manage via /memory command."},
  {id:33,d:"D3",f:"What is CLAUDE.local.md and when should you use it?",
   b:"A personal, project-specific CLAUDE.md that should be added to .gitignore.\n\nUse for: your sandbox URLs, preferred test data, local environment details that shouldn't be shared with the team.\n\nLoads alongside CLAUDE.md — personal notes are appended after team instructions at the same directory level."},
  {id:34,d:"D3",f:"What is the /init command?",
   b:"Automatically generates a starting CLAUDE.md by analyzing your codebase.\n\nClaude discovers: build commands, test instructions, project conventions.\n\nIf CLAUDE.md already exists: /init suggests improvements instead of overwriting.\n\nWith CLAUDE_CODE_NEW_INIT=1: interactive multi-phase flow — sets up CLAUDE.md, skills, and hooks with a subagent-powered codebase exploration."},
  {id:35,d:"D3",f:"What is the disable-model-invocation frontmatter field?",
   b:"Set to true to prevent Claude from automatically loading a skill based on context.\n\nUse for: skills you want to trigger MANUALLY with /skill-name, not have Claude decide when to run.\n\nExample: deployment scripts, production operations — you want explicit human invocation, not automatic triggering."},
  {id:36,d:"D3",f:"What is the Explore subagent?",
   b:"A specialized subagent for codebase exploration that isolates verbose discovery output from the main agent's context.\n\nThe Explore subagent reads files, traces imports, runs discovery → returns only a summary to the main agent.\n\nPrevents context window exhaustion during multi-phase tasks where the main agent needs to preserve its budget for coordination."},
  {id:37,d:"D3",f:"How does Plan Mode work technically?",
   b:"Plan Mode is a permission mode: Claude uses read-only operations (Read, Grep, Glob) — NO file edits.\n\nActivate:\n• Shift+Tab (cycle through modes in session)\n• claude --permission-mode plan (new session)\n• claude --permission-mode plan -p '...' (headless)\n\nPress Ctrl+G to open the plan in your editor to modify before Claude proceeds.\n\nConfigure as default: { 'permissions': { 'defaultMode': 'plan' } } in settings.json"},
  {id:38,d:"D3",f:"What is AGENTS.md and how does Claude Code handle it?",
   b:"Claude Code reads CLAUDE.md, not AGENTS.md.\n\nIf your repo uses AGENTS.md for other AI tools: create a CLAUDE.md that imports it:\n\n@AGENTS.md\n\n## Claude Code\nUse plan mode for changes under src/billing/.\n\nThis way both tools read the same base instructions without duplication."},
  {id:39,d:"D3",f:"What does --bare mode do in Claude Code?",
   b:"Reduces startup time by skipping auto-discovery of: hooks, skills, plugins, MCP servers, auto memory, and CLAUDE.md.\n\nOnly flags you pass explicitly take effect — no local configuration leaks in.\n\nBest for: CI and scripts where you need the SAME result on every machine.\n\nNote: will become the default for -p in a future release. Use --settings, --mcp-config, --agents to pass what you need explicitly."},

  // ── D3b Claude Code CI/CD ────────────────────────────────────────────────
  {id:40,d:"D3b",f:"What flag is mandatory for Claude Code in CI/CD pipelines?",
   b:"-p or --print\n\nExample: claude -p 'Analyze this PR for security issues'\n\nProcesses the prompt, prints result to stdout, and exits — without waiting for user input.\n\nWithout -p: job hangs indefinitely waiting for interactive input."},
  {id:41,d:"D3b",f:"What does --bare add on top of -p in CI/CD?",
   b:"--bare skips auto-discovery of: hooks, skills, plugins, MCP servers, auto memory, and CLAUDE.md.\n\nMakes CI runs reproducible — a teammate's ~/.claude hook or a project's .mcp.json won't run unexpectedly.\n\nPass what you need explicitly: --settings, --mcp-config, --agents, --append-system-prompt.\n\nRecommended for all scripted/CI calls. Will become the default for -p in a future release."},
  {id:42,d:"D3b",f:"How do you get structured JSON output from Claude Code in CI?",
   b:"--output-format json: structured JSON with result, session_id, and metadata. Result is in the 'result' field.\n\n--output-format json + --json-schema '...': structured output conforming to a specific schema. Output is in the 'structured_output' field.\n\nParse with jq:\nclaude -p '...' --output-format json | jq -r '.result'\n\n--output-format stream-json: newline-delimited JSON for real-time streaming."},
  {id:43,d:"D3b",f:"How do you continue or resume sessions in headless mode?",
   b:"Continue most recent: claude -p '...' --continue\n\nResume specific session by ID:\nsession_id=$(claude -p 'Start review' --output-format json | jq -r '.session_id')\nclaude -p 'Continue review' --resume \"$session_id\"\n\nUseful for multi-step CI workflows that build on prior results."},
  {id:44,d:"D3b",f:"How do you auto-approve tools in headless Claude Code?",
   b:"--allowedTools flag with tool names:\nclaude -p 'Run tests and fix failures' --allowedTools 'Bash,Read,Edit'\n\nWith permission rule syntax (prefix matching):\n--allowedTools 'Bash(git diff *),Bash(git commit *)'\n\nOr set a permission mode:\n--permission-mode acceptEdits (lets Claude write files without prompting)\n--permission-mode dontAsk (denies anything not in permissions.allow rules)"},
  {id:45,d:"D3b",f:"How do you customize the system prompt in CI without replacing defaults?",
   b:"Use --append-system-prompt to ADD instructions while keeping Claude Code's default behavior:\n\ngh pr diff '$1' | claude -p \\\n  --append-system-prompt 'You are a security engineer. Review for vulnerabilities.' \\\n  --output-format json\n\nUse --system-prompt to FULLY REPLACE the default system prompt.\nUse --append-system-prompt-file to read from a file."},
  {id:46,d:"D3b",f:"How do you prevent the same review comment appearing on every new commit?",
   b:"Include PRIOR review findings in context and instruct Claude to report ONLY new or still-unresolved issues.\n\nExample prompt addition: 'The following issues were already reported in the previous review. Only flag issues that are new since then or remain unaddressed.'\n\nThis eliminates duplicate comments across commits on the same PR."},
  {id:47,d:"D3b",f:"Why is the same Claude session that generated code less effective at reviewing it?",
   b:"The model retains reasoning context from generation — it's less likely to challenge its own decisions (confirmation bias).\n\nSolution: use an INDEPENDENT instance without prior reasoning context.\n\nThis is session context isolation: each CI invocation should be a fresh, independent session for objective review."},
  {id:48,d:"D3b",f:"What should CLAUDE.md document for effective CI usage?",
   b:"• Testing standards and what makes a valuable test\n• Available fixtures and test utilities\n• Review criteria: what to report (bugs, security) vs what to ignore (style, known local patterns)\n• Code patterns that are intentional — not bugs\n• Severity examples for consistent classification\n\nClaude Code reads CLAUDE.md automatically on every invocation (unless --bare is used)."},
  {id:49,d:"D3b",f:"How should you structure a CI review of a 14-file PR?",
   b:"Split into focused passes:\n1. Analyze each file INDIVIDUALLY for local issues (consistent depth per file)\n2. Separate INTEGRATION PASS: cross-file data flow, inconsistent types, circular dependencies\n\nSingle-pass over 14 files causes:\n• Attention dilution (deep on some, shallow on others)\n• Contradictory feedback (same pattern flagged in one file, approved in another)\n• Missed obvious bugs"},
  {id:50,d:"D3b",f:"How do you pipe data into Claude Code in CI?",
   b:"Claude Code follows the Unix philosophy — pipe in:\n\n# Analyze log output\ntail -200 app.log | claude -p 'Slack me if you see any anomalies'\n\n# Review changed files for security\ngit diff main --name-only | claude -p 'review these files for security issues'\n\n# CI translation automation\nclaude -p 'translate new strings into French and raise a PR for review'"},

  // ── D4 Prompt Engineering ─────────────────────────────────────────────────
  {id:51,d:"D4",f:"When is few-shot prompting most effective?",
   b:"When detailed instructions produce INCONSISTENT results.\n\nUse 2–4 targeted examples showing:\n• The exact output format expected\n• How to handle ambiguous edge cases\n• WHY one action is chosen over plausible alternatives\n\nFew-shot enables generalization to novel patterns — not just repeating the examples."},
  {id:52,d:"D4",f:"What does tool_use + JSON schema guarantee vs NOT guarantee?",
   b:"GUARANTEES: syntactically valid JSON — no malformed braces, correct types, required fields present.\n\nDOES NOT GUARANTEE: semantic correctness.\nSemantic error examples:\n• Line items that don't sum to the stated total\n• Values placed in the wrong fields\n• Hallucinated values for missing source data\n\nAdd Pydantic/business-rule validation on top."},
  {id:53,d:"D4",f:"Why use nullable fields in JSON schemas?",
   b:"To PREVENT HALLUCINATIONS.\n\nIf a required field has no value in the source document, the model will fabricate one to satisfy the schema.\n\nNullable fields (\"type\": [\"string\", \"null\"]) allow honest null returns when information is unavailable.\n\nRule: only mark a field as required if the data is ALWAYS present in the source."},
  {id:54,d:"D4",f:"What is Pydantic's role in extraction pipelines?",
   b:"Structural validation: check types, requiredness, enum constraints in code after receiving JSON from Claude.\n\nSemantic validation: custom validators enforce business logic (sum of items = total, start_date < end_date).\n\nValidate-retry loops: on Pydantic failure → build an error message → re-prompt Claude with original document + failed extraction + specific error.\n\nJSON Schema generation: Pydantic models generate JSON Schema for tool_use — single source of truth."},
  {id:55,d:"D4",f:"For what workloads is the Message Batches API appropriate?",
   b:"Appropriate (latency-tolerant, non-blocking):\n• Overnight tech-debt reports\n• Weekly security audits\n• Nightly test case generation\n• Bulk document processing (10,000+ docs)\n\nNOT appropriate:\n• Pre-merge checks (developers are waiting)\n• Interactive code review\n\nKey specs: 50% savings, up to 24h processing, no latency SLA, no multi-turn tool calling within a single request."},
  {id:55.1,d:"D4",f:"What are the hard limits of the Message Batches API?",
   b:"• Max 100,000 Message requests per batch\n• Max 256 MB total batch size\n• Whichever limit is reached first applies\n• Batches expire if not completed within 24 hours\n• Results available for download for 29 days after creation\n• Batches are scoped to a Workspace (not per API key globally)\n• Results can be in ANY ORDER — never assume order matches input"},
  {id:55.2,d:"D4",f:"What are the 4 result types in Message Batches API?",
   b:"succeeded: Request successful, includes the message result. You ARE billed.\n\nerrored: Request failed (invalid request or server error). You are NOT billed.\n  • invalid_request_error → fix the request before retrying\n  • server error → can retry directly\n\ncanceled: Batch was canceled before this request was sent to the model. NOT billed.\n\nexpired: Batch hit 24h expiration before this request ran. NOT billed.\n\nCheck batch.request_counts for a summary of all states."},
  {id:55.3,d:"D4",f:"How does prompt caching interact with Message Batches API?",
   b:"The two discounts can STACK — combining both gives the greatest cost savings.\n\nHowever: cache hits are BEST-EFFORT (not guaranteed) because batch requests process asynchronously and concurrently. Typical hit rates: 30%–98% depending on traffic patterns.\n\nTo maximize cache hits:\n1. Include identical cache_control blocks in every request in the batch\n2. Maintain a steady stream of requests (cache entries expire after 5 minutes)\n3. Structure requests to share as much cached content as possible\n\nFor batches with shared context, use the 1-hour cache duration option."},
  {id:55.4,d:"D4",f:"How do you retrieve and process Message Batch results?",
   b:"1. Poll for processing_status = 'ended' (or check Console)\n2. Fetch results from the results_url on the batch object\n3. Stream results (recommended due to potentially large size) — NOT download all at once\n\nFormat: JSONL — each line is a valid JSON object for one request result.\n\nCRITICAL: Results may NOT match input order. Always use custom_id to match results to requests — never rely on position.\n\ncustom_id format: 1–64 chars, alphanumeric + hyphens + underscores only."},
  {id:55.5,d:"D4",f:"How do you cancel a Message Batch?",
   b:"POST to /v1/messages/batches/{id}/cancel\n\nAfter cancellation:\n• processing_status immediately becomes 'canceling'\n• Poll until it reaches 'ended'\n• Canceled batches MAY contain partial results for requests that were already processed\n• Unprocessed requests get result type 'canceled' — NOT billed\n\nUse the same polling technique as for normal completion."},
  {id:56,d:"D4",f:"When are retries ineffective in extraction?",
   b:"When the information simply DOES NOT EXIST in the source document.\n\nRetries ARE effective for:\n• Format errors (date in wrong format)\n• Structural errors (value in wrong field)\n• Arithmetic inconsistencies\n\nRetries are NOT effective for:\n• Information only in an external document not provided\n• Missing data the model is being asked to fabricate"},
  {id:57,d:"D4",f:"What is retry-with-error-feedback?",
   b:"On validation failure, include in the retry prompt:\n1. The original source document\n2. The failed extraction attempt\n3. The specific validation error\n\nExample: 'Field total = $150, but sum(line_items) = $145. Inconsistent values. Re-check the document and correct.'\n\nThis guides the model toward the fix rather than repeating the same error."},
  {id:58,d:"D4",f:"What is self-correction in structured extraction?",
   b:"Extract both the stated value AND a computed value, then compare:\n\n{\n  'stated_total': '$150.00',\n  'calculated_total': '$145.00',\n  'conflict_detected': true,\n  'line_items': [...]\n}\n\nIf they differ, conflict_detected flags the discrepancy for downstream handling rather than silently using an incorrect value."},
  {id:59,d:"D4",f:"What is multi-pass review architecture?",
   b:"Split large reviews into:\n1. Per-file LOCAL passes: analyze each file individually for local issues\n2. Separate INTEGRATION pass: cross-file data flow, inconsistent types, circular deps\n\nSingle-pass over many files causes attention dilution:\n• Shallow analysis for some files, deep for others\n• Same pattern flagged in one file but approved in another\n• Missed obvious bugs"},
  {id:60,d:"D4",f:"What format normalization rules should accompany strict JSON schemas?",
   b:"Include normalization rules in the prompt alongside the schema:\n\n• Dates: always ISO 8601 (YYYY-MM-DD)\n• Currency: numeric amount + code ('five bucks' → {amount: 5, currency: 'USD'})\n• Percentages: decimal fraction ('half' → 0.5)\n• Informal measurements: ('two handfuls' → ~100g with precision: 'approximate')\n\nPrevents semantic errors where JSON is syntactically valid but values are inconsistently formatted."},

  // ── D5 Context & Reliability ──────────────────────────────────────────────
  {id:61,d:"D5",f:"What is the 'lost in the middle' effect?",
   b:"Models reliably process information at the START and END of long inputs — findings in middle sections are frequently missed.\n\nMitigation:\n• Place key findings summaries at the TOP of aggregated inputs\n• Organize detailed results with explicit section headers\n• Put action items at the END\n• Keep critical facts in a persistent 'case facts' block OUTSIDE summarized history"},
  {id:62,d:"D5",f:"When should the agent escalate IMMEDIATELY?",
   b:"When the customer EXPLICITLY requests to speak with a human — escalate immediately, no investigation first.\n\nAlso escalate when:\n• Policy has a gap or is silent on the customer's specific request\n• The agent cannot make meaningful progress after reasonable attempts\n• A financial operation exceeds a threshold (enforced via hook, not prompt)\n\nDO NOT escalate based solely on sentiment or self-reported confidence scores."},
  {id:63,d:"D5",f:"Why is sentiment analysis an unreliable escalation trigger?",
   b:"Customer sentiment does NOT correlate with case complexity.\n\nSelf-reported confidence scores are also unreliable — the agent can be confidently wrong on difficult cases.\n\nReliable triggers:\n• Explicit customer request for a human\n• Policy gap/ambiguity\n• Inability to make meaningful progress\n\nDefine explicit criteria with few-shot examples in the system prompt."},
  {id:64,d:"D5",f:"What must a subagent's error propagation include?",
   b:"• failure_type: what kind of error occurred\n• attempted_query: what was tried\n• partial_results: any results obtained before failure\n• alternative_approaches: suggested next steps\n• coverage_impact: what topic/section remains uncovered\n\nGeneric 'search unavailable' gives the coordinator nothing actionable."},
  {id:65,d:"D5",f:"What risk does progressive summarization pose?",
   b:"Condensing conversation history loses specific data: numeric values, percentages, dates, customer-stated expectations.\n\nSolution: extract transactional facts into a persistent 'CASE FACTS' block included in every prompt, OUTSIDE the summarized history:\n\n=== CASE FACTS ===\nCustomer ID: CUST-12345\nOrder: ORD-67890, $89.99\nRequest: Full refund\n==="},
  {id:66,d:"D5",f:"What are scratchpad files used for in long sessions?",
   b:"To PERSIST key findings across context boundaries.\n\nIn extended sessions, models start referencing 'typical patterns' instead of specific classes discovered earlier.\n\nThe agent writes key findings to a scratchpad file during discovery → reads from it in later phases or new sessions → avoids full re-exploration.\n\nAlso use for crash recovery: each agent exports state to a known location; coordinator loads a manifest on resume."},
  {id:67,d:"D5",f:"What risk does a 97% aggregate accuracy metric hide?",
   b:"Poor performance on SPECIFIC document types or fields — masked by strong performance elsewhere.\n\nSolution: stratified random sampling — validate accuracy BY document type AND BY field separately.\n\nNever approve automation based on an overall metric alone. A system 99% accurate on invoices but 40% accurate on handwritten receipts shows 97% overall."},
  {id:68,d:"D5",f:"How should the agent handle multiple customer matches?",
   b:"Request ADDITIONAL identifiers from the user to disambiguate.\n\nNever use heuristics to pick one match — risk of processing operations on the wrong customer's account.\n\nPrompt: 'I found multiple accounts matching that name. Could you provide your email or order number?'"},
  {id:69,d:"D5",f:"How do you preserve source provenance in multi-agent synthesis?",
   b:"Require subagents to output structured claim-source mappings:\n\n{\n  'claim': '...',\n  'source_url': '...',\n  'source_name': 'Global AI Music Report 2024',\n  'publication_date': '2024-06-15'\n}\n\nThe synthesis agent must PRESERVE and MERGE these mappings — attribution is lost if subagents return only summarized text."},
  {id:70,d:"D5",f:"How should the agent handle contradictory statistics from credible sources?",
   b:"Annotate BOTH values with full attribution — never arbitrarily select one.\n\n{\n  'conflict_detected': true,\n  'values': [\n    {'value': '40%', 'source': 'Gov Report 2024', 'methodology': 'Census'},\n    {'value': '12%', 'source': 'Industry Survey', 'methodology': '500 companies'}\n  ]\n}\n\nLet the coordinator or final user decide how to reconcile."},
  {id:71,d:"D5",f:"What is the difference between access failure and valid empty result?",
   b:"Access failure (timeout, 503): the agent COULD NOT complete the query → coordinator needs retry decision.\n\nValid empty result ('0 results'): query completed successfully but found nothing → informative data, no retry needed.\n\nReport them with different categories so the coordinator takes the right action. Treating both as failures wastes retries on queries with no results."},
  {id:72,d:"D5",f:"Why must subagent outputs include publication dates?",
   b:"Without dates, temporal differences are misinterpreted as contradictions.\n\nBad: 'Source A says 10%, Source B says 15%. Contradiction.'\n\nGood: 'Source A (2023) says 10%, Source B (2024) says 15%. Likely 5% growth over the year.'\n\nAlways include publication_date in structured subagent outputs to enable correct temporal interpretation."},
];

const QUIZ = [
  {q:"Production data shows that in 12% of cases the agent skips get_customer and calls lookup_order using only the customer's name, causing incorrect refunds. What change is most effective?",
   opts:["Add a programmatic prerequisite that blocks lookup_order and process_refund until get_customer returns a verified customer ID","Strengthen the system prompt to state that customer verification is mandatory before any order operations","Add 5-8 few-shot examples showing the agent calling get_customer first","Implement a routing classifier that enables only the subset of tools appropriate for each request type"],
   correct:0,d:"D1",explain:"Programmatic enforcement provides deterministic guarantees. Prompt-based (B, C) have a non-zero failure rate when errors have financial consequences. D addresses tool availability, not tool ordering — the actual problem."},
  {q:"Production logs show the agent frequently calls get_customer when users ask about orders. Both tools have minimal descriptions and accept similar identifier formats. What is the most effective FIRST step?",
   opts:["Add few-shot examples to the system prompt demonstrating correct tool selection","Expand each tool's description to include input formats, example queries, edge cases, and when to use it vs the other","Implement a routing layer that pre-selects the tool based on detected keywords","Consolidate both tools into a single lookup_entity tool"],
   correct:1,d:"D2",explain:"Tool descriptions are the primary selection mechanism. Minimal descriptions = inability to differentiate similar tools. B is the highest-impact, lowest-effort fix. Few-shot (A) adds overhead without fixing the root cause. Routing layer (C) is over-engineered."},
  {q:"Your agent achieves 55% first-contact resolution (target: 80%). It escalates simple cases while attempting to autonomously handle complex policy exceptions. What is the most effective fix?",
   opts:["Add explicit escalation criteria to the system prompt with few-shot examples of when to escalate vs resolve","Have the agent self-report a confidence score and automatically escalate when below a threshold","Deploy a separate classifier trained on historical tickets to predict which requests need escalation","Implement sentiment analysis to automatically escalate when negative sentiment exceeds a threshold"],
   correct:0,d:"D5",explain:"Explicit criteria with few-shot examples directly address the root cause: unclear decision boundaries. Self-reported confidence (B) is poorly calibrated — the agent can be confidently wrong. Classifier (C) requires labeled data and ML infrastructure before prompt optimization is tried. Sentiment (D) doesn't correlate with case complexity."},
  {q:"You want to create a /review slash command for team-wide code review. Where should you create the command file so it's available to everyone who clones the repo?",
   opts:["In .claude/commands/ inside the project repository","In ~/.claude/commands/ on each developer's machine","In the CLAUDE.md file at the project root","In a .claude/config.json file with a commands array"],
   correct:0,d:"D3",explain:".claude/commands/ is version-controlled and available to everyone automatically. ~/.claude/commands/ (B) is personal and not shared via VCS. CLAUDE.md (C) is for project instructions, not command definitions. config.json with commands (D) doesn't exist in Claude Code."},
  {q:"You've been assigned to restructure a monolith into microservices — dozens of files, decisions about service boundaries and dependencies. Which approach should you take?",
   opts:["Enter plan mode to explore the codebase, understand dependencies, and design an approach before making any changes","Start with direct execution and make changes incrementally, letting implementation reveal natural service boundaries","Use direct execution with comprehensive upfront instructions detailing how each service should be structured","Begin in direct execution and switch to plan mode only if you encounter unexpected complexity"],
   correct:0,d:"D3",explain:"Plan mode is designed for large-scale changes with architectural decisions and multiple valid approaches. B risks costly rework when dependencies are discovered late. C assumes you already know the structure. D is reactive — the complexity is already known upfront."},
  {q:"After running the research system on 'AI impact on creative industries', reports cover only visual arts, missing music, literature, and film. Coordinator logs show it decomposed into: 'AI in digital art', 'AI in graphic design', 'AI in photography'. What is the root cause?",
   opts:["The synthesis agent lacks instructions for identifying coverage gaps","The coordinator's task decomposition is too narrow — it doesn't cover all relevant domains","The web search agent's queries are not comprehensive enough","The document analysis agent filters out non-visual sources due to overly restrictive relevance criteria"],
   correct:1,d:"D1",explain:"The coordinator logs directly reveal the cause: it assigned only visual arts subtasks, omitting music, writing, and film. Subagents executed their assigned tasks correctly — the problem is what they were assigned. A, C, and D incorrectly blame downstream agents working correctly within their scope."},
  {q:"The web search subagent times out while researching a complex topic. Which error propagation approach best enables intelligent coordinator recovery?",
   opts:["Return structured error context including failure type, attempted query, partial results, and potential alternative approaches","Implement automatic retry with exponential backoff inside the subagent, returning generic 'search unavailable' after retries are exhausted","Catch the timeout and return an empty result set marked as successful","Propagate the timeout exception to a top-level handler that terminates the entire workflow"],
   correct:0,d:"D5",explain:"Structured context enables coordinator decisions — retry with modified query, alternative approach, or proceed with partial results. Generic status (B) hides valuable context. Empty result marked success (C) prevents any recovery. Terminating the workflow (D) is unnecessary when recovery strategies exist."},
  {q:"Two workflows currently use real-time API calls: (1) a blocking pre-merge check, (2) an overnight tech-debt report. Your manager proposes switching BOTH to the Message Batches API for 50% cost savings. How should you evaluate this?",
   opts:["Use Batch API only for the tech-debt report; keep real-time calls for pre-merge checks","Switch both to batch processing with status polling","Keep real-time calls for both to avoid batch result ordering issues","Switch both to batch with a timeout fallback to real-time if batches take too long"],
   correct:0,d:"D4",explain:"Batch API: 50% savings, up to 24h processing, no latency SLA. Unacceptable for pre-merge checks where developers wait. Ideal for overnight workloads. C is a misconception — batch results correlate via custom_id. D adds unnecessary complexity."},
  {q:"Why is tool_use with a JSON schema NOT sufficient to guarantee correct extraction results?",
   opts:["It eliminates JSON syntax errors but does not prevent semantic errors like line items that don't sum to the stated total","The model can ignore the schema and return plain text anyway","Schemas only work with tool_choice: 'any', not forced tool selection","The schema cannot validate complex types like dates or currency"],
   correct:0,d:"D4",explain:"tool_use + JSON schema guarantees syntactically valid output — no malformed JSON, required fields present, correct types. But semantic errors (values in wrong fields, totals that don't reconcile, hallucinated values) are still possible. Add Pydantic/business-rule validation."},
  {q:"A 14-file PR produces inconsistent CI review results: detailed for some files, superficial for others, contradictory feedback on identical code. How should you restructure the review?",
   opts:["Split into focused passes: each file individually for local issues, then a separate integration pass for cross-file data flow","Require developers to split large PRs into 3-4 file submissions","Switch to a higher-tier model with a larger context window to handle all 14 files in one pass","Run three independent review passes and flag only issues appearing in at least two"],
   correct:0,d:"D3b",explain:"Split passes eliminate attention dilution. Per-file analysis ensures consistent depth; integration pass catches cross-file issues. Larger context window (C) doesn't fix attention quality. Requiring consensus across 3 runs (D) suppresses real bugs that are caught intermittently."},
  {q:"A new developer doesn't receive the team's Claude Code configuration after cloning the repo. What is the most likely cause?",
   opts:["The instructions were placed in ~/.claude/CLAUDE.md on the previous developer's machine — not in version control","The .claude/CLAUDE.md file doesn't have correct read permissions","Claude Code ignores CLAUDE.md in projects beyond a certain size","The instructions are in an MCP server the new developer doesn't have configured"],
   correct:0,d:"D3",explain:"~/.claude/CLAUDE.md is user-level — specific to that machine, NOT version-controlled. Team instructions must be in ./CLAUDE.md or ./.claude/CLAUDE.md (project-level), which IS in VCS and available to everyone who clones."},
  {q:"Your CI pipeline runs claude 'Analyze this PR for security issues' but the job hangs indefinitely. What is the correct fix?",
   opts:["claude -p 'Analyze this PR for security issues'","CLAUDE_HEADLESS=true claude 'Analyze this PR for security issues'","claude 'Analyze this PR for security issues' < /dev/null","claude --batch 'Analyze this PR for security issues'"],
   correct:0,d:"D3b",explain:"-p (--print) is the documented way to run Claude Code non-interactively. It processes the prompt, prints to stdout, and exits. CLAUDE_HEADLESS (B) and --batch (D) don't exist. Redirecting /dev/null (C) is a Unix workaround that doesn't properly address Claude Code's command syntax."},
  {q:"You want the CI review to run identically on every machine, regardless of what hooks or MCP servers contributors have installed locally. What flag achieves this?",
   opts:["claude --bare -p '...' --allowedTools 'Read,Grep'","claude -p '...' --no-config","claude -p '...' --isolated","claude -p '...' --clean-session"],
   correct:0,d:"D3b",explain:"--bare skips auto-discovery of hooks, skills, plugins, MCP servers, auto memory, and CLAUDE.md. Only flags you pass explicitly take effect — no local configuration leaks in. The other options (B, C, D) don't exist in Claude Code."},
  {q:"Two credible sources contain contradictory statistics: a government report says 40% growth, an industry analysis says 12%. How should the document analysis agent handle this?",
   opts:["Apply credibility heuristics to pick the most likely correct value and add a footnote about the discrepancy","Include both values without marking them as conflicting and let synthesis decide","Stop analysis and escalate to the coordinator to decide which source is more authoritative","Complete analysis with both values, explicitly annotate the conflict with source attribution, let the coordinator reconcile before passing to synthesis"],
   correct:3,d:"D5",explain:"Completing analysis with both values and clear attribution preserves separation of responsibilities: the analysis agent finishes without blocking, the coordinator — with broader context — decides how to reconcile. Arbitrarily selecting one (A) loses information. Stopping mid-analysis (C) is unnecessary."},
  {q:"A skill in CLAUDE.md has grown into a multi-step procedure. The exec is triggered too often even when not needed. What is the best approach?",
   opts:["Move it to .claude/skills/ as a SKILL.md file with disable-model-invocation: true","Move it to .claude/rules/ with a path pattern to scope it","Delete it from CLAUDE.md and recreate it as a .claude/commands/ file","Keep it in CLAUDE.md but add a comment explaining when not to use it"],
   correct:0,d:"D3",explain:"Skills are designed for on-demand invocation. disable-model-invocation: true prevents Claude from automatically loading the skill. CLAUDE.md is for facts Claude needs in every session — procedures belong in skills. Rules (B) are for conventions, not procedures. Commands (C) are a legacy format equivalent to skills without the frontmatter features."},
  {q:"Your CI generates the same review comment on every commit even though the issue was already fixed. What is the correct fix?",
   opts:["Include prior review findings in context and instruct Claude to report only new or still-unresolved issues","Reduce automated reviews to once per PR instead of per commit","Use a persistent Claude session between commits so it remembers the history","Filter duplicate comments in the pipeline before posting them to the PR"],
   correct:0,d:"D3b",explain:"Including prior findings in context and filtering at the prompt level is correct — Claude intelligently determines what's new vs already reported. Persistent session (C) violates session context isolation needed for objective reviews. Pipeline filtering (D) doesn't prevent Claude from generating them."},
  {q:"What does Plan Mode actually prevent Claude from doing?",
   opts:["Making any file edits — Claude can only use read-only tools (Read, Grep, Glob) until you approve a plan","Calling any MCP tools — only built-in tools are allowed in plan mode","Spawning subagents — all work must be done in a single agent context","Using the Bash tool — shell commands require explicit approval in plan mode"],
   correct:0,d:"D3",explain:"Plan Mode is a read-only permission mode. Claude uses Read, Grep, Glob to explore and proposes a plan. No file edits, no writes, no destructive operations until you approve. This is what makes it safe for codebase exploration before committing to changes. Ctrl+G opens the plan in your editor to modify before Claude proceeds."},
  {q:"What does --append-system-prompt do in Claude Code CLI, and when should you use it instead of --system-prompt?",
   opts:["Adds instructions while keeping Claude Code's default behavior. Use when you want to augment, not replace, the default system prompt","Replaces the system prompt entirely with your custom instructions. Use for CI pipelines that need full control","Appends instructions after the user message, not the system prompt","Creates a secondary system prompt that only applies to tool calls"],
   correct:0,d:"D3b",explain:"--append-system-prompt ADDS to the default system prompt, preserving Claude Code's built-in behaviors. --system-prompt REPLACES the default entirely. Use --append-system-prompt when you want specialized behavior (e.g., 'You are a security engineer') while keeping Claude Code's default capabilities."},
  {q:"What is auto memory in Claude Code and how does it differ from CLAUDE.md?",
   opts:["Notes Claude writes itself from your corrections and preferences, loaded at session start. CLAUDE.md is written by you for explicit project instructions","A feature that automatically generates CLAUDE.md files from your codebase structure","A caching mechanism that stores Claude's responses for faster retrieval in future sessions","A backup system that saves conversation history to restore after crashes"],
   correct:0,d:"D3",explain:"Auto memory is Claude's self-written notes from corrections and patterns it discovers. Loaded at every session start (first 200 lines or 25KB). CLAUDE.md is what YOU write for explicit instructions. Both load at session start and are complementary systems — auto memory captures what Claude learns; CLAUDE.md captures what you explicitly teach."},
  {q:"In a multi-agent system, 3 source categories are queried: academic databases return 15 papers (success), industry reports return '0 results', patent databases time out. How should these be reported to the coordinator?",
   opts:["Report both '0 results' and timeout as failures requiring coordinator intervention","Report all three with the same error category since none returned full results","Distinguish: timeout is an access failure requiring a retry decision; '0 results' is a valid empty result representing a successful query with no matches","Retry both internally before reporting to coordinator"],
   correct:2,d:"D5",explain:"Timeout (access failure) and '0 results' (valid empty result) are semantically different outcomes requiring different coordinator actions. Timeout → coordinator decides whether to retry with a different query. '0 results' → accept as valid finding, no retry needed. Conflating them leads the coordinator to waste retries on queries that genuinely return no data."},
];

const ANTI = [
  {p:"Terminating the agentic loop when the model returns text",c:'Terminate only when stop_reason = "end_turn" — assistant text alone is not a completion signal'},
  {p:"Using an arbitrary iteration cap as the PRIMARY stop mechanism",c:'The only reliable stop signal is stop_reason = "end_turn". Caps can be a safety net, never the primary mechanism.'},
  {p:"Assuming subagents inherit the coordinator's conversation context",c:"Always pass context EXPLICITLY in each subagent's prompt — subagents have isolated context"},
  {p:"Using prompt instructions for deterministic compliance (e.g., identity check before refund)",c:"Use programmatic enforcement (hooks, prerequisite gates) when the rule must be guaranteed 100%"},
  {p:"Returning generic 'Operation failed' from MCP tools",c:"Return structured: errorCategory, isRetryable, human-readable message, partial_results, alternatives"},
  {p:"Silently suppressing subagent errors by returning empty results as success",c:"Propagate structured error context: failure type, attempted query, partial results obtained"},
  {p:"Escalating based on sentiment analysis of the customer",c:"Use explicit escalation criteria with few-shot examples — sentiment doesn't correlate with complexity"},
  {p:"Attempting to investigate before escalating when the customer EXPLICITLY asks for a human",c:"Escalate immediately — no investigation first. Honor the explicit customer preference."},
  {p:"Using Message Batches API for blocking pre-merge checks",c:"Batch API (up to 24h) is for latency-tolerant workloads. Sync API for blocking workflows."},
  {p:"Assuming tool_use + JSON schema prevents all extraction errors",c:"It eliminates SYNTAX errors only. Add Pydantic/business-rule validation for SEMANTIC errors."},
  {p:"Placing team-shared instructions in ~/.claude/CLAUDE.md",c:"Team instructions go in ./CLAUDE.md or ./.claude/CLAUDE.md (project-level, version-controlled)"},
  {p:"Using the same Claude session that generated code to review it",c:"Use an independent instance without generation context to avoid confirmation bias"},
  {p:"Terminating the entire workflow when one subagent fails",c:"Continue with partial results and annotate the output with coverage gaps for that section"},
  {p:"Giving an agent 18+ tools for maximum flexibility",c:"Limit to 4-5 role-relevant tools. More tools = lower selection reliability."},
  {p:"Running claude in CI without the -p flag",c:"Always use -p (--print) in CI/CD — without it the job hangs waiting for interactive input"},
  {p:"Running claude -p in CI without --bare",c:"Use --bare to skip auto-discovery of local hooks/skills/plugins/CLAUDE.md — ensures reproducible CI runs regardless of local config"},
  {p:"Analyzing a 14-file PR in a single Claude Code pass",c:"Split: per-file local analysis passes + separate cross-file integration pass"},
  {p:"Generating tests in CI without providing existing test files as context",c:"Include existing test files so Claude avoids duplicating covered scenarios"},
  {p:"Using vague instructions like 'be conservative' to reduce CI false positives",c:"Define explicit categorical criteria: what to report (bugs, security) vs what to ignore (style, known local patterns)"},
  {p:"Repeating the same review comment on every new commit of a PR",c:"Include prior review findings in context; instruct Claude to report only new or unresolved issues"},
  {p:"Trusting a 97% aggregate accuracy metric to justify reducing human review",c:"Stratified sampling by document type and field is required — aggregate metrics mask segment-level failures"},
  {p:"Assuming Message Batch results arrive in the same order as the input requests",c:"Results can arrive in ANY order. Always use custom_id to match results to requests — never rely on position."},
  {p:"Downloading all batch results at once instead of streaming",c:"Stream results from results_url — batch results can be very large. Stream line by line (JSONL format)."},
  {p:"Retrying an 'errored' batch result without checking the error type",c:"invalid_request_error → fix the request before retrying. Server error → can retry directly. Check error type first."},
  {p:"Treating both timeout errors and '0 results' as equivalent failures",c:"Timeout = access failure requiring retry decision. '0 results' = valid empty result, no retry needed."},
  {p:"Allowing direct subagent-to-subagent communication bypassing the coordinator",c:"All communication flows through the coordinator for observability and consistent error handling"},
  {p:"Arbitrarily selecting one value when credible sources contradict each other",c:"Annotate both values with full source attribution; let coordinator or user decide how to reconcile"},
  {p:"Keeping a multi-step procedure in CLAUDE.md",c:"Move procedures to .claude/skills/ — CLAUDE.md is for facts Claude needs every session, not step-by-step workflows"},
  {p:"Using CLAUDE.md content for on-demand analysis tasks",c:"Use a skill with context: fork for on-demand tasks — skill body loads only when needed, preserving context budget"},
];

function Badge({d}){
  const dm=DOMAINS[d];
  return <span style={{fontSize:11,padding:"2px 8px",borderRadius:6,background:dm.bg,color:dm.text,fontWeight:500,flexShrink:0}}>{dm.label}</span>;
}

function Flashcards(){
  const [filt,setFilt]=useState("ALL");
  const [idx,setIdx]=useState(0);
  const [flip,setFlip]=useState(false);
  const [known,setKnown]=useState(new Set());
  const [rev,setRev]=useState(new Set());
  const cards=useMemo(()=>filt==="ALL"?CARDS:CARDS.filter(c=>c.d===filt),[filt]);
  const card=cards[idx%cards.length]||cards[0];
  const go=(dir, mark)=>{
    if(mark==="k")setKnown(s=>new Set([...s,card.id]));
    if(mark==="r")setRev(s=>new Set([...s,card.id]));
    setFlip(false);
    setTimeout(()=>setIdx(i=>(i+dir+cards.length)%cards.length),120);
  };
  return(
    <div>
      <div style={{display:"flex",gap:5,flexWrap:"wrap",marginBottom:12}}>
        <button onClick={()=>{setFilt("ALL");setIdx(0);setFlip(false);}} style={{fontSize:12,padding:"4px 10px",borderRadius:6,border:"0.5px solid var(--color-border-secondary)",background:filt==="ALL"?"var(--color-background-secondary)":"transparent",color:"var(--color-text-primary)",cursor:"pointer",fontWeight:filt==="ALL"?500:400}}>
          All ({CARDS.length})
        </button>
        {Object.keys(DOMAINS).map(dk=>{
          const cnt=CARDS.filter(c=>c.d===dk).length;
          return <button key={dk} onClick={()=>{setFilt(dk);setIdx(0);setFlip(false);}} style={{fontSize:12,padding:"4px 10px",borderRadius:6,border:"0.5px solid var(--color-border-secondary)",background:filt===dk?"var(--color-background-secondary)":"transparent",color:"var(--color-text-primary)",cursor:"pointer",fontWeight:filt===dk?500:400}}>
            {DOMAINS[dk].label} ({cnt})
          </button>;
        })}
      </div>
      <div style={{fontSize:12,color:"var(--color-text-secondary)",marginBottom:10}}>
        {idx%cards.length+1}/{cards.length} · <span style={{color:"#1D9E75"}}>{known.size} mastered</span> · <span style={{color:"#D85A30"}}>{rev.size} to review</span>
      </div>
      <div onClick={()=>setFlip(f=>!f)} style={{cursor:"pointer",minHeight:200,background:"var(--color-background-secondary)",border:"0.5px solid var(--color-border-tertiary)",borderRadius:12,padding:"20px 18px",display:"flex",flexDirection:"column",justifyContent:"center",gap:12,marginBottom:12,userSelect:"none"}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
          <Badge d={card.d}/>
          <span style={{fontSize:11,color:"var(--color-text-tertiary)"}}>{flip?"answer":"tap to reveal"}</span>
        </div>
        {!flip
          ?<p style={{fontSize:15,fontWeight:500,color:"var(--color-text-primary)",lineHeight:1.5,margin:0}}>{card.f}</p>
          :<p style={{fontSize:13,color:"var(--color-text-primary)",lineHeight:1.7,margin:0,whiteSpace:"pre-wrap"}}>{card.b}</p>
        }
      </div>
      {flip&&(
        <div style={{display:"flex",gap:8,marginBottom:8}}>
          <button onClick={()=>go(1,"r")} style={{flex:1,padding:"10px 0",fontSize:13,borderRadius:8,border:"0.5px solid #D85A30",color:"#993C1D",background:"#FAECE7",cursor:"pointer"}}>Review again</button>
          <button onClick={()=>go(1,"k")} style={{flex:1,padding:"10px 0",fontSize:13,borderRadius:8,border:"0.5px solid #1D9E75",color:"#0F6E56",background:"#E1F5EE",cursor:"pointer"}}>Got it</button>
        </div>
      )}
      <div style={{display:"flex",gap:8}}>
        <button onClick={()=>go(-1,null)} style={{flex:1,padding:"10px 0",fontSize:13,borderRadius:8,border:"0.5px solid var(--color-border-secondary)",color:"var(--color-text-secondary)",background:"transparent",cursor:"pointer"}}>← Previous</button>
        <button onClick={()=>go(1,null)} style={{flex:1,padding:"10px 0",fontSize:13,borderRadius:8,border:"0.5px solid var(--color-border-secondary)",color:"var(--color-text-secondary)",background:"transparent",cursor:"pointer"}}>Next →</button>
      </div>
      <button onClick={()=>{setIdx(0);setFlip(false);setKnown(new Set());setRev(new Set());}} style={{marginTop:10,fontSize:12,color:"var(--color-text-tertiary)",background:"none",border:"none",cursor:"pointer",padding:0}}>Reset deck</button>
    </div>
  );
}

function Quiz(){
  const [qi,setQi]=useState(0);
  const [sel,setSel]=useState(null);
  const [score,setScore]=useState(0);
  const [done,setDone]=useState(false);
  const [ans,setAns]=useState([]);
  const [shuf]=useState(()=>[...QUIZ].sort(()=>Math.random()-.5));
  const q=shuf[qi];
  const choose=(i)=>{
    if(sel!==null)return;
    setSel(i);
    if(i===q.correct)setScore(s=>s+1);
    setAns(a=>[...a,{q:q.q,chosen:i,correct:q.correct,ok:i===q.correct,explain:q.explain,opts:q.opts}]);
  };
  const next=()=>{ if(qi+1>=shuf.length){setDone(true);return;} setSel(null);setQi(i=>i+1); };
  const reset=()=>{setQi(0);setSel(null);setScore(0);setDone(false);setAns([]);};
  if(done){
    const pct=Math.round((score/shuf.length)*100);
    return(
      <div>
        <div style={{textAlign:"center",padding:"20px 0"}}>
          <div style={{fontSize:36,fontWeight:500,color:pct>=72?"#1D9E75":"#D85A30"}}>{pct}%</div>
          <div style={{fontSize:14,color:"var(--color-text-secondary)",marginTop:4}}>{score} of {shuf.length} correct</div>
          <div style={{fontSize:13,marginTop:8,color:pct>=72?"#0F6E56":"#993C1D"}}>
            {pct>=90?"Excellent — ready for the exam":pct>=72?"On track — reinforce the ones you missed":"Keep studying — review the key concepts"}
          </div>
        </div>
        <div style={{borderTop:"0.5px solid var(--color-border-tertiary)",paddingTop:14,marginBottom:14}}>
          <div style={{fontSize:13,fontWeight:500,marginBottom:10}}>Answer review</div>
          {ans.map((a,i)=>(
            <div key={i} style={{marginBottom:10,padding:12,borderRadius:8,border:`0.5px solid ${a.ok?"#1D9E75":"#D85A30"}`,background:a.ok?"#E1F5EE":"#FAECE7"}}>
              <div style={{fontSize:12,fontWeight:500,color:a.ok?"#0F6E56":"#993C1D",marginBottom:5}}>{a.ok?"Correct":"Incorrect"} — Q{i+1}</div>
              <div style={{fontSize:13,color:"var(--color-text-primary)",marginBottom:5,lineHeight:1.5}}>{a.q}</div>
              {!a.ok&&<><div style={{fontSize:12,color:"#712B13"}}>Your answer: {a.opts[a.chosen]}</div><div style={{fontSize:12,color:"#085041",marginTop:3}}>Correct: {a.opts[a.correct]}</div></>}
              <div style={{fontSize:12,color:"var(--color-text-secondary)",marginTop:8,lineHeight:1.6}}>{a.explain}</div>
            </div>
          ))}
        </div>
        <button onClick={reset} style={{width:"100%",padding:"10px 0",fontSize:13,borderRadius:8,border:"0.5px solid var(--color-border-secondary)",cursor:"pointer",background:"transparent",color:"var(--color-text-primary)"}}>Try again</button>
      </div>
    );
  }
  return(
    <div>
      <div style={{display:"flex",justifyContent:"space-between",fontSize:12,color:"var(--color-text-secondary)",marginBottom:10}}>
        <span>Q {qi+1} / {shuf.length}</span><span>{score} correct</span>
      </div>
      <div style={{height:4,background:"var(--color-background-secondary)",borderRadius:2,marginBottom:16}}>
        <div style={{height:"100%",width:`${(qi/shuf.length)*100}%`,background:"#1D9E75",borderRadius:2,transition:"width .3s"}}/>
      </div>
      <div style={{marginBottom:10}}><Badge d={q.d}/></div>
      <p style={{fontSize:15,fontWeight:500,color:"var(--color-text-primary)",lineHeight:1.6,marginBottom:18}}>{q.q}</p>
      <div style={{display:"flex",flexDirection:"column",gap:8,marginBottom:14}}>
        {q.opts.map((opt,i)=>{
          let bg="transparent",border="0.5px solid var(--color-border-tertiary)",color="var(--color-text-primary)";
          if(sel!==null){
            if(i===q.correct){bg="#E1F5EE";border="0.5px solid #1D9E75";color="#085041";}
            else if(i===sel){bg="#FAECE7";border="0.5px solid #D85A30";color="#712B13";}
          }
          return <button key={i} onClick={()=>choose(i)} style={{textAlign:"left",padding:"11px 13px",borderRadius:8,border,background:bg,color,fontSize:13,cursor:sel===null?"pointer":"default",lineHeight:1.5}}>
            <span style={{fontWeight:500,marginRight:8}}>{String.fromCharCode(65+i)}.</span>{opt}
          </button>;
        })}
      </div>
      {sel!==null&&(
        <div>
          <div style={{padding:12,borderRadius:8,background:"var(--color-background-secondary)",border:"0.5px solid var(--color-border-tertiary)",fontSize:13,color:"var(--color-text-secondary)",lineHeight:1.6,marginBottom:10}}>{q.explain}</div>
          <button onClick={next} style={{width:"100%",padding:"10px 0",fontSize:13,borderRadius:8,border:"0.5px solid var(--color-border-secondary)",cursor:"pointer",background:"var(--color-background-secondary)",color:"var(--color-text-primary)",fontWeight:500}}>
            {qi+1>=shuf.length?"See results":"Next question"}
          </button>
        </div>
      )}
    </div>
  );
}

function AntiPatterns(){
  const [rev,setRev]=useState(new Set());
  const toggle=(i)=>setRev(s=>{const n=new Set(s);n.has(i)?n.delete(i):n.add(i);return n;});
  const all=rev.size===ANTI.length;
  return(
    <div>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12}}>
        <span style={{fontSize:13,color:"var(--color-text-secondary)"}}>Tap each anti-pattern to reveal the correct approach.</span>
        <button onClick={()=>all?setRev(new Set()):setRev(new Set(ANTI.map((_,i)=>i)))} style={{fontSize:12,padding:"4px 10px",borderRadius:6,border:"0.5px solid var(--color-border-secondary)",background:"transparent",color:"var(--color-text-secondary)",cursor:"pointer"}}>
          {all?"Collapse all":"Reveal all"}
        </button>
      </div>
      {ANTI.map((a,i)=>(
        <div key={i} onClick={()=>toggle(i)} style={{marginBottom:8,borderRadius:8,border:"0.5px solid var(--color-border-tertiary)",overflow:"hidden",cursor:"pointer"}}>
          <div style={{padding:"11px 14px",display:"flex",gap:10,alignItems:"flex-start",background:"#FAECE7"}}>
            <span style={{fontSize:13,color:"#712B13",lineHeight:1.5}}><span style={{fontWeight:500}}>Anti-pattern:</span> {a.p}</span>
            <span style={{color:"#993C1D",fontSize:16,flexShrink:0,marginLeft:"auto"}}>{rev.has(i)?"−":"+"}</span>
          </div>
          {rev.has(i)&&<div style={{padding:"11px 14px",background:"#E1F5EE",borderTop:"0.5px solid #5DCAA5",fontSize:13,color:"#085041",lineHeight:1.6}}>
            <span style={{fontWeight:500}}>Correct: </span>{a.c}
          </div>}
        </div>
      ))}
    </div>
  );
}

export default function App(){
  const [tab,setTab]=useState("flash");
  const TABS=[
    {id:"flash",label:`Flashcards (${CARDS.length})`},
    {id:"quiz",label:`Practice Quiz (${QUIZ.length} questions)`},
    {id:"anti",label:`Anti-patterns (${ANTI.length})`},
  ];
  return(
    <div style={{fontFamily:"var(--font-sans)",maxWidth:700,margin:"0 auto"}}>
      <h2 className="sr-only">Study material — Claude Certified Architect Foundations</h2>
      <div style={{padding:"16px 16px 0"}}>
        <div style={{fontSize:18,fontWeight:500,color:"var(--color-text-primary)",marginBottom:2}}>Study material</div>
        <div style={{fontSize:13,color:"var(--color-text-secondary)",marginBottom:14}}>{CARDS.length} flashcards · {QUIZ.length} exam-style questions · {ANTI.length} anti-patterns · verified against live docs</div>
        <div style={{display:"flex",borderBottom:"0.5px solid var(--color-border-tertiary)",marginBottom:18,gap:0,overflowX:"auto"}}>
          {TABS.map(t=>(
            <button key={t.id} onClick={()=>setTab(t.id)} style={{padding:"8px 14px",fontSize:13,background:"none",border:"none",borderBottom:tab===t.id?"2px solid var(--color-text-primary)":"2px solid transparent",color:tab===t.id?"var(--color-text-primary)":"var(--color-text-secondary)",fontWeight:tab===t.id?500:400,cursor:"pointer",whiteSpace:"nowrap"}}>
              {t.label}
            </button>
          ))}
        </div>
      </div>
      <div style={{padding:"0 16px 24px"}}>
        {tab==="flash"&&<Flashcards/>}
        {tab==="quiz"&&<Quiz/>}
        {tab==="anti"&&<AntiPatterns/>}
      </div>
    </div>
  );
}