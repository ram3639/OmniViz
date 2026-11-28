/**
 * viz-sdk/cpp/viz.h
 * ─────────────────
 * OmniViz visualization micro-SDK for C++.
 * Header-only with function overloads, std::vector support, and
 * std::string labels. Emits [VIZ_FRAME]{...} to stdout via std::cout.
 *
 * Usage:
 *   #include "viz.h"
 *   viz::swap(arr, i, j);
 *   viz::visit(nodeId);
 *   viz::highlight(tokenIdx, weight);
 *   viz::plot(x, y, "label");
 */

#ifndef OMNIVIZ_VIZ_HPP
#define OMNIVIZ_VIZ_HPP

#include <iostream>
#include <vector>
#include <string>
#include <sstream>

namespace viz {

static int _step = 0;

namespace detail {
    template<typename T>
    std::string vec_to_json(const std::vector<T>& v) {
        std::ostringstream oss;
        oss << "[";
        for (size_t i = 0; i < v.size(); ++i) {
            oss << v[i];
            if (i + 1 < v.size()) oss << ",";
        }
        oss << "]";
        return oss.str();
    }

    inline void emit(const std::string& engine, const std::string& action,
                     const std::string& payload) {
        std::cout << "[VIZ_FRAME]{\"step\":" << _step++
                  << ",\"line\":" << __LINE__
                  << ",\"engine\":\"" << engine
                  << "\",\"action\":\"" << action
                  << "\",\"payload\":" << payload << "}" << std::endl;
        std::cout.flush();
    }
}

// ── Linear Engine ──

template<typename T>
void swap(std::vector<T>& arr, int i, int j) {
    std::swap(arr[i], arr[j]);
    detail::emit("linear", "swap",
        "{\"indices\":[" + std::to_string(i) + "," + std::to_string(j) +
        "],\"values\":" + detail::vec_to_json(arr) + "}");
}

inline void highlight_cells(const std::vector<int>& indices, const std::string& color = "accent") {
    detail::emit("linear", "highlight",
        "{\"indices\":" + detail::vec_to_json(indices) + ",\"color\":\"" + color + "\"}");
}

// ── Graph Engine ──

inline void visit(int node_id, const std::string& color = "visited") {
    detail::emit("graph", "visit",
        "{\"node_id\":" + std::to_string(node_id) + ",\"color\":\"" + color + "\"}");
}

inline void visit(const std::string& node_id, const std::string& color = "visited") {
    detail::emit("graph", "visit",
        "{\"node_id\":\"" + node_id + "\",\"color\":\"" + color + "\"}");
}

// ── NLP Engine ──

inline void highlight(int token_idx, double weight = 1.0) {
    detail::emit("nlp", "highlight",
        "{\"token_idx\":" + std::to_string(token_idx) +
        ",\"weight\":" + std::to_string(weight) + "}");
}

// ── Plot Engine ──

inline void plot(double x, double y, const std::string& label = "") {
    detail::emit("plot", "plot",
        "{\"x\":" + std::to_string(x) + ",\"y\":" + std::to_string(y) +
        ",\"label\":\"" + label + "\"}");
}

inline void loss(int epoch, double value) {
    detail::emit("plot", "loss",
        "{\"epoch\":" + std::to_string(epoch) + ",\"value\":" + std::to_string(value) + "}");
}

inline void gradient_step(double x, double y, double grad = 0.0) {
    detail::emit("plot", "gradient_step",
        "{\"x\":" + std::to_string(x) + ",\"y\":" + std::to_string(y) +
        ",\"grad\":" + std::to_string(grad) + "}");
}

inline void reset() { _step = 0; }

} // namespace viz

#endif // OMNIVIZ_VIZ_HPP
