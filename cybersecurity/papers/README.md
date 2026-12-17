# Experiment Reproduction Guide

## Colab notebook

[Open the Google Colab notebook](https://colab.research.google.com/drive/17KFKAoBiC1iu1Fs7AjIqoK9dZIqieEa1#scrollTo=E5k9ON51hk6Z)

A copy of the Python source exported from the supplied notebook is included here: [colab_cicids2018_experiment.py](reproduction/colab_cicids2018_experiment.py).

## How the notebook relates to the paper

The notebook currently downloads the [CSE-CIC-IDS2018 dataset on Kaggle](https://www.kaggle.com/datasets/dhoogla/csecicids2018) and groups its labels into Normal, DoS, DDoS, and Other attack. Its classifier evaluates a binary Normal-versus-DoS/DDoS task, and it also fits an Isolation Forest anomaly detector. This notebook is part of the same research project, but its current implementation uses a different dataset and task from the NICA paper on this page, which reports 10-class intrusion classification. Running it will not reproduce that paper's reported tables or figures.

## Requirements

- A Google account to run the notebook in Colab.
- A Kaggle account with access to the CSE-CIC-IDS2018 dataset.
- A Kaggle API token file named `kaggle.json`.
- The notebook installs `kaggle` and `pyarrow`; Colab supplies the other libraries used by the code (pandas, NumPy, scikit-learn, Matplotlib, and Seaborn).

## Steps

1. Open the Colab notebook and save a copy to your Google Drive if you need an editable version.
2. In Kaggle, create or download your API token as `kaggle.json`. Keep this credential private; do not add it to the project or share it publicly.
3. In Colab, run the setup cell and upload `kaggle.json` when prompted. The notebook copies it to the Kaggle configuration directory and sets restrictive file permissions for the session.
4. Run the dataset download cell. It downloads and extracts `dhoogla/csecicids2018` under `/content/data`.
5. Run the remaining cells in order. They inspect Parquet files, sample records by source file and category, compare traffic features, train/evaluate a Random Forest classifier, and train/evaluate an Isolation Forest.
6. Review the cell outputs for sample counts, class distributions, feature summaries and plots, classification reports, confusion matrices, and feature importances.

## Sampling and model settings

The script uses random seed `42`, reads Parquet files in batches of 100,000 rows, samples up to 1,000 records per category per batch, and caps each source-file/category pool at 5,000 records. The supervised model is capped at 100,000 rows before a stratified 75/25 train-test split. It uses a 200-tree Random Forest with `balanced_subsample` class weights. The anomaly detector is trained on up to 10,000 normal training records and uses 150 trees. Results can vary if the dataset files, library versions, or notebook code change.

## Reproduction limits

The notebook samples data rather than evaluating every dataset row. It uses a random stratified split, not a host-disjoint or time-based split. It also fills missing feature values before the classifier's train-test split, so imputation statistics can include held-out rows. Treat its scores as an exploratory demonstration, not as a direct comparison with the NICA paper or as evidence of performance on unseen networks.
## Current notebook run status

When the linked Colab was inspected, its saved output showed that the setup cell could not find `kaggle.json`, the dataset download found zero Parquet files, and the sampling cell then stopped with a `ValueError`. Some later cells displayed outputs despite those earlier failures, so those saved outputs may be from an earlier runtime. For a fresh reproduction, verify that the Kaggle credential upload succeeds, that the extracted dataset contains Parquet files, and that cells complete successfully in order before relying on the results. The notebook may need its data download/extraction steps updated if the Kaggle archive format has changed.