/**
 * viz-sdk/java/Viz.java
 * ─────────────────────
 * OmniViz visualization micro-SDK for Java.
 * Static methods emit [VIZ_FRAME]{...} JSON to System.out.
 * No external dependencies — copy this file alongside user code.
 *
 * Usage:
 *   Viz.swap(arr, i, j);
 *   Viz.visit(nodeId);
 *   Viz.highlight(tokenIdx, weight);
 *   Viz.plot(x, y, "label");
 */

import java.util.Arrays;

public class Viz {
    private static int stepCounter = 0;

    /** Emit a raw VIZ_FRAME line to stdout. */
    private static void emit(String engine, String action, String payloadJson) {
        System.out.println("[VIZ_FRAME]{\"step\":" + stepCounter++ +
            ",\"line\":" + Thread.currentThread().getStackTrace()[3].getLineNumber() +
            ",\"engine\":\"" + engine +
            "\",\"action\":\"" + action +
            "\",\"payload\":" + payloadJson + "}");
        System.out.flush();
    }

    // ── Linear Engine ──

    /** Swap two elements in an int array and emit a swap frame. */
    public static void swap(int[] arr, int i, int j) {
        int tmp = arr[i];
        arr[i] = arr[j];
        arr[j] = tmp;
        emit("linear", "swap",
            "{\"indices\":[" + i + "," + j + "],\"values\":" + Arrays.toString(arr) + "}");
    }

    /** Highlight specific array indices. */
    public static void highlight(int[] indices) {
        emit("linear", "highlight",
            "{\"indices\":" + Arrays.toString(indices) + ",\"color\":\"accent\"}");
    }

    // ── Graph Engine ──

    /** Mark a graph node as visited. */
    public static void visit(int nodeId) {
        emit("graph", "visit",
            "{\"node_id\":" + nodeId + ",\"color\":\"visited\"}");
    }

    /** Mark a graph node as visited with custom label. */
    public static void visit(String nodeId) {
        emit("graph", "visit",
            "{\"node_id\":\"" + nodeId + "\",\"color\":\"visited\"}");
    }

    // ── NLP Engine ──

    /** Highlight a token with a weight. */
    public static void highlight(int tokenIdx, double weight) {
        emit("nlp", "highlight",
            "{\"token_idx\":" + tokenIdx + ",\"weight\":" + weight + "}");
    }

    // ── Plot Engine ──

    /** Add a point to the scatter plot. */
    public static void plot(double x, double y, String label) {
        emit("plot", "plot",
            "{\"x\":" + x + ",\"y\":" + y + ",\"label\":\"" + label + "\"}");
    }

    /** Record a loss value for the loss curve. */
    public static void loss(int epoch, double value) {
        emit("plot", "loss",
            "{\"epoch\":" + epoch + ",\"value\":" + value + "}");
    }

    /** Animate a gradient descent step. */
    public static void gradientStep(double x, double y, double grad) {
        emit("plot", "gradient_step",
            "{\"x\":" + x + ",\"y\":" + y + ",\"grad\":" + grad + "}");
    }

    /** Reset step counter. */
    public static void reset() {
        stepCounter = 0;
    }
}
