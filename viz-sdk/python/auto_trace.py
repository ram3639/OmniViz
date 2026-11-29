"""
viz-sdk/python/auto_trace.py
────────────────────────────
Automatic tracing utility for OmniViz.

Uses sys.settrace() to automatically detect list mutations (append, pop,
insert, sort, reverse, __setitem__, __delitem__) in student code and emit
[VIZ_FRAME] JSON events to stdout without requiring manual viz.* calls.

Usage:
    import auto_trace
    auto_trace.start()
    # ... student code that mutates lists ...
    auto_trace.stop()

Or wrap an entire script:
    auto_trace.run_file("student_code.py")

Caps at MAX_FRAMES (5000) to prevent runaway output.
"""

import sys
import json
import copy
from typing import Any

# ── Configuration ──
MAX_FRAMES = 5000
_frame_count = 0
_original_tracer = None
_watched_lists: dict[int, tuple[str, list]] = {}  # id -> (name, snapshot)
_active = False


def _emit_frame(action: str, name: str, data: list, extras: dict | None = None) -> None:
    """Print a [VIZ_FRAME] JSON event to stdout."""
    global _frame_count
    if _frame_count >= MAX_FRAMES:
        return

    frame: dict[str, Any] = {
        "engine": "linear",
        "type": action,
        "label": name,
        "cells": [{"value": v, "state": "default"} for v in data],
        "caption": f"{name}: {action}",
    }

    if extras:
        # Merge highlight info
        if "indices" in extras:
            for idx in extras["indices"]:
                if 0 <= idx < len(frame["cells"]):
                    frame["cells"][idx]["state"] = "active"
        if "caption" in extras:
            frame["caption"] = extras["caption"]

    print(f"[VIZ_FRAME]{json.dumps(frame)}")
    _frame_count += 1


class _TrackedList(list):
    """
    A list subclass that emits VIZ_FRAME events on mutations.
    Wraps a student's list transparently.
    """

    def __init__(self, *args: Any, name: str = "list", **kwargs: Any):
        super().__init__(*args, **kwargs)
        self._viz_name = name

    def append(self, item: Any) -> None:
        super().append(item)
        _emit_frame("append", self._viz_name, list(self),
                     {"indices": [len(self) - 1],
                      "caption": f"{self._viz_name}.append({item!r})"})

    def insert(self, index: int, item: Any) -> None:
        super().insert(index, item)
        _emit_frame("insert", self._viz_name, list(self),
                     {"indices": [index],
                      "caption": f"{self._viz_name}.insert({index}, {item!r})"})

    def pop(self, index: int = -1) -> Any:
        actual_idx = index if index >= 0 else len(self) + index
        val = super().pop(index)
        _emit_frame("pop", self._viz_name, list(self),
                     {"caption": f"{self._viz_name}.pop({index}) → {val!r}"})
        return val

    def remove(self, value: Any) -> None:
        try:
            idx = self.index(value)
        except ValueError:
            raise
        super().remove(value)
        _emit_frame("remove", self._viz_name, list(self),
                     {"caption": f"{self._viz_name}.remove({value!r}) at index {idx}"})

    def sort(self, **kwargs: Any) -> None:
        super().sort(**kwargs)
        _emit_frame("sort", self._viz_name, list(self),
                     {"caption": f"{self._viz_name}.sort()"})

    def reverse(self) -> None:
        super().reverse()
        _emit_frame("reverse", self._viz_name, list(self),
                     {"caption": f"{self._viz_name}.reverse()"})

    def extend(self, iterable: Any) -> None:
        old_len = len(self)
        super().extend(iterable)
        new_indices = list(range(old_len, len(self)))
        _emit_frame("extend", self._viz_name, list(self),
                     {"indices": new_indices,
                      "caption": f"{self._viz_name}.extend(...) added {len(new_indices)} items"})

    def __setitem__(self, key: Any, value: Any) -> None:
        super().__setitem__(key, value)
        indices = [key] if isinstance(key, int) else []
        _emit_frame("setitem", self._viz_name, list(self),
                     {"indices": indices,
                      "caption": f"{self._viz_name}[{key!r}] = {value!r}"})

    def __delitem__(self, key: Any) -> None:
        super().__delitem__(key)
        _emit_frame("delitem", self._viz_name, list(self),
                     {"caption": f"del {self._viz_name}[{key!r}]"})


def _trace_callback(frame: Any, event: str, arg: Any) -> Any:
    """
    sys.settrace callback that watches for list assignments in local variables.
    On 'line' events, checks if any local list variable has changed and
    wraps new lists with _TrackedList.
    """
    global _frame_count

    if _frame_count >= MAX_FRAMES:
        return None

    if event == 'call':
        return _trace_callback

    if event == 'line':
        # Check local variables for new or changed lists
        local_vars = frame.f_locals
        for name, value in local_vars.items():
            if name.startswith('_') or name == 'self':
                continue
            if isinstance(value, list) and not isinstance(value, _TrackedList):
                # Wrap the list with tracking
                tracked = _TrackedList(value, name=name)
                frame.f_locals[name] = tracked
                # Note: f_locals assignment doesn't always persist in CPython
                # but it works for most simple cases
                _emit_frame("init", name, list(tracked),
                             {"caption": f"{name} = {list(tracked)!r}"})

    return _trace_callback


def start() -> None:
    """Start automatic list mutation tracing."""
    global _active, _original_tracer, _frame_count
    if _active:
        return
    _active = True
    _frame_count = 0
    _original_tracer = sys.gettrace()
    sys.settrace(_trace_callback)


def stop() -> None:
    """Stop automatic tracing and restore previous tracer."""
    global _active, _original_tracer
    if not _active:
        return
    _active = False
    sys.settrace(_original_tracer)
    _original_tracer = None


def run_file(filepath: str) -> None:
    """
    Run a Python file with automatic list tracing enabled.
    Used by the OmniViz sandbox to auto-trace student code.
    """
    start()
    try:
        with open(filepath, 'r', encoding='utf-8') as f:
            code = f.read()
        exec(compile(code, filepath, 'exec'), {'__name__': '__main__'})
    finally:
        stop()


def run_code(source: str) -> None:
    """
    Run Python source code string with automatic list tracing.
    """
    start()
    try:
        exec(compile(source, '<student_code>', 'exec'), {'__name__': '__main__'})
    finally:
        stop()


if __name__ == '__main__':
    # CLI: python auto_trace.py <script.py>
    if len(sys.argv) > 1:
        run_file(sys.argv[1])
    else:
        print("Usage: python auto_trace.py <script.py>")
        print("  Runs the script with automatic list mutation tracing.")
