"""
UniServe AI Complaint Classification Model Training (Simplified)
Trains TF-IDF + Naive Bayes model and exports to JSON for TypeScript inference
"""

import pandas as pd
import numpy as np
import json
import re

# Configuration
RANDOM_STATE = 42
TEST_SIZE = 0.2
MAX_FEATURES = 1000

# Simple stopwords list (most common English words)
STOP_WORDS = set([
    'i', 'me', 'my', 'myself', 'we', 'our', 'ours', 'ourselves', 'you', 'your', 'yours',
    'yourself', 'yourselves', 'he', 'him', 'his', 'himself', 'she', 'her', 'hers',
    'herself', 'it', 'its', 'itself', 'they', 'them', 'their', 'theirs', 'themselves',
    'what', 'which', 'who', 'whom', 'this', 'that', 'these', 'those', 'am', 'is', 'are',
    'was', 'were', 'be', 'been', 'being', 'have', 'has', 'had', 'having', 'do', 'does',
    'did', 'doing', 'a', 'an', 'the', 'and', 'but', 'if', 'or', 'because', 'as', 'until',
    'while', 'of', 'at', 'by', 'for', 'with', 'about', 'against', 'between', 'into',
    'through', 'during', 'before', 'after', 'above', 'below', 'to', 'from', 'up', 'down',
    'in', 'out', 'on', 'off', 'over', 'under', 'again', 'further', 'then', 'once'
])

def preprocess_text(text):
    """Preprocess text: lowercase, remove punctuation, remove stopwords."""
    # Lowercase
    text = text.lower()
    
    # Remove punctuation and numbers
    text = re.sub(r'[^a-z\s]', '', text)
    
    # Tokenize (split on whitespace)
    tokens = text.split()
    
    # Remove stopwords and short words
    tokens = [t for t in tokens if t not in STOP_WORDS and len(t) > 2]
    
    return ' '.join(tokens)

def compute_tfidf(documents, max_features=1000):
    """Compute TF-IDF manually."""
    # Build vocabulary
    word_freq = {}
    for doc in documents:
        words = set(doc.split())
        for word in words:
            word_freq[word] = word_freq.get(word, 0) + 1
    
    # Keep top N words
    vocab = dict(sorted(word_freq.items(), key=lambda x: x[1], reverse=True)[:max_features])
    word_to_idx = {word: idx for idx, word in enumerate(vocab.keys())}
    
    # Compute IDF
    n_docs = len(documents)
    idf = {}
    for word in word_to_idx:
        df = sum(1 for doc in documents if word in doc)
        idf[word] = np.log((n_docs + 1) / (df + 1)) + 1  # Smooth IDF
    
    # Compute TF-IDF vectors
    vectors = []
    for doc in documents:
        vector = np.zeros(len(word_to_idx))
        words = doc.split()
        word_counts = {}
        for word in words:
            if word in word_to_idx:
                word_counts[word] = word_counts.get(word, 0) + 1
        
        # Normalize by document length
        doc_len = len(words) if words else 1
        for word, count in word_counts.items():
            if word in word_to_idx:
                tf = count / doc_len
                vector[word_to_idx[word]] = tf * idf[word]
        
        # L2 normalization
        norm = np.linalg.norm(vector)
        if norm > 0:
            vector = vector / norm
        
        vectors.append(vector)
    
    return np.array(vectors), word_to_idx, idf

def train_naive_bayes(X, y, classes):
    """Train Multinomial Naive Bayes."""
    n_classes = len(classes)
    n_features = X.shape[1]
    
    # Class priors
    class_counts = {cls: np.sum(y == cls) for cls in classes}
    total = len(y)
    class_log_prior = {cls: np.log(class_counts[cls] / total) for cls in classes}
    
    # Feature log probabilities
    feature_log_prob = {}
    alpha = 1.0  # Laplace smoothing
    
    for cls in classes:
        X_cls = X[y == cls]
        feature_counts = np.sum(X_cls, axis=0) + alpha
        total_count = np.sum(feature_counts)
        feature_log_prob[cls] = np.log(feature_counts / total_count)
    
    return class_log_prior, feature_log_prob

def predict(X, class_log_prior, feature_log_prob, classes):
    """Predict using Naive Bayes."""
    predictions = []
    
    for x in X:
        scores = {}
        for cls in classes:
            score = class_log_prior[cls]
            score += np.sum(x * feature_log_prob[cls])
            scores[cls] = score
        
        predictions.append(max(scores, key=scores.get))
    
    return np.array(predictions)

def main():
    print("="*60)
    print("UNISERVE AI MODEL TRAINING")
    print("="*60)
    
    # Load dataset
    print("\nLoading dataset...")
    try:
        df = pd.read_csv('complaints.csv')
    except FileNotFoundError:
        print("❌ Error: complaints.csv not found!")
        print("   Run: python data/generate_dataset.py first")
        return
    
    print(f"Loaded {len(df)} complaints")
    
    # Prepare data
    print("\nPreprocessing text...")
    df['text'] = df['title'] + ' ' + df['description']
    df['processed'] = df['text'].apply(preprocess_text)
    
    # Split data manually (stratified)
    X_text = df['processed']
    y = df['department']
    classes = sorted(y.unique())
    
    # Stratified split
    train_indices = []
    test_indices = []
    
    for cls in classes:
        cls_indices = df[df['department'] == cls].index.tolist()
        n_test = int(len(cls_indices) * TEST_SIZE)
        
        # Shuffle with fixed seed
        np.random.seed(RANDOM_STATE)
        np.random.shuffle(cls_indices)
        
        test_indices.extend(cls_indices[:n_test])
        train_indices.extend(cls_indices[n_test:])
    
    X_train_text = X_text.iloc[train_indices]
    X_test_text = X_text.iloc[test_indices]
    y_train = y.iloc[train_indices]
    y_test = y.iloc[test_indices]
    
    print(f"\nTrain size: {len(X_train_text)}, Test size: {len(X_test_text)}")
    
    # Compute TF-IDF
    print(f"\nComputing TF-IDF (max_features={MAX_FEATURES})...")
    X_train, vocab, idf_values = compute_tfidf(X_train_text.tolist(), MAX_FEATURES)
    
    # Transform test set
    X_test = []
    for doc in X_test_text:
        vector = np.zeros(len(vocab))
        words = doc.split()
        word_counts = {}
        for word in words:
            if word in vocab:
                word_counts[word] = word_counts.get(word, 0) + 1
        
        doc_len = len(words) if words else 1
        for word, count in word_counts.items():
            if word in vocab:
                tf = count / doc_len
                vector[vocab[word]] = tf * idf_values[word]
        
        norm = np.linalg.norm(vector)
        if norm > 0:
            vector = vector / norm
        
        X_test.append(vector)
    
    X_test = np.array(X_test)
    
    print(f"Vocabulary size: {len(vocab)}")
    
    # Train Naive Bayes
    print("\nTraining Multinomial Naive Bayes...")
    class_log_prior, feature_log_prob = train_naive_bayes(
        X_train, y_train.values, classes
    )
    
    # Evaluate
    print("\nEvaluating on test set...")
    y_pred = predict(X_test, class_log_prior, feature_log_prob, classes)
    
    accuracy = np.mean(y_pred == y_test.values)
    print(f"\nTest Accuracy: {accuracy:.4f}")
    
    # Per-class accuracy
    print("\nPer-class accuracy:")
    for cls in classes:
        mask = y_test == cls
        if np.any(mask):
            cls_acc = np.mean(y_pred[mask] == y_test.values[mask])
            print(f"  {cls}: {cls_acc:.4f}")
    
    # Export to JSON
    print("\n" + "-"*60)
    print("EXPORTING MODEL TO JSON")
    print("-"*60)
    
    import os
    os.makedirs('model', exist_ok=True)
    
    # Convert numpy arrays to lists for JSON serialization
    feature_log_prob_list = {cls: flist.tolist() for cls, flist in feature_log_prob.items()}
    class_log_prior_list = {cls: float(val) for cls, val in class_log_prior.items()}
    idf_list = {word: float(idf_values[word]) for word in vocab}
    
    model_data = {
        'model_type': 'MultinomialNB',
        'vocabulary': vocab,
        'idf': idf_list,
        'classes': classes,
        'class_log_prior': class_log_prior_list,
        'feature_log_prob': feature_log_prob_list,
        'ngram_range': [1, 1],  # Unigrams only in this simple version
        'max_features': MAX_FEATURES,
    }
    
    with open('model/model.json', 'w') as f:
        json.dump(model_data, f, indent=2)
    
    print(f"✅ Model exported to model/model.json")
    print(f"   Classes: {', '.join(classes)}")
    
    # Save metrics
    metrics = {
        'accuracy': float(accuracy),
        'test_size': len(X_test),
        'train_size': len(X_train),
        'per_class_accuracy': {
            cls: float(np.mean(y_pred[y_test == cls] == y_test.values[y_test == cls]))
            for cls in classes if np.any(y_test == cls)
        }
    }
    
    with open('model/metrics.json', 'w') as f:
        json.dump(metrics, f, indent=2)
    
    print("✅ Metrics saved to model/metrics.json")
    
    # Generate parity test cases
    print("\nGenerating parity test cases...")
    test_cases = []
    for cls in classes:
        cls_indices = np.where(y_test.values == cls)[0]
        if len(cls_indices) > 0:
            selected = np.random.choice(cls_indices, min(3, len(cls_indices)), replace=False)
            for idx in selected:
                text = X_test_text.iloc[idx]
                pred_cls = y_pred[idx]
                test_cases.append({
                    'text': text,
                    'expected_department': pred_cls,
                    'true_department': y_test.iloc[idx]
                })
    
    with open('model/parity_test_cases.json', 'w') as f:
        json.dump(test_cases, f, indent=2)
    
    print(f"✅ Generated {len(test_cases)} parity test cases")
    
    print("\n" + "="*60)
    print("✅ TRAINING COMPLETE!")
    print("="*60)
    print("\nGenerated files:")
    print("  - model/model.json (for TypeScript)")
    print("  - model/metrics.json (evaluation results)")
    print("  - model/parity_test_cases.json (for TS parity testing)")
    print(f"\n📊 Final Accuracy: {accuracy:.4f}")
    print("🔬 Use parity_test_cases.json to verify TypeScript predictions match Python.")

if __name__ == "__main__":
    main()
