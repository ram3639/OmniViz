"""
viz-sdk/python/viz.py
─────────────────────
OmniViz visualization micro-SDK for Python.
Emits structured [VIZ_FRAME]{...} JSON lines to stdout that the
Rust viz_parser captures and forwards to the React canvas engines.

Usage:
    from viz import viz
    viz.swap(arr, i, j)        # Linear engine: animate array swap
    viz.visit(node_id)         # Graph engine: highlight visited node
    viz.highlight(idx, weight) # NLP engine: glow token
    viz.plot(x, y, label)     # Plot engine: add scatter point
"""

import json
import sys

# Global step counter
_step_counter = 0


def _emit(action: str, engine: str, **payload):
    """Emit a [VIZ_FRAME] event to stdout for the OmniViz canvas renderer."""
    global _step_counter
    frame = {
        "step": _step_counter,
        "line": sys._getframe(2).f_lineno if sys._getframe(2) else 0,
        "engine": engine,
        "action": action,
        "payload": payload,
    }
    _step_counter += 1
    print(f"[VIZ_FRAME]{json.dumps(frame)}", flush=True)


# ═══════════════════════════════════════════
# Linear Engine Actions (arrays, stacks, queues, linked lists)
# ═══════════════════════════════════════════

def swap(arr: list, i: int, j: int):
    """Swap two elements in an array and emit a swap animation frame."""
    arr[i], arr[j] = arr[j], arr[i]
    _emit("swap", "linear", indices=[i, j], values=list(arr))


def insert(arr: list, index: int, value):
    """Insert a value at index and emit an insert animation frame."""
    arr.insert(index, value)
    _emit("insert", "linear", index=index, value=value, values=list(arr))


def remove(arr: list, index: int):
    """Remove element at index and emit a remove animation frame."""
    removed = arr.pop(index)
    _emit("remove", "linear", index=index, removed=removed, values=list(arr))


def highlight_cells(indices: list, color: str = "accent"):
    """Highlight specific array cells."""
    _emit("highlight", "linear", indices=indices, color=color)


def push(stack: list, value):
    """Push value onto stack and emit a push frame."""
    stack.append(value)
    _emit("push", "linear", value=value, values=list(stack))


def pop(stack: list):
    """Pop from stack and emit a pop frame."""
    value = stack.pop()
    _emit("pop", "linear", value=value, values=list(stack))
    return value


def pointer(from_id, to_id, label: str = ""):
    """Draw/update a pointer arrow between two nodes."""
    _emit("pointer", "linear", **{"from": from_id, "to": to_id, "label": label})


# ═══════════════════════════════════════════
# Graph/Tree Engine Actions
# ═══════════════════════════════════════════

def visit(node_id, color: str = "visited"):
    """Mark a graph/tree node as visited."""
    _emit("visit", "graph", node_id=node_id, color=color)


def add_edge(from_id, to_id, weight=None):
    """Add an edge between two nodes."""
    _emit("add_edge", "graph", **{"from": from_id, "to": to_id, "weight": weight})


def highlight_path(node_ids: list):
    """Highlight a path through the graph."""
    _emit("highlight_path", "graph", path=node_ids)


# ═══════════════════════════════════════════
# NLP Engine Actions
# ═══════════════════════════════════════════

def tokenize(tokens: list):
    """Display a sequence of tokens as chips."""
    _emit("tokenize", "nlp", tokens=tokens)


def merge_tokens(pair_indices: tuple, result: str):
    """Animate BPE pair merge."""
    _emit("merge", "nlp", pair_indices=list(pair_indices), result=result)


def highlight(token_idx: int, weight: float = 1.0):
    """Glow a token proportional to weight."""
    _emit("highlight", "nlp", token_idx=token_idx, weight=weight)


def attention(from_idx: int, to_idx: int, weight: float):
    """Draw attention beam between tokens."""
    _emit("attention", "nlp", **{"from": from_idx, "to": to_idx, "weight": weight})


# ═══════════════════════════════════════════
# Plot/Neural Engine Actions
# ═══════════════════════════════════════════

def plot(x: float, y: float, label: str = ""):
    """Add a point to the scatter plot."""
    _emit("plot", "plot", x=x, y=y, label=label)


def loss(epoch: int, value: float):
    """Append a point to the loss curve."""
    _emit("loss", "plot", epoch=epoch, value=value)


def gradient_step(x: float, y: float, grad: float = 0.0):
    """Animate gradient descent step on the surface."""
    _emit("gradient_step", "plot", x=x, y=y, grad=grad)


def set_param(name: str, value):
    """Update a live parameter display."""
    _emit("set_param", "plot", name=name, value=value)


# ═══════════════════════════════════════════
# Convenience: reset step counter
# ═══════════════════════════════════════════

def reset():
    """Reset the global step counter to 0."""
    global _step_counter
    _step_counter = 0
