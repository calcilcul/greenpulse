"""Reproducible 5-model benchmark, evaluation, visualization, and artifact export."""

from __future__ import annotations

import json
import platform
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import joblib
import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
import sklearn
from sklearn.calibration import CalibratedClassifierCV
from sklearn.ensemble import GradientBoostingClassifier, RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    balanced_accuracy_score,
    brier_score_loss,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score,
)
from sklearn.model_selection import StratifiedKFold, cross_validate, train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.svm import SVC
from sklearn.tree import DecisionTreeClassifier

from ml.src.agronomy import calculate_vpd
from ml.src.data_loader import (
    FEATURE_COLS,
    TARGET_COL,
    find_audited_dataset_path,
    find_dataset_path,
    load_and_validate_dataset,
)

RANDOM_STATE = 42
MODEL_VERSION = "2.0.0"
ARTIFACTS_DIR = Path(__file__).resolve().parent.parent / "artifacts"

DEFAULT_THRESHOLDS = {
    "conservative": 0.35,
    "balanced": 0.50,
    "aggressive": 0.65,
}


def build_candidate_models(random_state: int = RANDOM_STATE) -> dict[str, Pipeline]:
    """Return 5 candidate scikit-learn Pipelines for fair comparison."""
    return {
        "LogisticRegression": Pipeline(
            steps=[
                ("scaler", StandardScaler()),
                (
                    "clf",
                    LogisticRegression(
                        max_iter=2000,
                        random_state=random_state,
                        class_weight="balanced",
                    ),
                ),
            ]
        ),
        "DecisionTree": Pipeline(
            steps=[
                (
                    "clf",
                    DecisionTreeClassifier(
                        max_depth=4,
                        random_state=random_state,
                        class_weight="balanced",
                    ),
                ),
            ]
        ),
        "RandomForest": Pipeline(
            steps=[
                (
                    "clf",
                    RandomForestClassifier(
                        n_estimators=200,
                        max_depth=6,
                        random_state=random_state,
                        class_weight="balanced",
                        n_jobs=-1,
                    ),
                ),
            ]
        ),
        "SVM_RBF": Pipeline(
            steps=[
                ("scaler", StandardScaler()),
                (
                    "clf",
                    CalibratedClassifierCV(
                        SVC(
                            kernel="rbf",
                            random_state=random_state,
                            class_weight="balanced",
                        ),
                        ensemble=False,
                    ),
                ),
            ]
        ),
        "GradientBoosting": Pipeline(
            steps=[
                ("clf", GradientBoostingClassifier(random_state=random_state)),
            ]
        ),
    }


def _measure_single_sample_latency_ms(
    pipeline: Pipeline, sample_row: pd.DataFrame, iterations: int = 200
) -> float:
    """Measure median single-sample predict_proba latency in milliseconds."""
    # Warm-up
    for _ in range(10):
        pipeline.predict_proba(sample_row)

    timings_ms: list[float] = []
    for _ in range(iterations):
        t0 = time.perf_counter()
        pipeline.predict_proba(sample_row)
        timings_ms.append((time.perf_counter() - t0) * 1000.0)
    return round(float(np.median(timings_ms)), 4)


def _select_best_model(
    results: dict[str, dict[str, Any]],
) -> tuple[str, str]:
    """Select final model balancing CV accuracy, probability calibration, and interpretability."""
    best_cv = max(r["cv_balanced_accuracy_mean"] for r in results.values())
    min_brier = min(r["test_brier_score"] for r in results.values())

    lr = results.get("LogisticRegression")
    if (
        lr is not None
        and lr["cv_balanced_accuracy_mean"] >= best_cv - 0.005
        and lr["test_brier_score"] <= min_brier + 0.01
    ):
        return (
            "LogisticRegression",
            (
                "Selected LogisticRegression: within 0.005 of top CV balanced accuracy "
                f"({lr['cv_balanced_accuracy_mean']:.4f} vs best {best_cv:.4f}), well-calibrated "
                f"(Brier={lr['test_brier_score']:.4f} vs best {min_brier:.4f}), low single-sample "
                f"inference latency ({lr['latency_ms_median']:.3f} ms), and provides exact log-odds feature attribution."
            ),
        )

    best_name = max(
        results.keys(),
        key=lambda name: results[name]["cv_balanced_accuracy_mean"] - results[name]["test_brier_score"],
    )
    chosen = results[best_name]
    return (
        best_name,
        (
            f"Selected {best_name} based on highest combined CV balanced accuracy minus Brier score "
            f"(CV balanced acc={chosen['cv_balanced_accuracy_mean']:.4f}, "
            f"Brier={chosen['test_brier_score']:.4f})."
        ),
    )


def _extract_interpretability(
    name: str, pipeline: Pipeline, X_train: pd.DataFrame
) -> dict[str, Any]:
    """Extract metadata for transparent per-prediction feature contribution explanations."""
    clf = pipeline.named_steps["clf"]
    if "scaler" in pipeline.named_steps and hasattr(clf, "coef_"):
        scaler: StandardScaler = pipeline.named_steps["scaler"]
        return {
            "type": "linear_log_odds",
            "scaler_mean": {
                col: round(float(val), 6) for col, val in zip(FEATURE_COLS, scaler.mean_)
            },
            "scaler_scale": {
                col: round(float(val), 6) for col, val in zip(FEATURE_COLS, scaler.scale_)
            },
            "coefficients": {
                col: round(float(val), 6) for col, val in zip(FEATURE_COLS, clf.coef_[0])
            },
            "intercept": round(float(clf.intercept_[0]), 6),
        }

    importances = getattr(clf, "feature_importances_", None)
    feature_imp = (
        {col: round(float(val), 6) for col, val in zip(FEATURE_COLS, importances)}
        if importances is not None
        else {col: 0.0 for col in FEATURE_COLS}
    )
    return {
        "type": "feature_importance",
        "feature_importances": feature_imp,
        "training_medians": {
            col: round(float(X_train[col].median()), 4) for col in FEATURE_COLS
        },
        "training_stds": {
            col: round(float(X_train[col].std(ddof=1)), 4) for col in FEATURE_COLS
        },
    }


def _plot_confusion_matrix(
    cm: list[list[int]], model_name: str, output_path: Path
) -> None:
    """Export clean botanical-green confusion matrix PNG."""
    matrix = np.array(cm)
    fig, ax = plt.subplots(figsize=(5.5, 4.6), dpi=300)
    im = ax.imshow(matrix, cmap="Greens")
    fig.colorbar(im, ax=ax, fraction=0.046, pad=0.04)

    labels = ["OFF (0)\nHealthy", "ON (1)\nNeeds Water"]
    ax.set_xticks([0, 1])
    ax.set_yticks([0, 1])
    ax.set_xticklabels(labels, fontsize=9)
    ax.set_yticklabels(labels, fontsize=9)
    ax.set_xlabel("Predicted Label", fontsize=10, fontweight="bold", labelpad=8)
    ax.set_ylabel("Actual Label", fontsize=10, fontweight="bold", labelpad=8)
    ax.set_title(
        f"Confusion Matrix — {model_name} (Test Set, n={int(matrix.sum())})",
        fontsize=11,
        fontweight="bold",
        color="#0F5132",
        pad=12,
    )

    thresh = matrix.max() / 2.0
    for (i, j), val in np.ndenumerate(matrix):
        color = "white" if val > thresh else "#111815"
        pct = (val / matrix.sum()) * 100.0
        ax.text(
            j,
            i,
            f"{val}\n({pct:.1f}%)",
            ha="center",
            va="center",
            color=color,
            fontsize=11,
            fontweight="bold",
        )

    fig.tight_layout()
    fig.savefig(output_path, dpi=300, bbox_inches="tight")
    plt.close(fig)


def _plot_benchmark_comparison(
    results: dict[str, dict[str, Any]],
    pearson_corr: dict[str, float],
    selected_model: str,
    output_path: Path,
) -> None:
    """Export 3-panel benchmark & feature-dominance diagnostic chart."""
    names = list(results.keys())
    display_names = [
        f"{n} *" if n == selected_model else n for n in names
    ]
    cv_bal = [results[n]["cv_balanced_accuracy_mean"] for n in names]
    test_f1 = [results[n]["test_f1"] for n in names]
    roc_auc = [results[n]["test_roc_auc"] for n in names]
    briers = [results[n]["test_brier_score"] for n in names]

    fig, axes = plt.subplots(1, 3, figsize=(14.5, 4.6), dpi=300)

    # Panel 1: Classification performance (zoomed for visibility)
    x = np.arange(len(names))
    w = 0.25
    ax1 = axes[0]
    ax1.bar(x - w, cv_bal, width=w, color="#0F5132", label="CV Balanced Acc")
    ax1.bar(x, test_f1, width=w, color="#198754", label="Test F1")
    ax1.bar(x + w, roc_auc, width=w, color="#75B798", label="Test ROC-AUC")
    min_score = min(min(cv_bal), min(test_f1), min(roc_auc))
    ax1.set_ylim(max(0.0, min_score - 0.03), 1.005)
    ax1.set_xticks(x)
    ax1.set_xticklabels(display_names, rotation=22, ha="right", fontsize=8)
    ax1.set_ylabel("Score")
    ax1.set_title("5-Model Performance (* Selected)", fontsize=10, fontweight="bold", color="#0F5132")
    ax1.legend(fontsize=7.5, loc="lower left")
    ax1.grid(axis="y", alpha=0.25)

    # Panel 2: Brier Score (lower is better calibration)
    ax2 = axes[1]
    colors = ["#0F5132" if n == selected_model else "#95B8A6" for n in names]
    bars = ax2.bar(x, briers, color=colors, width=0.55)
    ax2.set_ylim(0, max(briers) * 1.18)
    ax2.set_xticks(x)
    ax2.set_xticklabels(display_names, rotation=22, ha="right", fontsize=8)
    ax2.set_ylabel("Brier Score (lower = better)")
    ax2.set_title("Probability Calibration (Test Set)", fontsize=10, fontweight="bold", color="#0F5132")
    ax2.grid(axis="y", alpha=0.25)
    for bar, val in zip(bars, briers):
        ax2.text(
            bar.get_x() + bar.get_width() / 2.0,
            val + max(briers) * 0.03,
            f"{val:.4f}",
            ha="center",
            va="bottom",
            fontsize=7.5,
        )

    # Panel 3: Dataset feature dominance (Pearson |r| with Pump Data)
    ax3 = axes[2]
    feat_names = list(pearson_corr.keys())
    feat_vals = [pearson_corr[f] for f in feat_names]
    feat_colors = ["#B02A37" if v < 0 else "#0F5132" for v in feat_vals]
    fbars = ax3.barh(feat_names, feat_vals, color=feat_colors, height=0.5)
    ax3.axvline(0, color="#333333", linewidth=0.8)
    ax3.set_xlim(-1.18, 1.05)
    ax3.set_xlabel("Pearson Correlation with Pump Data")
    ax3.set_title("Dataset Signal Check (Bias Audit)", fontsize=10, fontweight="bold", color="#0F5132")
    ax3.grid(axis="x", alpha=0.25)
    for bar, val in zip(fbars, feat_vals):
        if val < -0.5:
            ax3.text(val + 0.04, bar.get_y() + bar.get_height() / 2.0, f"{val:+.3f}", va="center", ha="left", fontsize=8, color="white", fontweight="bold")
        else:
            offset = -0.04 if val < 0 else 0.04
            ha = "right" if val < 0 else "left"
            ax3.text(val + offset, bar.get_y() + bar.get_height() / 2.0, f"{val:+.3f}", va="center", ha=ha, fontsize=8)

    fig.suptitle(
        "Greenpulse v2 — Reproducible ML Benchmark & Dataset Diagnostic (Audited Mendeley Data)",
        fontsize=12,
        fontweight="bold",
        y=1.02,
    )
    fig.tight_layout()
    fig.savefig(output_path, dpi=300, bbox_inches="tight")
    plt.close(fig)


def _evaluate_raw_baseline(raw_path: Path) -> dict[str, Any]:
    """Compute LogisticRegression metrics on the untouched raw dataset for before/after audit comparison."""
    raw_df, _ = load_and_validate_dataset(raw_path)
    X_raw = raw_df[FEATURE_COLS].copy()
    y_raw = raw_df[TARGET_COL].copy()
    Xr_tr, Xr_te, yr_tr, yr_te = train_test_split(
        X_raw, y_raw, test_size=0.2, random_state=RANDOM_STATE, stratify=y_raw
    )
    pipe = build_candidate_models(RANDOM_STATE)["LogisticRegression"]
    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=RANDOM_STATE)
    cv_scores = cross_validate(
        pipe, Xr_tr, yr_tr, cv=cv, scoring=["balanced_accuracy", "roc_auc", "f1"], n_jobs=1
    )
    pipe.fit(Xr_tr, yr_tr)
    y_pred = pipe.predict(Xr_te)
    y_proba = pipe.predict_proba(Xr_te)[:, 1]
    return {
        "row_count": int(len(raw_df)),
        "cv_balanced_accuracy_mean": round(float(cv_scores["test_balanced_accuracy"].mean()), 6),
        "cv_balanced_accuracy_std": round(float(cv_scores["test_balanced_accuracy"].std()), 6),
        "test_accuracy": round(float(accuracy_score(yr_te, y_pred)), 6),
        "test_f1": round(float(f1_score(yr_te, y_pred)), 6),
        "test_roc_auc": round(float(roc_auc_score(yr_te, y_proba)), 6),
        "test_brier_score": round(float(brier_score_loss(yr_te, y_proba)), 6),
        "confusion_matrix": confusion_matrix(yr_te, y_pred).tolist(),
    }


def run_training_pipeline(artifacts_dir: Path = ARTIFACTS_DIR) -> dict[str, Any]:
    """Execute full validation, benchmark, selection, plotting, and export."""
    artifacts_dir.mkdir(parents=True, exist_ok=True)
    audited_path = find_audited_dataset_path()
    raw_path = find_dataset_path()
    data_stage = "audited" if audited_path is not None else "raw"
    training_csv = audited_path or raw_path
    df, dataset_info = load_and_validate_dataset(training_csv)
    dataset_info["data_stage"] = data_stage
    raw_baseline = _evaluate_raw_baseline(raw_path) if data_stage == "audited" else None

    # Compute dataset-wide VPD agronomic summary
    vpd_results = [
        calculate_vpd(t, h)
        for t, h in zip(df["Temperature"].tolist(), df["Air Humidity"].tolist())
    ]
    vpd_series = pd.Series([r["vpd_kpa"] for r in vpd_results])
    vpd_statuses = pd.Series([r["vpd_status"] for r in vpd_results]).value_counts().to_dict()
    dataset_info["vpd_summary"] = {
        "min_kpa": round(float(vpd_series.min()), 2),
        "median_kpa": round(float(vpd_series.median()), 2),
        "max_kpa": round(float(vpd_series.max()), 2),
        "status_counts": {str(k): int(v) for k, v in vpd_statuses.items()},
    }

    X = df[FEATURE_COLS].copy()
    y = df[TARGET_COL].copy()

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=RANDOM_STATE, stratify=y
    )

    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=RANDOM_STATE)
    candidates = build_candidate_models(RANDOM_STATE)
    fitted_models: dict[str, Pipeline] = {}
    benchmark_results: dict[str, dict[str, Any]] = {}

    sample_row = X_test.iloc[[0]].copy()

    for name, pipeline in candidates.items():
        cv_scores = cross_validate(
            pipeline,
            X_train,
            y_train,
            cv=cv,
            scoring=["balanced_accuracy", "roc_auc", "f1"],
            n_jobs=1,
        )

        pipeline.fit(X_train, y_train)
        fitted_models[name] = pipeline

        y_pred = pipeline.predict(X_test)
        y_proba = pipeline.predict_proba(X_test)[:, 1]
        cm = confusion_matrix(y_test, y_pred).tolist()
        latency_ms = _measure_single_sample_latency_ms(pipeline, sample_row)

        benchmark_results[name] = {
            "cv_balanced_accuracy_mean": round(float(cv_scores["test_balanced_accuracy"].mean()), 6),
            "cv_balanced_accuracy_std": round(float(cv_scores["test_balanced_accuracy"].std()), 6),
            "cv_roc_auc_mean": round(float(cv_scores["test_roc_auc"].mean()), 6),
            "cv_f1_mean": round(float(cv_scores["test_f1"].mean()), 6),
            "test_accuracy": round(float(accuracy_score(y_test, y_pred)), 6),
            "test_balanced_accuracy": round(float(balanced_accuracy_score(y_test, y_pred)), 6),
            "test_precision": round(float(precision_score(y_test, y_pred)), 6),
            "test_recall": round(float(recall_score(y_test, y_pred)), 6),
            "test_f1": round(float(f1_score(y_test, y_pred)), 6),
            "test_roc_auc": round(float(roc_auc_score(y_test, y_proba)), 6),
            "test_brier_score": round(float(brier_score_loss(y_test, y_proba)), 6),
            "confusion_matrix": cm,
            "latency_ms_median": latency_ms,
        }

    selected_name, rationale = _select_best_model(benchmark_results)
    selected_pipeline = fitted_models[selected_name]
    interpretability = _extract_interpretability(selected_name, selected_pipeline, X_train)

    # Save artifacts
    model_path = artifacts_dir / "greenpulse_model.joblib"
    metadata_path = artifacts_dir / "model_metadata.json"
    cm_path = artifacts_dir / "confusion_matrix.png"
    bench_path = artifacts_dir / "benchmark_comparison.png"

    joblib.dump(selected_pipeline, model_path)
    _plot_confusion_matrix(
        benchmark_results[selected_name]["confusion_matrix"], selected_name, cm_path
    )
    _plot_benchmark_comparison(
        benchmark_results,
        dataset_info["correlations_with_target"]["pearson"],
        selected_name,
        bench_path,
    )

    metadata: dict[str, Any] = {
        "model_version": MODEL_VERSION,
        "data_stage": data_stage,
        "algorithm": selected_name,
        "selection_rationale": rationale,
        "feature_order": FEATURE_COLS,
        "target_column": TARGET_COL,
        "random_state": RANDOM_STATE,
        "train_test_split": {
            "train_rows": int(len(X_train)),
            "test_rows": int(len(X_test)),
            "test_size": 0.2,
            "stratified": True,
        },
        "default_thresholds": DEFAULT_THRESHOLDS,
        "dataset_info": dataset_info,
        "raw_vs_audited_comparison": {
            "raw_logistic_regression": raw_baseline,
            "audited_logistic_regression": (
                {
                    "row_count": dataset_info["row_count"],
                    "cv_balanced_accuracy_mean": benchmark_results["LogisticRegression"]["cv_balanced_accuracy_mean"],
                    "cv_balanced_accuracy_std": benchmark_results["LogisticRegression"]["cv_balanced_accuracy_std"],
                    "test_accuracy": benchmark_results["LogisticRegression"]["test_accuracy"],
                    "test_f1": benchmark_results["LogisticRegression"]["test_f1"],
                    "test_roc_auc": benchmark_results["LogisticRegression"]["test_roc_auc"],
                    "test_brier_score": benchmark_results["LogisticRegression"]["test_brier_score"],
                    "confusion_matrix": benchmark_results["LogisticRegression"]["confusion_matrix"],
                }
                if data_stage == "audited"
                else None
            ),
        },
        "benchmark_results": benchmark_results,
        "selected_model_metrics": benchmark_results[selected_name],
        "interpretability": interpretability,
        "environment": {
            "python_version": platform.python_version(),
            "sklearn_version": sklearn.__version__,
            "numpy_version": np.__version__,
            "pandas_version": pd.__version__,
            "joblib_version": joblib.__version__,
            "trained_at_utc": datetime.now(timezone.utc).isoformat(),
        },
        "artifacts": {
            "model_file": model_path.name,
            "metadata_file": metadata_path.name,
            "confusion_matrix_plot": cm_path.name,
            "benchmark_plot": bench_path.name,
        },
    }

    metadata_path.write_text(json.dumps(metadata, indent=2), encoding="utf-8")

    # Console report
    print("\n=== GREENPULSE v2 — ML BENCHMARK SUMMARY ===")
    print(f"Dataset Stage: {data_stage.upper()} | File: {dataset_info['filename']} ({dataset_info['row_count']} rows)")
    if raw_baseline is not None:
        lr_aud = benchmark_results["LogisticRegression"]
        print(
            f"Raw vs Audited (LR): "
            f"CV BalAcc {raw_baseline['cv_balanced_accuracy_mean']:.4f} -> {lr_aud['cv_balanced_accuracy_mean']:.4f} | "
            f"Brier {raw_baseline['test_brier_score']:.4f} -> {lr_aud['test_brier_score']:.4f} | "
            f"Test Acc {raw_baseline['test_accuracy']:.4f} -> {lr_aud['test_accuracy']:.4f}"
        )
    print(f"SHA-256 Match Expected: {dataset_info['sha256_matches_expected']}")
    print(
        f"Polarity: {dataset_info['soil_moisture_polarity']} | "
        f"Recommended Calibration: Dry={dataset_info['recommended_calibration']['dry_soil_value']}, "
        f"Wet={dataset_info['recommended_calibration']['wet_soil_value']}"
    )
    print(
        f"Pearson Corr w/ Pump Data: {dataset_info['correlations_with_target']['pearson']}"
    )
    print("\nModel Comparison (Stratified 5-Fold CV + Held-out Test n=600):")
    header = (
        f"{'Model':<18} {'CV BalAcc':>10} {'Test F1':>9} {'ROC-AUC':>9} "
        f"{'Brier':>9} {'Latency(ms)':>12}"
    )
    print(header)
    print("-" * len(header))
    for name, res in benchmark_results.items():
        marker = " *" if name == selected_name else ""
        print(
            f"{name + marker:<18} "
            f"{res['cv_balanced_accuracy_mean']:>10.4f} "
            f"{res['test_f1']:>9.4f} "
            f"{res['test_roc_auc']:>9.4f} "
            f"{res['test_brier_score']:>9.4f} "
            f"{res['latency_ms_median']:>12.3f}"
        )

    print(f"\nWinner: {selected_name}")
    print(f"Rationale: {rationale}")
    print(f"Model Size: {model_path.stat().st_size:,} bytes")
    print(f"Artifacts saved to: {artifacts_dir}\n")
    return metadata


if __name__ == "__main__":
    run_training_pipeline()
