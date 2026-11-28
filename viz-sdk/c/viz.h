/**
 * viz-sdk/c/viz.h
 * ───────────────
 * OmniViz visualization micro-SDK for C.
 * Single-header library — no linking required.
 * Provides C functions that printf [VIZ_FRAME]{...} JSON to stdout.
 *
 * Usage:
 *   #include "viz.h"
 *   viz_swap(arr, n, i, j);
 *   viz_visit(node_id);
 *   viz_highlight(token_idx, weight);
 *   viz_plot(x, y, "label");
 */

#ifndef OMNIVIZ_VIZ_H
#define OMNIVIZ_VIZ_H

#include <stdio.h>
#include <stdlib.h>

static int _viz_step = 0;

/* Emit a raw VIZ_FRAME line. Internal helper. */
static void _viz_emit(const char* engine, const char* action, const char* payload_json) {
    printf("[VIZ_FRAME]{\"step\":%d,\"line\":%d,\"engine\":\"%s\",\"action\":\"%s\",\"payload\":%s}\n",
           _viz_step++, __LINE__, engine, action, payload_json);
    fflush(stdout);
}

/* Swap two elements in an int array and emit a swap frame. */
static void viz_swap(int* arr, int n, int i, int j) {
    int tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;

    /* Build values JSON array */
    printf("[VIZ_FRAME]{\"step\":%d,\"line\":%d,\"engine\":\"linear\",\"action\":\"swap\",\"payload\":{\"indices\":[%d,%d],\"values\":[",
           _viz_step++, __LINE__, i, j);
    for (int k = 0; k < n; k++) {
        printf("%d%s", arr[k], k < n - 1 ? "," : "");
    }
    printf("]}}\n");
    fflush(stdout);
}

/* Mark a node as visited in graph visualization. */
static void viz_visit(int node_id) {
    char payload[64];
    snprintf(payload, sizeof(payload), "{\"node_id\":%d,\"color\":\"visited\"}", node_id);
    _viz_emit("graph", "visit", payload);
}

/* Highlight a token in NLP visualization. */
static void viz_highlight(int token_idx, float weight) {
    char payload[64];
    snprintf(payload, sizeof(payload), "{\"token_idx\":%d,\"weight\":%.2f}", token_idx, weight);
    _viz_emit("nlp", "highlight", payload);
}

/* Plot a point on the 2D scatter. */
static void viz_plot(float x, float y, const char* label) {
    char payload[128];
    snprintf(payload, sizeof(payload), "{\"x\":%.4f,\"y\":%.4f,\"label\":\"%s\"}", x, y, label);
    _viz_emit("plot", "plot", payload);
}

/* Reset step counter. */
static void viz_reset(void) {
    _viz_step = 0;
}

#endif /* OMNIVIZ_VIZ_H */
