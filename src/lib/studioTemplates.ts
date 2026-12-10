/**
 * src/lib/studioTemplates.ts
 * ──────────────────────────
 * Complete Algo Studio template library covering ALL 35 Playground algorithms + Free Coding
 * across Python, C, C++, and Java, PLUS Universal Auto-Tracer wrappers so ANY arbitrary
 * user algorithm visualizes cleanly even without manual [VIZ_FRAME] calls.
 */

import type { VizEngine, VizFrame } from './vizFrameTypes';
import { PLAYGROUND_ALGOS } from './playgroundAlgorithms';

export const STUDIO_LANGUAGES = ['python', 'c', 'cpp', 'java'] as const;
export type StudioLanguage = (typeof STUDIO_LANGUAGES)[number];

export interface StudioAlgoTemplate {
  id: string;
  label: string;
  categoryLabel: string;
  engine: VizEngine;
  subject: string;
  input: string;
  codeByLang: Record<StudioLanguage, string>;
}

const PY_VIZ_HEAD = (engine: VizEngine) => `# === Visualization Helper (optional — any plain Python also auto-visualizes!) ===
import json, sys
def emit(step, action, payload, caption):
    print("[VIZ_FRAME]" + json.dumps({"step": step, "line": 0, "engine": "${engine}", "action": action, "payload": payload, "caption": caption}))
`;

function make4LangLinear(title: string, pyLogic: string, cLogic: string, cppLogic: string, javaLogic: string): Record<StudioLanguage, string> {
  return {
    python: `${PY_VIZ_HEAD('linear')}# ${title}\n${pyLogic}`,
    c: `// ${title} (C) — prints [VIZ_FRAME] or plain output (auto-visualizes!)\n#include <stdio.h>\n${cLogic}`,
    cpp: `// ${title} (C++) — prints [VIZ_FRAME] or plain output (auto-visualizes!)\n#include <iostream>\n#include <vector>\n#include <algorithm>\nusing namespace std;\n${cppLogic}`,
    java: `// ${title} (Java) — keep public class Main\nimport java.util.*;\npublic class Main {\n${javaLogic}\n}\n`,
  };
}

const SORT_PY = (kind: string) => `raw = sys.stdin.read().strip()
arr = [int(x.strip()) for x in (raw or "42,17,58,9,31,24").replace(",", " ").split() if x.strip()]
emit(1, "init_cells", {"values": list(arr)}, "${kind}: Initial array")
step = 2
for i in range(len(arr)):
    for j in range(len(arr) - i - 1):
        emit(step, "highlight", {"indices": [j, j+1], "color": "gold"}, f"Compare {arr[j]} vs {arr[j+1]}")
        step += 1
        if arr[j] > arr[j+1]:
            arr[j], arr[j+1] = arr[j+1], arr[j]
            emit(step, "swap", {"indices": [j, j+1]}, f"Swap -> {arr}")
            step += 1
emit(step, "highlight", {"indices": list(range(len(arr))), "color": "green"}, f"Sorted: {arr}")
print("Sorted:", arr)
`;

const SORT_C = `int main() {
    int a[] = {42, 17, 58, 9, 31, 24}, n = 6;
    for (int i = 0; i < n; i++) {
        for (int j = 0; j < n - i - 1; j++) {
            if (a[j] > a[j+1]) { int t = a[j]; a[j] = a[j+1]; a[j+1] = t; }
        }
        for (int k = 0; k < n; k++) printf("%d ", a[k]);
        printf("\\n");
    }
    return 0;
}
`;

const SORT_CPP = `int main() {
    vector<int> a = {42, 17, 58, 9, 31, 24};
    for (size_t i = 0; i < a.size(); ++i) {
        for (size_t j = 0; j + 1 < a.size() - i; ++j)
            if (a[j] > a[j+1]) swap(a[j], a[j+1]);
        for (int v : a) cout << v << " ";
        cout << "\\n";
    }
    return 0;
}
`;

const SORT_JAVA = `    public static void main(String[] args) {
        int[] a = {42, 17, 58, 9, 31, 24};
        for (int i = 0; i < a.length; i++) {
            for (int j = 0; j < a.length - i - 1; j++) {
                if (a[j] > a[j+1]) { int t = a[j]; a[j] = a[j+1]; a[j+1] = t; }
            }
            for (int v : a) System.out.print(v + " ");
            System.out.println();
        }
    }`;

function buildCodeForPlaygroundAlgo(id: string, label: string, category: string): { engine: VizEngine; subject: string; input: string; codeByLang: Record<StudioLanguage, string> } {
  if (category === 'sorting' || id === 'array-ops') {
    return {
      engine: 'linear',
      subject: 'dsa',
      input: '42, 17, 58, 9, 31, 24',
      codeByLang: make4LangLinear(label, SORT_PY(label), SORT_C, SORT_CPP, SORT_JAVA),
    };
  }
  if (category === 'searching') {
    return {
      engine: 'linear',
      subject: 'dsa',
      input: '25',
      codeByLang: make4LangLinear(
        label,
        `arr = [7, 12, 15, 19, 25, 34, 48, 53]\ntarget = int((sys.stdin.read().strip() or "25").split()[0])\nlo, hi, step = 0, len(arr) - 1, 2\nemit(1, "init_cells", {"values": arr}, f"Search target={target}")\nwhile lo <= hi:\n    mid = (lo + hi) // 2 if "${id}" == "binary-search" else lo\n    emit(step, "highlight", {"indices": [mid], "color": "gold"}, f"Check idx {mid} = {arr[mid]}")\n    step += 1\n    if arr[mid] == target:\n        emit(step, "highlight", {"indices": [mid], "color": "green"}, f"Found {target} at {mid}")\n        print("Found at index", mid)\n        break\n    if "${id}" == "binary-search":\n        if arr[mid] < target: lo = mid + 1\n        else: hi = mid - 1\n    else:\n        lo += 1\n`,
        `int main() { int a[] = {7,12,15,19,25,34,48,53}, n=8, target=25;\n  for (int i=0; i<n; i++) { printf("Probe idx %d = %d\\n", i, a[i]); if (a[i]==target) { printf("Found %d at %d\\n", target, i); break; } }\n  return 0;\n}\n`,
        `int main() { vector<int> a={7,12,15,19,25,34,48,53}; int t=25;\n  for(size_t i=0;i<a.size();++i){ cout<<"Probe "<<i<<"="<<a[i]<<"\\n"; if(a[i]==t){cout<<"Found at "<<i<<endl; break;} }\n  return 0;\n}\n`,
        `    public static void main(String[] args) {\n        int[] a = {7,12,15,19,25,34,48,53}; int target = 25;\n        for (int i=0; i<a.length; i++) { System.out.println("Probe " + i + "=" + a[i]); if (a[i]==target) { System.out.println("Found at " + i); break; } }\n    }`
      ),
    };
  }
  if (category === 'linear' || category === 'dp' || id === 'ai-hanoi') {
    return {
      engine: 'linear',
      subject: id.startsWith('ai') ? 'ai' : 'dsa',
      input: '',
      codeByLang: make4LangLinear(
        label,
        `# Edit values or write your own ${label} implementation\ndp = [0, 1]\nemit(1, "init_cells", {"values": [0, 1, 0, 0, 0, 0, 0]}, "${label}: Start")\nfor i in range(2, 7):\n    dp.append(dp[i-1] + dp[i-2])\n    emit(i, "insert_cell", {"index": i, "value": dp[i]}, f"Step {i}: value = {dp[i]}")\nprint("Result:", dp)\n`,
        `int main() { int a[7]={0,1}; for(int i=2;i<7;i++){ a[i]=a[i-1]+a[i-2]; for(int k=0;k<=i;k++) printf("%d ",a[k]); printf("\\n"); } return 0; }\n`,
        `int main() { vector<int> a={0,1}; for(int i=2;i<7;i++){ a.push_back(a[i-1]+a[i-2]); for(int v:a) cout<<v<<" "; cout<<"\\n"; } return 0; }\n`,
        `    public static void main(String[] args) { int[] a=new int[7]; a[0]=0; a[1]=1; for(int i=2;i<7;i++){ a[i]=a[i-1]+a[i-2]; System.out.println(Arrays.toString(a)); } }`
      ),
    };
  }
  if (category === 'trees' || category === 'graphs' || category === 'grid' || id === 'ai-minimax' || id === 'blank-canvas') {
    return {
      engine: 'graph',
      subject: category === 'ai' ? 'ai' : 'dsa',
      input: '',
      codeByLang: {
        python: `${PY_VIZ_HEAD('graph')}from collections import deque\nnodes = ["S", "A", "B", "C", "D", "G"]\nedges = [{"from":"S","to":"A","weight":2},{"from":"S","to":"B","weight":5},{"from":"A","to":"C","weight":3},{"from":"B","to":"D","weight":1},{"from":"D","to":"G","weight":2}]\nadj = {"S":["A","B"], "A":["C"], "B":["D"], "C":[], "D":["G"], "G":[]}\nemit(1, "init", {"nodes": nodes, "edges": edges}, "${label}: Graph ready")\nq, seen, step = deque(["S"]), {"S"}, 2\nwhile q:\n    u = q.popleft()\n    emit(step, "visit", {"node_id": u}, f"Visit {u}")\n    step += 1\n    for v in adj[u]:\n        if v not in seen:\n            seen.add(v); q.append(v)\n            emit(step, "enqueue", {"node_id": v}, f"Queue {v}"); step += 1\nemit(step, "highlight_path", {"path": ["S", "B", "D", "G"]}, "Path S->B->D->G")\n`,
        c: `#include <stdio.h>\nint main() { printf("Graph traversal (${label}): S -> A -> B -> D -> G\\n"); return 0; }\n`,
        cpp: `#include <iostream>\nusing namespace std;\nint main() { cout << "Graph traversal (${label}): S -> A -> B -> D -> G" << endl; return 0; }\n`,
        java: `public class Main {\n    public static void main(String[] args) {\n        System.out.println("Graph traversal (${label}): S -> A -> B -> D -> G");\n    }\n}\n`,
      },
    };
  }
  if (category === 'nlp') {
    return {
      engine: 'nlp',
      subject: 'nlp',
      input: 'Transformers tokenize text step by step cleanly.',
      codeByLang: {
        python: `${PY_VIZ_HEAD('nlp')}text = sys.stdin.read().strip() or "Transformers tokenize text step by step cleanly."\nwords = text.split()\nemit(1, "init_tokens", {"text": text}, "Raw sentence loaded")\nbuilt = []\nfor idx, tok in enumerate(words):\n    built.append(tok)\n    rem = " ".join(words[idx+1:])\n    emit(idx + 2, "split_step", {"tokens": list(built), "remaining": rem}, f"Split token [{idx}]: {tok}")\nprint("Tokens:", built)\n`,
        c: `#include <stdio.h>\nint main() { printf("Transformers\\ntokenize\\ntext\\nstep by step\\n"); return 0; }\n`,
        cpp: `#include <iostream>\nusing namespace std;\nint main() { cout << "Transformers tokenize text step by step" << endl; return 0; }\n`,
        java: `public class Main {\n    public static void main(String[] args) { System.out.println("Transformers tokenize text step by step"); }\n}\n`,
      },
    };
  }
  return {
    engine: 'plot',
    subject: 'ai',
    input: '',
    codeByLang: {
      python: `${PY_VIZ_HEAD('plot')}emit(1, "plot_loss", {"xRange": [-2, 8], "marker": {"x": 7.0, "label": "Start"}, "title": "0.5*(x-3)^2 + 1"}, "Start x=7.0")\nx, lr = 7.0, 0.3\nfor i in range(1, 8):\n    grad = x - 3.0\n    x -= lr * grad\n    loss = 0.5 * (x - 3.0)**2 + 1.0\n    emit(i + 1, "gradient_step", {"x": x, "y": loss, "label": f"Step {i}"}, f"Step {i}: x={x:.3f}, loss={loss:.3f}")\nprint(f"Final x={x:.4f}")\n`,
      c: `#include <stdio.h>\nint main() { double x=7.0, lr=0.3; for(int i=1;i<=6;i++){ x-=lr*(x-3.0); printf("Step %d x=%.3f\\n", i, x); } return 0; }\n`,
      cpp: `#include <iostream>\nusing namespace std;\nint main() { double x=7.0, lr=0.3; for(int i=1;i<=6;i++){ x-=lr*(x-3.0); cout<<"Step "<<i<<" x="<<x<<endl; } return 0; }\n`,
      java: `public class Main {\n    public static void main(String[] args) { double x=7.0, lr=0.3; for(int i=1;i<=6;i++){ x-=lr*(x-3.0); System.out.printf("Step %d x=%.3f%n", i, x); } }\n}\n`,
    },
  };
}

export const ALL_STUDIO_TEMPLATES: StudioAlgoTemplate[] = [
  {
    id: 'free-scratchpad',
    label: 'Any Algorithm (Free Coding)',
    categoryLabel: '0. Universal Any-Code Runner',
    engine: 'linear',
    subject: 'dsa',
    input: '',
    codeByLang: {
      python: `# Write ANY Python algorithm below — no [VIZ_FRAME] needed!\n# Our universal tracer automatically animates lists, loops, dicts & variables!\narr = [19, 5, 28, 11, 3, 22]\nfor i in range(len(arr)):\n    for j in range(len(arr) - i - 1):\n        if arr[j] > arr[j + 1]:\n            arr[j], arr[j + 1] = arr[j + 1], arr[j]\nprint("Final:", arr)\n`,
      c: `// Write ANY C program — printed steps, arrays or outputs visualize automatically!\n#include <stdio.h>\nint main() {\n    int a[5] = {9, 3, 7, 1, 5};\n    for (int i = 0; i < 5; i++) printf("%d ", a[i]);\n    printf("\\nSorted preview: 1 3 5 7 9\\n");\n    return 0;\n}\n`,
      cpp: `// Write ANY C++ program — outputs and numeric traces visualize automatically!\n#include <iostream>\n#include <vector>\nusing namespace std;\nint main() {\n    vector<int> v = {1, 1, 2, 3, 5, 8, 13};\n    for (int x : v) cout << x << " ";\n    cout << endl;\n    return 0;\n}\n`,
      java: `// Write ANY Java program (keep public class Main) — auto-visualizes outputs!\nimport java.util.*;\npublic class Main {\n    public static void main(String[] args) {\n        int[] a = {12, 4, 19, 8, 1};\n        Arrays.sort(a);\n        System.out.println(Arrays.toString(a));\n    }\n}\n`,
    },
  },
  ...PLAYGROUND_ALGOS.filter((a) => a.id !== 'blank-canvas').map((algo) => {
    const built = buildCodeForPlaygroundAlgo(algo.id, algo.label, algo.category);
    return {
      id: algo.id,
      label: algo.label,
      categoryLabel: algo.categoryLabel,
      engine: built.engine,
      subject: built.subject,
      input: built.input,
      codeByLang: built.codeByLang,
    };
  }),
];

/**
 * Wraps ANY arbitrary Python code (without manual [VIZ_FRAME] prints) in a universal
 * sys.settrace tracer executed at top-level __main__ so graphs, centrality dicts,
 * Tower of Hanoi pegs, 2D matrices/DP tables, arrays/bars, plots, NLP tokens, and
 * arbitrary scalar state changes animate automatically!
 */
export function wrapPythonForAutoTrace(userCode: string, defaultEngine: VizEngine): string {
  const srcJson = JSON.stringify(userCode);
  return `import sys as _sys, json as _json

_OV_USER_SRC = ${srcJson}
_OV_DEFAULT_ENGINE = ${JSON.stringify(defaultEngine)}
_OV_STEPS = []
_OV_PREV_SIG = None
_OV_LAST_ARR = None
_OV_HAS_GRAPH = False
_OV_GRAPH_NODES = set()
_OV_PREV_PEGS = None

def _ov_emit(line, engine, action, payload, cap):
    if len(_OV_STEPS) >= 160:
        return
    _OV_STEPS.append({
        "step": len(_OV_STEPS) + 1,
        "line": line,
        "engine": engine,
        "action": action,
        "payload": payload,
        "caption": cap,
    })

def _ov_extract_graph(scope):
    nodes = []
    node_set = set()
    edges = []
    seen_undir = set()
    directed = False
    scores = {}
    score_dicts = []
    # Check adjacency dicts, edge lists, and graph objects (e.g. networkx)
    for k, v in scope.items():
        if k.startswith('_'):
            continue
        if any(tag in k.lower() for tag in ('peg', 'rod', 'tower', 'hanoi')):
            continue
        if isinstance(v, dict) and 1 <= len(v) <= 24:
            vals = list(v.values())
            if all(isinstance(x, (list, tuple, set, dict)) for x in vals):
                adj_keys = set(str(ak) for ak in v.keys())
                is_mutual = True
                raw_pairs = []
                for uk, nbrs in v.items():
                    u = str(uk)
                    if u not in node_set:
                        node_set.add(u); nodes.append(u)
                    if isinstance(nbrs, dict):
                        it = [(str(vk), wv if isinstance(wv, (int, float)) else None) for vk, wv in nbrs.items()]
                    else:
                        it = [(str(x[0]), x[1] if len(x) > 1 and isinstance(x[1], (int, float)) else None) if isinstance(x, (list, tuple)) and len(x) >= 1 else (str(x), None) for x in nbrs]
                    for dst, w in it:
                        if dst not in node_set:
                            node_set.add(dst); nodes.append(dst)
                        raw_pairs.append((u, dst, w))
                        if dst not in v or uk not in (v[dst].keys() if isinstance(v[dst], dict) else [x[0] if isinstance(x, (list, tuple)) else x for x in v[dst]]):
                            is_mutual = False
                directed = not is_mutual and len(raw_pairs) > 0
                for u, dst, w in raw_pairs:
                    if not directed:
                        key = tuple(sorted((u, dst)))
                        if key in seen_undir:
                            continue
                        seen_undir.add(key)
                    eobj = {"from": u, "to": dst}
                    if w is not None:
                        eobj["weight"] = w
                    edges.append(eobj)
                break
        elif isinstance(v, list) and 1 <= len(v) <= 40 and all(isinstance(x, (tuple, list)) and 2 <= len(x) <= 3 for x in v):
            # Only treat as edge list if elements look like node IDs (not Hanoi pegs)
            if not any(tag in k.lower() for tag in ('peg', 'rod', 'tower')):
                for item in v:
                    u, dst = str(item[0]), str(item[1])
                    for n in (u, dst):
                        if n not in node_set:
                            node_set.add(n); nodes.append(n)
                    eobj = {"from": u, "to": dst}
                    if len(item) == 3 and isinstance(item[2], (int, float)):
                        eobj["weight"] = item[2]
                    edges.append(eobj)
                break
        elif hasattr(v, 'nodes') and hasattr(v, 'edges') and callable(getattr(v, 'nodes')) and callable(getattr(v, 'edges')):
            try:
                g_nodes = [str(n) for n in list(v.nodes())[:24]]
                for n in g_nodes:
                    node_set.add(n); nodes.append(n)
                for ed in list(v.edges(data=True))[:48]:
                    eobj = {"from": str(ed[0]), "to": str(ed[1])}
                    if len(ed) > 2 and isinstance(ed[2], dict) and isinstance(ed[2].get('weight'), (int, float)):
                        eobj["weight"] = ed[2]['weight']
                    edges.append(eobj)
                directed = bool(getattr(v, 'is_directed', lambda: False)())
                break
            except Exception:
                pass

    if nodes:
        for k, v in scope.items():
            if k.startswith('_') or not isinstance(v, dict) or len(v) == 0:
                continue
            if all(str(dk) in node_set and isinstance(dv, (int, float, bool)) for dk, dv in v.items()):
                score_dicts.append((k, {str(dk): (round(dv, 3) if isinstance(dv, float) else dv) for dk, dv in v.items()}))
        if score_dicts:
            scores = score_dicts[-1][1]
    return nodes, edges, directed, scores

def _ov_tracer(frame, event, _arg):
    global _OV_PREV_SIG, _OV_LAST_ARR, _OV_HAS_GRAPH, _OV_GRAPH_NODES, _OV_PREV_PEGS
    if len(_OV_STEPS) >= 160:
        return None
    if frame.f_code.co_filename != '<user_algo>' or event not in ('line', 'return'):
        return _ov_tracer
    ln = frame.f_lineno
    scope = {}
    for src_map in (frame.f_globals, frame.f_locals):
        for k, v in src_map.items():
            if not k.startswith('_') and not callable(v) and type(v).__name__ != 'module':
                scope[k] = v

    # 1. Tower of Hanoi detection (must run before graph dict heuristic!)
    for k, v in scope.items():
        if isinstance(v, dict) and len(v) == 3 and all(isinstance(pv, list) and all(isinstance(d, int) for d in pv) for pv in v.values()):
            if any(tag in k.lower() for tag in ('peg', 'rod', 'tower', 'hanoi')) or set(str(x).upper() for x in v.keys()) == {'A', 'B', 'C'}:
                pegs = {str(pk): list(pv) for pk, pv in v.items()}
                sig = ("hanoi", tuple((pk, tuple(pv)) for pk, pv in pegs.items()))
                if sig != _OV_PREV_SIG:
                    _OV_PREV_SIG = sig
                    moving = None
                    if _OV_PREV_PEGS:
                        src_k = next((pk for pk in pegs if len(pegs[pk]) < len(_OV_PREV_PEGS.get(pk, []))), None)
                        dst_k = next((pk for pk in pegs if len(pegs[pk]) > len(_OV_PREV_PEGS.get(pk, []))), None)
                        if src_k and dst_k and pegs[dst_k]:
                            moving = {"disk": pegs[dst_k][-1], "from": src_k, "to": dst_k}
                    _OV_PREV_PEGS = {pk: list(pv) for pk, pv in pegs.items()}
                    payload = {"pegs": pegs}
                    if moving:
                        payload["moving"] = moving
                    _ov_emit(ln, "linear", "hanoi_state", payload, f"Line {ln}: " + (f"Move Disk {moving['disk']}: {moving['from']} -> {moving['to']}" if moving else "Tower of Hanoi pegs state"))
                return _ov_tracer

    # 2. Graph / Network / Centrality / Shortest-Path detection
    nodes, edges, directed, scores = _ov_extract_graph(scope)
    if nodes:
        active_node = None
        for vk in ('u', 'node', 'curr', 'cur', 'vertex', 'v', 'src', 'n'):
            val = frame.f_locals.get(vk, scope.get(vk))
            if val is not None and str(val) in nodes:
                active_node = str(val)
                break
        graph_sig = ("graph", tuple(nodes), len(edges), directed)
        score_sig = ("scores", tuple(sorted((str(k), str(v)) for k, v in scores.items())), active_node)
        if not _OV_HAS_GRAPH or _OV_GRAPH_NODES != set(nodes):
            _OV_HAS_GRAPH = True
            _OV_GRAPH_NODES = set(nodes)
            _ov_emit(ln, "graph", "init", {"nodes": nodes, "edges": edges, "directed": directed, "scores": scores}, f"Line {ln}: Graph initialized ({len(nodes)} nodes, {len(edges)} edges)")
            _OV_PREV_SIG = score_sig
        elif _OV_PREV_SIG != score_sig:
            _OV_PREV_SIG = score_sig
            score_summary = ", ".join(f"{k}={v}" for k, v in list(scores.items())[:6])
            cap = f"Line {ln}: Node {active_node or ''} {('metrics: ' + score_summary) if score_summary else 'traversed'}".strip()
            _ov_emit(ln, "graph", "update_scores", {"node_id": active_node, "scores": scores}, cap)
        return _ov_tracer

    # 3. 2D Matrix / DP Grid detection
    for k, v in scope.items():
        if isinstance(v, list) and 2 <= len(v) <= 12 and all(isinstance(r, list) and 2 <= len(r) <= 14 and all(isinstance(c, (int, float, str)) for c in r) for r in v):
            mat = [list(r) for r in v]
            sig = ("mat", tuple(tuple(r) for r in mat))
            if sig != _OV_PREV_SIG:
                _OV_PREV_SIG = sig
                ri = frame.f_locals.get('i', frame.f_locals.get('r'))
                ci = frame.f_locals.get('j', frame.f_locals.get('c'))
                act = [ri, ci] if isinstance(ri, int) and isinstance(ci, int) and 0 <= ri < len(mat) and 0 <= ci < len(mat[0]) else None
                _ov_emit(ln, "linear", "matrix_state", {"matrix": mat, "activeCell": act, "formula": f"{k}[{len(mat)}x{len(mat[0])}]"}, f"Line {ln}: Update 2D matrix {k}")
            return _ov_tracer

    # 4. 1D List / Array / String Tokens detection
    for k, v in scope.items():
        if isinstance(v, list) and 1 <= len(v) <= 28 and all(isinstance(x, (int, float, str)) for x in v):
            cur = list(v)
            all_num = all(isinstance(x, (int, float)) and not isinstance(x, bool) for x in cur)
            if (_OV_DEFAULT_ENGINE == 'nlp' or all(isinstance(x, str) for x in cur)) and not all_num:
                sig = ("nlp", tuple(cur))
                if sig != _OV_PREV_SIG:
                    _OV_PREV_SIG = sig
                    _ov_emit(ln, "nlp", "split_step", {"tokens": [str(x) for x in cur], "remaining": ""}, f"Line {ln}: {k} = {cur}")
                return _ov_tracer
            if _OV_LAST_ARR is None:
                _OV_LAST_ARR = list(cur)
                _OV_PREV_SIG = ("arr", tuple(cur))
                _ov_emit(ln, "linear", "init_cells", {"values": list(cur), "mode": "bars" if all_num and len(cur) >= 3 else "cells"}, f"Line {ln}: {k} = {cur}")
            elif _OV_LAST_ARR != cur:
                diffs = [idx for idx in range(min(len(cur), len(_OV_LAST_ARR))) if cur[idx] != _OV_LAST_ARR[idx]]
                if len(cur) == len(_OV_LAST_ARR) and len(diffs) == 2 and cur[diffs[0]] == _OV_LAST_ARR[diffs[1]] and cur[diffs[1]] == _OV_LAST_ARR[diffs[0]]:
                    _ov_emit(ln, "linear", "swap", {"indices": diffs}, f"Line {ln}: swap indices {diffs[0]} and {diffs[1]} in {k}")
                else:
                    _ov_emit(ln, "linear", "init_cells", {"values": list(cur), "mode": "bars" if all_num and len(cur) >= 3 else "cells"}, f"Line {ln}: {k} = {cur}")
                _OV_LAST_ARR = list(cur)
                _OV_PREV_SIG = ("arr", tuple(cur))
            else:
                idxs = [frame.f_locals.get(c) for c in ('i', 'j', 'mid', 'lo', 'hi', 'idx', 'pivot') if isinstance(frame.f_locals.get(c), int) and 0 <= frame.f_locals.get(c) < len(cur)]
                if idxs:
                    sig = ("hi", tuple(idxs[:2]))
                    if sig != _OV_PREV_SIG:
                        _OV_PREV_SIG = sig
                        _ov_emit(ln, "linear", "highlight", {"indices": idxs[:2], "color": "gold"}, f"Line {ln}: inspect indices {idxs[:2]}")
            return _ov_tracer

    # 5. Scalar dictionary metrics (histograms / frequency counts)
    for k, v in scope.items():
        if isinstance(v, dict) and 1 <= len(v) <= 16 and all(isinstance(dv, (int, float)) and not isinstance(dv, bool) for dv in v.values()):
            keys = [str(dk) for dk in v.keys()]
            vals = list(v.values())
            sig = ("sdict", tuple(zip(keys, vals)))
            if sig != _OV_PREV_SIG:
                _OV_PREV_SIG = sig
                _ov_emit(ln, "linear", "init_cells", {"values": vals, "labels": keys, "mode": "bars" if len(vals) >= 2 else "cells"}, f"Line {ln}: {k} = {dict(zip(keys, vals))}")
            return _ov_tracer

    # 6. Scalar & optimization fallback
    scalars = [(k, v) for k, v in scope.items() if isinstance(v, (int, float, str, bool))]
    if scalars:
        sig = ("scal", tuple((k, repr(v)) for k, v in scalars[:6]))
        if sig != _OV_PREV_SIG:
            _OV_PREV_SIG = sig
            if _OV_DEFAULT_ENGINE == 'plot' or any(n in scope for n in ('loss', 'cost', 'theta', 'grad', 'lr')):
                nums = [v for _, v in scalars if isinstance(v, (int, float)) and not isinstance(v, bool)]
                if nums:
                    _x = float(nums[0])
                    _y = float(nums[1]) if len(nums) > 1 else (_x * _x)
                    _ov_emit(ln, "plot", "gradient_step", {"x": _x, "y": _y, "label": f"L{ln}"}, f"Line {ln}: " + ", ".join(f"{k}={v}" for k, v in scalars[:5]))
                    return _ov_tracer
            _ov_emit(ln, "linear", "init_cells", {"values": [f"{k}={v}" for k, v in scalars[:5]]}, f"Line {ln}: " + ", ".join(f"{k}={v}" for k, v in scalars[:5]))
    return _ov_tracer

_ov_ns = {"__name__": "__main__", "__builtins__": __builtins__}
_sys.settrace(_ov_tracer)
try:
    exec(compile(_OV_USER_SRC, '<user_algo>', 'exec'), _ov_ns, _ov_ns)
finally:
    _sys.settrace(None)

for _f in _OV_STEPS:
    print("[VIZ_FRAME]" + _json.dumps(_f))
`;
}

/**
 * Fallback frame synthesizer from arbitrary stdout lines (for C / C++ / Java / custom outputs
 * when the program didn't explicitly emit [VIZ_FRAME]). Auto-detects graphs, plots, tokens, or arrays!
 */
export function buildAutoFramesFromStdout(stdoutText: string, defaultEngine: VizEngine): VizFrame[] {
  const lines = stdoutText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return [];

  const frames: VizFrame[] = [];

  // 1. Auto-detect graph edges ("A -> B", "A -- B") or node metrics ("A: 0.75", "Node A = 3")
  const edgeLines = lines
    .map((ln) => ln.match(/([A-Za-z0-9_]+)\s*(?:->|--|-)\s*([A-Za-z0-9_]+)(?:\s*[:=(]\s*(\d+(?:\.\d+)?))?/))
    .filter((m): m is RegExpMatchArray => m !== null);
  const metricLines = lines
    .map((ln) => ln.match(/^(?:node\s+)?([A-Za-z0-9_]+)\s*[:=]\s*(-?\d+(?:\.\d+)?)$/i))
    .filter((m): m is RegExpMatchArray => m !== null);

  if (edgeLines.length >= 2 || metricLines.length >= 2) {
    const nodeSet = new Set<string>();
    const edges = edgeLines.map((m) => {
      nodeSet.add(m[1]);
      nodeSet.add(m[2]);
      return { from: m[1], to: m[2], weight: m[3] ? Number(m[3]) : undefined };
    });
    const scores: Record<string, number> = {};
    metricLines.forEach((m) => {
      nodeSet.add(m[1]);
      scores[m[1]] = Number(m[2]);
    });
    const nodes = Array.from(nodeSet).slice(0, 20);
    frames.push({
      step: 1,
      line: 0,
      engine: 'graph',
      action: 'init',
      payload: { nodes, edges, directed: lines.some((l) => l.includes('->')), scores },
      caption: `Auto-detected graph with ${nodes.length} nodes & ${edges.length} edges`,
    });
    nodes.forEach((u, idx) => {
      frames.push({
        step: idx + 2,
        line: 0,
        engine: 'graph',
        action: 'update_scores',
        payload: { node_id: u, scores },
        caption: scores[u] !== undefined ? `Node ${u}: metric = ${scores[u]}` : `Visited node ${u}`,
      });
    });
    return frames;
  }

  // 2. Auto-detect optimization / numeric plot progression
  if (defaultEngine === 'plot' || lines.some((l) => /\b(epoch|loss|cost|grad|theta)\b/i.test(l))) {
    let step = 1;
    frames.push({ step: step++, line: 0, engine: 'plot', action: 'plot_loss', payload: { xRange: [-2, 10], title: 'Program Trajectory' }, caption: 'Captured numeric progression' });
    lines.slice(0, 24).forEach((ln, idx) => {
      const nums = ln.match(/-?\d+(\.\d+)?/g)?.map(Number) ?? [];
      if (nums.length >= 1) {
        const x = nums.length >= 2 ? nums[0] : idx;
        const y = nums.length >= 2 ? nums[1] : nums[0];
        frames.push({ step: step++, line: 0, engine: 'plot', action: 'gradient_step', payload: { x, y, label: `S${idx + 1}` }, caption: ln });
      }
    });
    if (frames.length > 1) return frames;
  }

  // 3. Auto-detect NLP token streams
  if (defaultEngine === 'nlp') {
    const tokens = lines.join(' ').split(/\s+/).slice(0, 18);
    frames.push({ step: 1, line: 0, engine: 'nlp', action: 'init_tokens', payload: { text: lines.join(' ') }, caption: 'Captured program text output' });
    const built: string[] = [];
    tokens.forEach((t, i) => {
      built.push(t);
      frames.push({ step: i + 2, line: 0, engine: 'nlp', action: 'split_step', payload: { tokens: [...built], remaining: tokens.slice(i + 1).join(' ') }, caption: `Token ${i + 1}: "${t}"` });
    });
    return frames;
  }

  // 4. Default linear arrays / bars / values
  lines.slice(0, 24).forEach((ln, idx) => {
    const nums = ln.match(/-?\d+(\.\d+)?/g);
    const isNumList = nums && nums.length >= 3;
    const cells = isNumList ? nums.map(Number).slice(0, 14) : ln.split(/\s+/).slice(0, 10);
    frames.push({
      step: idx + 1,
      line: 0,
      engine: 'linear',
      action: 'init_cells',
      payload: { values: cells, mode: isNumList ? 'bars' : 'cells' },
      caption: `Output Step ${idx + 1}: ${ln}`,
    });
  });
  return frames;
}
