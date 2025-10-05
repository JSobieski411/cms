# Minimal interactive Cognitive Macro System prototype
# This is a runnable, lightweight prototype you can experiment with locally.
# It supports:
# - defining macros via /py: define_macro("/name", "python expression")
# - executing macros with /name "input"
# - system-wide split mode (/splt and /spltoff)
# - per-invocation split via /splt "text"
# - continuing AI-stream after user feedback with continue_ai(feedback)
# - /list and /reflectSession commands
#
# Note: This is a prototype interpreter for demonstration. It executes user-provided
# python expressions for macro bodies in a restricted local scope for safety.
# Use cautiously if running untrusted code.
from typing import Callable, Dict, List, Any, Optional
import re
import textwrap
import uuid
import datetime
import pprint

class CognitiveInterpreter:
    def __init__(self):
        self.macros: Dict[str, Callable[[str], str]] = {}
        self.system_splt: bool = False
        self.pending_ai: Optional[dict] = None  # holds pending AI-stream when in split
        self.session_log: List[dict] = []  # list of events (timestamped)
        # register builtins
        self.register_builtin_macros()

    def log(self, entry: dict):
        entry['ts'] = datetime.datetime.utcnow().isoformat()
        self.session_log.append(entry)

    def register_builtin_macros(self):
        # Basic example macros - replace or extend as needed
        self.macros['/normal'] = lambda text: f"[Normal] {text}"
        self.macros['/distort'] = lambda text: f"[Distort] Exaggerate/invert/simplify -> {text}"
        self.macros['/critique'] = lambda text: f"[Critique] Weaknesses and risks -> {text}"
        self.macros['/map'] = lambda text: f"[Map] Elements and relationships -> {text}"
        self.macros['/reflect'] = lambda text: f"[Reflect] Quick reflection on: {text}"
        # /reflectSession handled separately

    def define_macro(self, name: str, expr: str):
        """
        Define a macro named like '/foo' where expr is a python expression
        using 'text' as the input variable. Example expr: 'lambda text: text.upper()'
        """
        if not name.startswith('/') or not re.match(r'^/[A-Za-z0-9_]+$', name):
            return f"Invalid macro name '{name}'. Must start with / and be alphanumeric/underscore."
        # Very small sandbox: evaluate the expr in a restricted locals dict.
        try:
            local_vars = {}
            compiled = eval(expr, {"__builtins__": {}}, local_vars)
            if not callable(compiled):
                return "Provided expression did not evaluate to a callable."
            self.macros[name] = compiled
            self.log({"type":"define_macro", "macro":name, "expr":expr})
            return f"Defined macro {name}."
        except Exception as e:
            return f"Error defining macro: {e}"

    def list_macros(self):
        keys = sorted(self.macros.keys())
        self.log({"type":"list_macros", "count": len(keys)})
        return keys

    def activate_splt(self):
        self.system_splt = True
        self.log({"type":"activate_splt"})
        return "System-wide split mode engaged. Use /spltoff to disable."

    def deactivate_splt(self):
        self.system_splt = False
        self.log({"type":"deactivate_splt"})
        return "System-wide split mode disengaged."

    def _user_stream(self, text: str) -> str:
        # Heuristic rendering of user-stream: emphasize intuition, values, practical notes.
        lines = [
            "[User-Stream] Human-first sensemaking:",
            "- Lived experience & emotional resonance",
            f"- Raw prompt: {text[:400]}"
        ]
        return "\n".join(lines)

    def _ai_stream(self, text: str, user_feedback: Optional[str]=None) -> str:
        # Heuristic AI analysis: structural suggestions, risks, next steps.
        fb_note = f"\n- Integrated user feedback: {user_feedback}" if user_feedback else ""
        lines = [
            "[AI-Stream] Structural / analytical output:",
            f"- Analysis based on: {text[:400]}{fb_note}",
            "- Suggested concrete actions: 1) Prototype 2) Local pilot 3) Define KPIs"
        ]
        return "\n".join(lines)

    def process_input(self, raw: str) -> str:
        """
        Main entrypoint. Parses the raw input and handles:
        - /py: definitions ending with 'end' on same string or multiline (we accept single-line here)
        - /splt (system toggle or single invocation with argument)
        - /spltoff
        - /list
        - /reflectSession
        - /<macro> "text" invocations
        - default normal processing
        """
        raw = raw.strip()
        # Macro definition: starts with /py:
        if raw.startswith('/py:'):
            body = raw[len('/py:'):].strip()
            # allow single-line define_macro calls; pattern: define_macro("/name", <expr>)
            m = re.match(r'define_macro\(\s*"([^"]+)"\s*,\s*(.+)\s*\)\s*', body)
            if m:
                name = m.group(1)
                expr = m.group(2)
                res = self.define_macro(name, expr)
                return res
            else:
                return "Invalid /py: define_macro syntax. Use: /py: define_macro(\"/name\", lambda text: ...)"

        # Commands without arguments
        if raw == '/splt':
            return self.activate_splt()
        if raw == '/spltoff':
            return self.deactivate_splt()
        if raw == '/list':
            return "Macros: " + ", ".join(self.list_macros())
        if raw == '/reflectSession':
            return self.reflect_session()

        # If system_splt active, treat all inputs as split processing
        if self.system_splt:
            # If input is a macro invocation like /macro "text", still do user-stream first
            macro_inv = re.match(r'(/[\w_]+)(?:\s+"(.+)")?$', raw)
            if macro_inv:
                macro_name, arg = macro_inv.groups()
                input_text = arg or ""
                user_out = self._user_stream(input_text or macro_name)
                # store pending AI stream to be consumed by continue_ai()
                self.pending_ai = {
                    "id": str(uuid.uuid4()),
                    "macro": macro_name if macro_name in self.macros else None,
                    "raw": raw,
                    "input_text": input_text,
                    "user_out": user_out,
                    "timestamp": datetime.datetime.utcnow().isoformat()
                }
                self.log({"type":"splt_user", "pending_id": self.pending_ai["id"], "raw": raw})
                return user_out + "\n\n-- (system paused awaiting user feedback; call continue_ai(feedback) ) --"
            else:
                # Normal textual input under split mode
                user_out = self._user_stream(raw)
                self.pending_ai = {
                    "id": str(uuid.uuid4()),
                    "macro": None,
                    "raw": raw,
                    "input_text": raw,
                    "user_out": user_out,
                    "timestamp": datetime.datetime.utcnow().isoformat()
                }
                self.log({"type":"splt_user", "pending_id": self.pending_ai["id"], "raw": raw})
                return user_out + "\n\n-- (system paused awaiting user feedback; call continue_ai(feedback) ) --"

        # Not in split system mode: support single-invocation /splt "text"
        one_shot_splt = re.match(r'/splt\s+"(.+)"$', raw)
        if one_shot_splt:
            text = one_shot_splt.group(1)
            user_out = self._user_stream(text)
            # store pending_ai as above
            self.pending_ai = {
                "id": str(uuid.uuid4()),
                "macro": None,
                "raw": raw,
                "input_text": text,
                "user_out": user_out,
                "timestamp": datetime.datetime.utcnow().isoformat()
            }
            self.log({"type":"splt_user_once", "pending_id": self.pending_ai["id"], "raw": raw})
            return user_out + "\n\n-- (invoke continue_ai(feedback) to continue) --"

        # Macro invocation: /macro "text"
        m = re.match(r'(/[\w_]+)\s*"(.+)"$', raw)
        if m:
            name, text = m.groups()
            if name in self.macros:
                # call macro directly (no split)
                try:
                    out = self.macros[name](text)
                except Exception as e:
                    out = f"Error executing macro {name}: {e}"
                self.log({"type":"macro_exec", "macro":name, "input":text, "output":out})
                return out
            else:
                return f"Macro {name} not defined. Use /py: define_macro(\"{name}\", lambda text: ...) to define."
        # Default normal processing
        self.log({"type":"normal_input", "input":raw})
        return "[Normal] " + raw

    def continue_ai(self, user_feedback: str = "") -> str:
        """
        Continue pending AI-stream using the stored pending_ai data and user feedback.
        If a macro name was present and defined, call that macro as part of AI processing.
        """
        if not self.pending_ai:
            return "No pending AI-stream. Nothing to continue."
        pid = self.pending_ai["id"]
        input_text = self.pending_ai["input_text"]
        macro_name = self.pending_ai["macro"]

        # heuristics for user-stream effectiveness
        feedback_len = len(user_feedback.strip())
        if feedback_len == 0:
            influence = "Low"
        elif feedback_len < 30:
            influence = "Medium"
        else:
            influence = "High"

        ai_result_parts = []
        # If macro exists, call it (macro receives original input + feedback note)
        if macro_name and macro_name in self.macros:
            try:
                ai_macro_out = self.macros[macro_name](input_text + " | user_feedback: " + user_feedback)
                ai_result_parts.append(f"[Macro {macro_name} output]\n{ai_macro_out}")
            except Exception as e:
                ai_result_parts.append(f"[Macro {macro_name} error] {e}")
        # generic AI stream
        ai_stream = self._ai_stream(input_text, user_feedback)
        ai_result_parts.append(ai_stream)
        ai_full = "\n\n".join(ai_result_parts)

        # Log AI execution and a simple influence score
        self.log({
            "type":"splt_ai_executed",
            "pending_id": pid,
            "input_text": input_text,
            "user_feedback": user_feedback,
            "influence_estimate": influence,
            "ai_output": ai_full
        })

        # clear pending
        self.pending_ai = None
        return f"[Continue AI] Influence estimate: {influence}\n\n{ai_full}"

    def reflect_session(self) -> str:
        """
        Produce a session-level reflection including counts, patterns,
        and a simple aggregated User-Stream effectiveness summary.
        """
        total = len(self.session_log)
        macros_exec = [e for e in self.session_log if e['type'] in ('macro_exec','splt_ai_executed')]
        splt_users = [e for e in self.session_log if e['type'].startswith('splt_user')]
        # derive simple influence distribution
        influences = [e.get('influence_estimate') for e in self.session_log if e.get('influence_estimate')]
        inf_counts = {"High":0,"Medium":0,"Low":0}
        for v in influences:
            if v in inf_counts:
                inf_counts[v]+=1
        # Frequent macros
        macro_names = [e.get('macro') for e in self.session_log if e.get('macro')]
        from collections import Counter
        top_macros = Counter(macro_names).most_common(5)
        # session summary text
        lines = [
            "[ReflectSession] Analysis",
            f"- Total events: {total}",
            f"- Macro executions (incl. AI continuations): {len(macros_exec)}",
            f"- Split user events: {len(splt_users)}",
            f"- Influence distribution (AI continuations counted): {inf_counts}",
            f"- Top macros used: {top_macros}",
            "",
            "Recommendations:",
            "- Use detailed user feedback during split pauses to increase AI relevance.",
            "- Define common pipelines for repeated workflows.",
            "- Enable automatic micro-reflections after pipelines to gather quick metrics."
        ]
        return "\n".join(lines)

# Instantiate interpreter and show demo usage
interp = CognitiveInterpreter()

demo_steps = []

demo_steps.append(("define_macro", interp.process_input('/py: define_macro("/riskAnalysis", lambda text: "[RiskAnalysis] " + text.upper())')))
demo_steps.append(("list", interp.process_input('/list')))
demo_steps.append(("activate_splt", interp.process_input('/splt')))
demo_steps.append(("splt_input", interp.process_input('/splt "Idea: Launch local reverse trike community program"')))
# simulate user continuing AI with feedback
demo_continue = interp.continue_ai("Focus on affordability, local repair training, and simple battery swaps.")
demo_steps.append(("continue_ai", demo_continue))
# run a direct macro invocation (outside split)
demo_steps.append(("macro_exec", interp.process_input('/riskAnalysis "city pilot plan"')))
# call reflectSession
demo_steps.append(("reflectSession", interp.process_input('/reflectSession')))

pp = pprint.PrettyPrinter(indent=2)
print("=== Demo Run Outputs ===\n")
for name, out in demo_steps:
    print(f"--- {name} ---")
    print(out)
    print()

# expose interp for further interactive use in this notebook environment
interp  # the object is returned so you can call methods programmatically if desired
