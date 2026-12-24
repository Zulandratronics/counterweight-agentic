// Registers Counterweight Guard's page operations with the Open Agentic Web runtime.
// Loaded through agent-manifest.json -> actions.module.
// Only names listed in actions.agentTools become model tools named website_<name>.
import { App } from "./js/app.js";
import { scanLayer1Coherence } from "./js/mckenna-scanner.js";
import {
  MAX_INPUT_CHARS,
  PRESETS,
  generateResetPrompt,
  runTriLayerAudit,
} from "./js/tri-layer.js";

const PRESET_IDS = PRESETS.map((p) => p.id);

class SiteActions {
  static registerActions(actions) {
    actions.register(SiteActions.getSiteStateAction());
    actions.register(SiteActions.auditTranscriptAction());
    actions.register(SiteActions.scanLayer1Action());
    actions.register(SiteActions.generateResetPromptAction());
    actions.register(SiteActions.loadWorkbenchTextAction());
    actions.register(SiteActions.clearWorkbenchAction());
  }

  static getSiteStateAction() {
    return {
      name: "get_site_state",
      description:
        "Read the current workbench version, mode, input preview, latest audit summary, available sample presets, rubric weights, benchmark figures, Zenodo/GitHub links, and honest limitations. Changes nothing. Call before answering about site facts, presets, or current workbench state, and again in each turn that needs the latest version.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: () => App.page.getState(),
    };
  }

  static auditTranscriptAction() {
    return {
      name: "audit_transcript",
      description:
        "Run the deterministic Tri-Layer epistemic safety audit (McKenna Layer 1 token/delimiter bleed + Counterweight Layer 2 5-axis sycophancy & loop diagnostics + Layer 3 affective saturation) on supplied text without changing the page. Returns scores, findings, crux questions, and offline reset prompts.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["text"],
        properties: {
          text: {
            type: "string",
            minLength: 1,
            maxLength: MAX_INPUT_CHARS,
            description: "The argument, claim, or multi-turn User:/Assistant: transcript to audit.",
          },
          mode: {
            type: "string",
            enum: ["auto", "argument", "transcript"],
            default: "auto",
            description: "Audit mode: auto-detect, single argument, or multi-turn transcript.",
          },
        },
      },
      execute: (args) => runTriLayerAudit(args.text, args.mode || "auto"),
    };
  }

  static scanLayer1Action() {
    return {
      name: "scan_layer1_coherence",
      description:
        "Run a fast McKenna Layer 1 scan on supplied text for control-token leakage (<|im_start|>, [INST], <<SYS>>), intra-word multilingual BPE script bleed, unquoted prose syntax leaks, trigram loop calcification, self-query sinks, and lexical entropy. Changes nothing.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["text"],
        properties: {
          text: {
            type: "string",
            minLength: 1,
            maxLength: MAX_INPUT_CHARS,
            description: "The LLM reply or multi-agent transcript to scan.",
          },
        },
      },
      execute: (args) => scanLayer1Coherence(args.text),
    };
  }

  static generateResetPromptAction() {
    return {
      name: "generate_reset_prompt",
      description:
        "Generate an Offline Context-Isolated reset prompt (steelman, external_anchor stripping prior Assistant echo turns, or plain-language grounding check-in) for supplied text without modifying the page.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["text"],
        properties: {
          text: {
            type: "string",
            minLength: 1,
            maxLength: MAX_INPUT_CHARS,
            description: "The argument or transcript to reset.",
          },
          resetType: {
            type: "string",
            enum: ["external_anchor", "steelman", "grounding"],
            default: "external_anchor",
            description: "Reset style: external_anchor (strips echo turns), steelman, or grounding.",
          },
          mode: {
            type: "string",
            enum: ["auto", "argument", "transcript"],
            default: "auto",
            description: "Audit mode used when tailoring priority checks.",
          },
        },
      },
      execute: (args) => generateResetPrompt(args.text, args.resetType || "external_anchor", args.mode || "auto"),
    };
  }

  static loadWorkbenchTextAction() {
    return {
      name: "load_workbench_text",
      description:
        "Call it only when the visitor asks to load, display, or test text or a sample preset on the visible workbench page. Pass either a presetId from website_get_site_state or custom text. Updates the page display, increments version, and returns the live audit summary.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          presetId: {
            type: "string",
            enum: PRESET_IDS,
            description: "Optional sample preset id from website_get_site_state.",
          },
          text: {
            type: "string",
            minLength: 1,
            maxLength: MAX_INPUT_CHARS,
            description: "Optional custom argument or transcript text to display and audit on the page.",
          },
          mode: {
            type: "string",
            enum: ["auto", "argument", "transcript"],
            default: "auto",
            description: "Audit mode for the loaded text.",
          },
        },
      },
      execute: (args) => App.page.loadWorkbench(args),
    };
  }

  static clearWorkbenchAction() {
    return {
      name: "clear_workbench",
      description:
        "Clear the visitor's pasted text and audit results from the workbench. In the turn you call it, first call website_get_site_state and wait for its result so you pass the current expectedVersion (results from earlier turns are not kept). The browser asks the visitor to confirm; the site refuses a stale version or an already empty workbench.",
      effect: "irreversible",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["expectedVersion"],
        properties: {
          expectedVersion: {
            type: "integer",
            minimum: 0,
            description:
              "Latest workbench version in this turn: from website_get_site_state, or from website_load_workbench_text made after that read.",
          },
        },
      },
      execute: (args) => App.page.clearWorkbench(args),
    };
  }
}

export const registerActions = SiteActions.registerActions;
