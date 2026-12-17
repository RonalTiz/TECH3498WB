Data, and Website
Research Topic
The project studies multiclass network-intrusion classification on the Network IoT Dataset, referred to in the paper as NICA.

Research focus: How do excluding source and destination IP features and handling exact duplicates relate to classification performance, and how does an IP-agnostic neural network compare with traditional classifiers?

The paper does not claim that removing IP features generally improves performance, that the neural network is novel, or that the models generalize to unseen networks.

Paper Contents
The current paper draft includes:

Title: IP-Feature Ablation and Duplicate Sensitivity in Multiclass Intrusion Classification on NICA
A five-sentence abstract and seven keywords
An Introduction presenting the background, research gap, study design, contributions, and limitations
Related Work discussing a NIDS survey and studies of packet identifiers, cross-dataset evaluation, and traffic-sequence construction
A Proposed Algorithm section describing the feature comparison, traditional classifiers, embedding-based neural network, class weighting, duplicate-sensitivity experiment, and pseudocode
An Experiments section covering the dataset, preprocessing, models, metrics and equations, test results, MITM analysis, duplicate sensitivity, probability metrics, and figures
A Conclusion summarizing the findings and limitations
A bibliography in refrence.bib, including the Kaggle dataset source and metric references
Paper Checks Still to Complete
Confirm that \section{Proposed Algorithm} appears immediately before its \subsection{Overview}.
Verify citations and reference metadata, including the Kaggle access date.
Recompile the paper and confirm it is exactly six pages, including references.
Check that Tables I–III and Figures 1–5 appear in the required order and are readable.
Dataset and Experimental Design
Dataset: Kaggle’s Network IoT Dataset, by Amine / username amineipad:
https://www.kaggle.com/datasets/amineipad/ioittt/data
The notebook loads a GitHub-hosted copy of the Kaggle dataset.
Original dataset: 211,043 rows × 44 columns
Exact duplicate rows removed: 20,569
Deduplicated primary dataset: 190,474 rows
Target: type, with 10 classes
label is excluded from model inputs because it indicates normal versus malicious traffic.
The feature comparison uses matched conditions:
With IP: includes src_ip and dst_ip
Without IP: excludes those two columns
Stratified split using seed 42:
Training: 133,331
Validation: 28,571
Test: 28,572
MITM is the smallest deduplicated class, with 1,041 records.
In the duplicate-sensitivity experiment, duplicate copies are restored only among training records; both models are evaluated on the same unique validation records.
Main Findings
Best traditional model with IP features by test Macro-F1: XGBoost, 0.9697
Best traditional model without IP features by test Macro-F1: Random Forest, 0.9871
No-IP XGBoost has Macro-F1 0.9862, accuracy 0.9960, and balanced accuracy 0.9919. Its Macro-F1 is only about 0.0008 below no-IP Random Forest.
Neural-network test Macro-F1:
Unweighted: 0.8854
Class-weighted: 0.8718
Neither neural network exceeds the strongest traditional model in Macro-F1.
Class weighting raises the neural network’s MITM recall but lowers its MITM F1 and overall Macro-F1 relative to the unweighted network.
In the separate Random Forest validation duplicate-sensitivity test, restoring copies changes Macro-F1 from 0.9672 to 0.9657.
ROC/PR metrics come from a separate regenerated probability-scoring run and should be reported separately from the earlier hard-label results.
The evaluation uses one stratified random split from NICA. It is not a host-disjoint, time-based, or cross-network evaluation.
Code and Saved Materials
Notebook export: exsrc/untitled1.py
Experiment outputs: Google Drive folder NICA_experiment_outputs
Relevant saved files include:
all_models_final_test_summary.csv
final_test_comparison_table.csv
final_test_comparison_table.tex
Traditional and neural-network test metrics, per-class reports, and predictions
top_test_misclassifications_aligned.csv
selected_models_test_probabilities.csv
test_roc_pr_metrics.csv
Confusion-matrix and comparison figures
A later Colab run created vector PDF figures in a paper_figures folder. Confirm their exact filenames and Overleaf paths before using them.
Website Deliverables — Assignment 12
The website work is separate from the paper and must be completed or verified independently. The website should include:

Home page: Introduce the student, research interests, and final project.
Course assignments: Organize assignments with descriptions, implementation details, source code, and results as appropriate.
Research paper: Provide the final paper PDF or an accessible link.
Dataset section: Link to the Kaggle dataset, describe its contents and characteristics, explain why it was selected, and describe how it is used. Note that the notebook loads a GitHub-hosted copy.
Project conclusion: Summarize what was learned and discuss potential improvements or future work.
Deployment and testing: Publish the website using GitHub Pages, Netlify, or another approved host. Test navigation, links, accessibility, and layout on different screen sizes.
An interactive dashboard is encouraged, but static visualizations are acceptable if interactive functionality is not feasible. The paper’s model-comparison chart, confusion matrix, training–validation plot, ROC curve, and MITM precision–recall curve can be reused on the site. Include clear captions and retain the probability-scoring-run caveat where relevant.

Handoff Note
Use this file as project context. Before treating the paper as final, check the Proposed Algorithm heading, verify bibliography details, compile the latest PDF, and confirm the six-page limit and table/figure order.

