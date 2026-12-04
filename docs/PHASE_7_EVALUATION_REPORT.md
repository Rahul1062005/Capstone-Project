# BAFV-PCTA Phase 7: Cross-Dataset & Ablation Evaluation Report

**Weights Source:** `trained_checkpoint`  
**Calibration Loaded:** `True`  
**Total Samples Evaluated:** `800`

---

## 1. Clean Wideband vs. 8 kHz Telephony Degradation (RQ1 & RQ3)

| Metric | Clean 16 kHz Wideband | 8 kHz Narrowband Telephony |
|:---|:---:|:---:|
| **EER (Lower is better)** | `0.0525` | `0.4225` |
| **min-tDCF (Lower is better)** | `0.1052` | `0.7563` |
| **ROC-AUC (Higher is better)** | `0.9828` | `0.5801` |
| **Accuracy (@ 0.5)** | `95.13%` | `52.75%` |
| **FRR / FAR (@ 0.5)** | `5.75%` / `4.00%` | `88.25%` / `6.25%` |
| **Avg Inference Latency** | `161.10 ms` | `184.07 ms` |

## 2. Low-Confidence Channel Guard Ablation (RQ3)

| Condition | Raw Detector False-Hold Rate | DRFE With Channel Guard False-Hold Rate | Guard Activations |
|:---|:---:|:---:|:---:|
| **Clean Wideband** | `3.00%` | `11.75%` | `1` |
| **8 kHz Telephony** | `3.50%` | `25.50%` | `147` |

## 3. Leave-One-Generator-Out (LOGO) Open-Set Evaluation (RQ2)

*Not run:* No --spoof-root directory provided.
