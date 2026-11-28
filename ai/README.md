# AI: complaint classification

- `data/complaints.csv`: labelled dataset (300 to 500 samples, balanced across departments)
- `train.py`: TF-IDF + Multinomial Naive Bayes, 80/20 split, accuracy/precision/recall/F1 and confusion matrix
- `model.json`: exported vocabulary and weights, loaded by the NestJS `AiModule`

Owner: Muhammad Farooq.
