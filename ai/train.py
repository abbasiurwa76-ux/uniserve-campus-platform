"""
UniServe AI Complaint Classification Model Training
Trains TF-IDF + Naive Bayes model and exports to JSON for TypeScript inference
"""

import pandas as pd
import numpy as np
import json
import re
import sys

# Try importing matplotlib and seaborn, but make them optional
try:
    import matplotlib
    matplotlib.use('Agg')  # Use non-interactive backend
    import matplotlib.pyplot as plt
    import seaborn as sns
    PLOTTING_AVAILABLE = True
except Exception as e:
    print(f"Warning: Plotting libraries not available: {e}")
    PLOTTING_AVAILABLE = False

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.model_selection import train_test_split, cross_val_score, StratifiedKFold
from sklearn.naive_bayes import MultinomialNB
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score, precision_score, recall_score, f1_score,
    confusion_matrix, classification_report
)
import nltk
from nltk.corpus import stopwords
from nltk.tokenize import word_tokenize

# Download NLTK data
try:
    nltk.data.find('tokenizers/punkt')
except LookupError:
    nltk.download('punkt')

try:
    nltk.data.find('corpora/stopwords')
except LookupError:
    nltk.download('stopwords')

# Configuration
RANDOM_STATE = 42
TEST_SIZE = 0.2
CV_FOLDS = 5
MAX_FEATURES = 1000
NGRAM_RANGE = (1, 2)

class ComplaintClassifier:
    def __init__(self):
        self.vectorizer = None
        self.model = None
        self.stop_words = set(stopwords.words('english'))
        
    def preprocess_text(self, text):
        """Preprocess text: lowercase, remove punctuation, remove stopwords."""
        # Lowercase
        text = text.lower()
        
        # Remove punctuation and numbers
        text = re.sub(r'[^a-z\s]', '', text)
        
        # Tokenize
        tokens = word_tokenize(text)
        
        # Remove stopwords and short words
        tokens = [t for t in tokens if t not in self.stop_words and len(t) > 2]
        
        return ' '.join(tokens)
    
    def prepare_data(self, df):
        """Prepare dataset for training."""
        # Combine title and description
        df['text'] = df['title'] + ' ' + df['description']
        
        # Preprocess
        print("Preprocessing text...")
        df['processed'] = df['text'].apply(self.preprocess_text)
        
        return df
    
    def train(self, df):
        """Train models and select the best one."""
        print(f"\n{'='*60}")
        print("TRAINING COMPLAINT CLASSIFICATION MODEL")
        print(f"{'='*60}\n")
        
        # Prepare data
        df = self.prepare_data(df)
        
        # Features and labels
        X = df['processed']
        y = df['department']
        
        # Train/test split
        print(f"Splitting data: {TEST_SIZE*100}% test, {(1-TEST_SIZE)*100}% train")
        X_train, X_test, y_train, y_test = train_test_split(
            X, y, test_size=TEST_SIZE, random_state=RANDOM_STATE, stratify=y
        )
        
        # TF-IDF Vectorization
        print(f"\nVectorizing with TF-IDF (ngrams={NGRAM_RANGE}, max_features={MAX_FEATURES})...")
        self.vectorizer = TfidfVectorizer(
            ngram_range=NGRAM_RANGE,
            max_features=MAX_FEATURES,
            min_df=2,
            max_df=0.8
        )
        
        X_train_vec = self.vectorizer.fit_transform(X_train)
        X_test_vec = self.vectorizer.transform(X_test)
        
        print(f"Vocabulary size: {len(self.vectorizer.vocabulary_)}")
        print(f"Feature matrix shape: {X_train_vec.shape}")
        
        # Train Multinomial Naive Bayes
        print("\n" + "-"*60)
        print("Training Multinomial Naive Bayes...")
        print("-"*60)
        nb_model = MultinomialNB()
        nb_model.fit(X_train_vec, y_train)
        
        # Cross-validation
        print(f"Performing {CV_FOLDS}-fold cross-validation...")
        cv = StratifiedKFold(n_splits=CV_FOLDS, shuffle=True, random_state=RANDOM_STATE)
        nb_cv_scores = cross_val_score(nb_model, X_train_vec, y_train, cv=cv, scoring='accuracy')
        
        print(f"CV Accuracy: {nb_cv_scores.mean():.4f} (+/- {nb_cv_scores.std():.4f})")
        
        # Test set evaluation
        nb_pred = nb_model.predict(X_test_vec)
        nb_acc = accuracy_score(y_test, nb_pred)
        print(f"Test Accuracy: {nb_acc:.4f}")
        
        # Train Logistic Regression for comparison
        print("\n" + "-"*60)
        print("Training Logistic Regression (for comparison)...")
        print("-"*60)
        lr_model = LogisticRegression(max_iter=1000, random_state=RANDOM_STATE)
        lr_model.fit(X_train_vec, y_train)
        
        lr_cv_scores = cross_val_score(lr_model, X_train_vec, y_train, cv=cv, scoring='accuracy')
        print(f"CV Accuracy: {lr_cv_scores.mean():.4f} (+/- {lr_cv_scores.std():.4f})")
        
        lr_pred = lr_model.predict(X_test_vec)
        lr_acc = accuracy_score(y_test, lr_pred)
        print(f"Test Accuracy: {lr_acc:.4f}")
        
        # Select best model
        print("\n" + "="*60)
        if nb_cv_scores.mean() >= lr_cv_scores.mean():
            print("✅ Selected Model: Multinomial Naive Bayes")
            self.model = nb_model
            best_pred = nb_pred
            best_acc = nb_acc
        else:
            print("✅ Selected Model: Logistic Regression")
            self.model = lr_model
            best_pred = lr_pred
            best_acc = lr_acc
        print("="*60)
        
        # Detailed metrics
        self.evaluate(y_test, best_pred)
        
        # Save confusion matrix plot
        self.plot_confusion_matrix(y_test, best_pred)
        
        # Save model comparison chart
        self.plot_model_comparison(nb_acc, lr_acc, nb_cv_scores, lr_cv_scores)
        
        return X_test, y_test, best_pred
    
    def evaluate(self, y_true, y_pred):
        """Detailed evaluation metrics."""
        print("\n" + "-"*60)
        print("EVALUATION METRICS")
        print("-"*60)
        
        acc = accuracy_score(y_true, y_pred)
        prec = precision_score(y_true, y_pred, average='weighted')
        rec = recall_score(y_true, y_pred, average='weighted')
        f1 = f1_score(y_true, y_pred, average='weighted')
        
        print(f"Accuracy:  {acc:.4f}")
        print(f"Precision: {prec:.4f}")
        print(f"Recall:    {rec:.4f}")
        print(f"F1 Score:  {f1:.4f}")
        
        print("\nPer-Class Metrics:")
        print(classification_report(y_true, y_pred))
        
        return {
            'accuracy': float(acc),
            'precision': float(prec),
            'recall': float(rec),
            'f1': float(f1),
            'classification_report': classification_report(y_true, y_pred, output_dict=True),
            'confusion_matrix': confusion_matrix(y_true, y_pred).tolist()
        }
    
    def plot_confusion_matrix(self, y_true, y_pred):
        """Plot and save confusion matrix."""
        if not PLOTTING_AVAILABLE:
            print("\n⚠️  Plotting not available, skipping confusion matrix visualization")
            return
            
        try:
            cm = confusion_matrix(y_true, y_pred)
            
            plt.figure(figsize=(10, 8))
            sns.heatmap(cm, annot=True, fmt='d', cmap='Blues',
                        xticklabels=self.model.classes_,
                        yticklabels=self.model.classes_)
            plt.title('Confusion Matrix - Department Classification')
            plt.ylabel('True Department')
            plt.xlabel('Predicted Department')
            plt.xticks(rotation=45, ha='right')
            plt.yticks(rotation=0)
            plt.tight_layout()
            plt.savefig('model/confusion_matrix.png', dpi=300, bbox_inches='tight')
            print("\n✅ Confusion matrix saved to model/confusion_matrix.png")
            plt.close()
        except Exception as e:
            print(f"\n⚠️  Could not plot confusion matrix: {e}")
    
    def plot_model_comparison(self, nb_acc, lr_acc, nb_cv, lr_cv):
        """Plot model comparison chart."""
        if not PLOTTING_AVAILABLE:
            print("⚠️  Plotting not available, skipping model comparison visualization")
            return
            
        try:
            fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(14, 5))
            
            # Test accuracy comparison
            models = ['Naive Bayes', 'Logistic Regression']
            accuracies = [nb_acc, lr_acc]
            colors = ['#2ecc71' if acc == max(accuracies) else '#3498db' for acc in accuracies]
            
            ax1.bar(models, accuracies, color=colors, alpha=0.8)
            ax1.set_ylabel('Accuracy')
            ax1.set_title('Test Set Accuracy Comparison')
            ax1.set_ylim([0, 1])
            for i, acc in enumerate(accuracies):
                ax1.text(i, acc + 0.02, f'{acc:.4f}', ha='center', fontweight='bold')
            
            # Cross-validation scores
            ax2.boxplot([nb_cv, lr_cv], labels=models)
            ax2.set_ylabel('Accuracy')
            ax2.set_title(f'{CV_FOLDS}-Fold Cross-Validation Scores')
            ax2.set_ylim([0, 1])
            ax2.grid(axis='y', alpha=0.3)
            
            plt.tight_layout()
            plt.savefig('model/model_comparison.png', dpi=300, bbox_inches='tight')
            print("✅ Model comparison saved to model/model_comparison.png")
            plt.close()
        except Exception as e:
            print(f"⚠️  Could not plot model comparison: {e}")
    
    def export_to_json(self):
        """Export model to JSON for TypeScript inference."""
        print("\n" + "-"*60)
        print("EXPORTING MODEL TO JSON")
        print("-"*60)
        
        model_data = {
            'model_type': type(self.model).__name__,
            'vocabulary': self.vectorizer.vocabulary_,
            'idf': self.vectorizer.idf_.tolist(),
            'classes': self.model.classes_.tolist(),
            'ngram_range': self.vectorizer.ngram_range,
            'max_features': self.vectorizer.max_features,
        }
        
        # Model-specific parameters
        if isinstance(self.model, MultinomialNB):
            model_data['class_log_prior'] = self.model.class_log_prior_.tolist()
            model_data['feature_log_prob'] = self.model.feature_log_prob_.tolist()
        elif isinstance(self.model, LogisticRegression):
            model_data['coef'] = self.model.coef_.tolist()
            model_data['intercept'] = self.model.intercept_.tolist()
        
        # Save to JSON
        with open('model/model.json', 'w') as f:
            json.dump(model_data, f, indent=2)
        
        print(f"✅ Model exported to model/model.json")
        print(f"   Model type: {model_data['model_type']}")
        print(f"   Vocabulary size: {len(model_data['vocabulary'])}")
        print(f"   Classes: {', '.join(model_data['classes'])}")
        
        return model_data
    
    def save_metrics(self, metrics):
        """Save metrics to JSON."""
        with open('model/metrics.json', 'w') as f:
            json.dump(metrics, f, indent=2)
        
        print(f"\n✅ Metrics saved to model/metrics.json")
    
    def generate_parity_test_cases(self, X_test, y_test, n=20):
        """Generate test cases for TypeScript parity testing."""
        # Select diverse samples
        indices = []
        for cls in self.model.classes_:
            cls_indices = np.where(y_test == cls)[0]
            if len(cls_indices) > 0:
                selected = np.random.choice(cls_indices, min(4, len(cls_indices)), replace=False)
                indices.extend(selected)
        
        test_cases = []
        for idx in indices[:n]:
            text = X_test.iloc[idx]
            true_dept = y_test.iloc[idx]
            pred_dept = self.model.predict(self.vectorizer.transform([text]))[0]
            
            test_cases.append({
                'text': text,
                'expected_department': pred_dept,  # Use prediction for parity
                'true_department': true_dept
            })
        
        with open('model/parity_test_cases.json', 'w') as f:
            json.dump(test_cases, f, indent=2)
        
        print(f"✅ Generated {len(test_cases)} parity test cases")
        return test_cases

def main():
    # Load dataset
    print("Loading complaints dataset...")
    try:
        df = pd.read_csv('data/complaints.csv')
    except FileNotFoundError:
        print("❌ Error: complaints.csv not found!")
        print("   Run: python data/generate_dataset.py first")
        return
    
    print(f"Loaded {len(df)} complaints")
    print(f"Departments: {df['department'].unique().tolist()}")
    
    # Create model directory
    import os
    os.makedirs('model', exist_ok=True)
    
    # Train
    classifier = ComplaintClassifier()
    X_test, y_test, y_pred = classifier.train(df)
    
    # Export model
    classifier.export_to_json()
    
    # Save metrics
    metrics = classifier.evaluate(y_test, y_pred)
    classifier.save_metrics(metrics)
    
    # Generate parity test cases
    classifier.generate_parity_test_cases(X_test, y_test)
    
    print("\n" + "="*60)
    print("✅ TRAINING COMPLETE!")
    print("="*60)
    print("\nGenerated files:")
    print("  - model/model.json (for TypeScript)")
    print("  - model/metrics.json (evaluation results)")
    print("  - model/confusion_matrix.png (visualization)")
    print("  - model/model_comparison.png (Naive Bayes vs Logistic Regression)")
    print("  - model/parity_test_cases.json (for TS parity testing)")
    print("\n📊 Reported accuracy is honest and based on stratified test set.")
    print("🔬 Use parity_test_cases.json to verify TypeScript predictions match Python.")

if __name__ == "__main__":
    main()
