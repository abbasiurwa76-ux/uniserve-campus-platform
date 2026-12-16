import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as fs from 'fs';
import * as path from 'path';
import { Complaint } from '../database/entities/complaint.entity';
import { Department } from '../database/entities/department.entity';
import { Priority, DepartmentCode, ModerationStatus } from '../common/enums';

interface ModelData {
  model_type: string;
  vocabulary: Record<string, number>;
  idf: Record<string, number>;
  classes: string[];
  class_log_prior: Record<string, number>;
  feature_log_prob: Record<string, number[]>;
  ngram_range: number[];
  max_features: number;
}

const CLASS_TO_DEPARTMENT_CODE: Record<string, DepartmentCode> = {
  'IT Department': DepartmentCode.IT,
  Maintenance: DepartmentCode.MAINTENANCE,
  Administration: DepartmentCode.ADMINISTRATION,
  Transport: DepartmentCode.TRANSPORT,
  Security: DepartmentCode.SECURITY,
};

interface ClassificationResult {
  department: string;
  departmentId?: string;
  confidence: number;
  top3: Array<{ department: string; confidence: number }>;
  priority: Priority;
  needsManualReview: boolean;
}

// Simple stopwords list
const STOP_WORDS = new Set([
  'i',
  'me',
  'my',
  'myself',
  'we',
  'our',
  'ours',
  'ourselves',
  'you',
  'your',
  'yours',
  'yourself',
  'yourselves',
  'he',
  'him',
  'his',
  'himself',
  'she',
  'her',
  'hers',
  'herself',
  'it',
  'its',
  'itself',
  'they',
  'them',
  'their',
  'theirs',
  'themselves',
  'what',
  'which',
  'who',
  'whom',
  'this',
  'that',
  'these',
  'those',
  'am',
  'is',
  'are',
  'was',
  'were',
  'be',
  'been',
  'being',
  'have',
  'has',
  'had',
  'having',
  'do',
  'does',
  'did',
  'doing',
  'a',
  'an',
  'the',
  'and',
  'but',
  'if',
  'or',
  'because',
  'as',
  'until',
  'while',
  'of',
  'at',
  'by',
  'for',
  'with',
  'about',
  'against',
  'between',
  'into',
  'through',
  'during',
  'before',
  'after',
  'above',
  'below',
  'to',
  'from',
  'up',
  'down',
  'in',
  'out',
  'on',
  'off',
  'over',
  'under',
  'again',
  'further',
  'then',
  'once',
]);

@Injectable()
export class AiService implements OnModuleInit {
  private readonly logger = new Logger(AiService.name);
  private model: ModelData | null = null;
  private readonly CONFIDENCE_THRESHOLD = 0.65;
  private readonly DUPLICATE_SIMILARITY_THRESHOLD = 0.75;

  constructor(
    @InjectRepository(Complaint)
    private readonly complaintRepository: Repository<Complaint>,
    @InjectRepository(Department)
    private readonly departmentRepository: Repository<Department>,
  ) {}

  async onModuleInit() {
    try {
      await this.loadModel();
      this.logger.log('AI model loaded successfully');
    } catch (error) {
      this.logger.warn(`Failed to load AI model: ${error.message}`);
      this.logger.warn('Complaint classification will not be available');
    }
  }

  private async loadModel() {
    const modelPath = path.join(process.cwd(), '..', 'ai', 'model', 'model.json');

    if (!fs.existsSync(modelPath)) {
      throw new Error(`Model file not found at ${modelPath}`);
    }

    const modelData = JSON.parse(fs.readFileSync(modelPath, 'utf8'));
    this.model = modelData;

    this.logger.log(`Model loaded: ${this.model?.model_type || 'unknown'}`);
    this.logger.log(`Vocabulary size: ${Object.keys(this.model?.vocabulary || {}).length}`);
    this.logger.log(`Classes: ${this.model?.classes?.join(', ') || 'none'}`);
  }

  async classifyComplaint(
    title: string,
    description: string,
  ): Promise<ClassificationResult | null> {
    if (!this.model) {
      this.logger.warn('Model not loaded, skipping classification');
      return null;
    }

    try {
      const text = `${title} ${description}`;
      const processed = this.preprocessText(text);
      const tfidfVector = this.computeTfIdf(processed);

      // Naive Bayes prediction
      const scores = this.model!.classes.map((cls) => {
        let score = this.model!.class_log_prior[cls];

        // Add feature contributions
        const featureLogProb = this.model!.feature_log_prob[cls];
        for (let i = 0; i < tfidfVector.length; i++) {
          if (tfidfVector[i] > 0) {
            score += tfidfVector[i] * featureLogProb[i];
          }
        }

        return { department: cls, score };
      });

      // Sort by score (descending)
      scores.sort((a, b) => b.score - a.score);

      // Convert log probabilities to probabilities
      const maxScore = scores[0].score;
      const expScores = scores.map((s) => ({
        department: s.department,
        prob: Math.exp(s.score - maxScore), // Subtract max for numerical stability
      }));

      const sumProb = expScores.reduce((sum, s) => sum + s.prob, 0);
      const probabilities = expScores.map((s) => ({
        department: s.department,
        confidence: s.prob / sumProb,
      }));

      const topPrediction = probabilities[0];
      const top3 = probabilities.slice(0, 3);

      // Predict priority
      const priority = this.predictPriority(text);

      // Find department ID
      // Model classes are department names; fall back to the stable workflow code
      // so routing keeps working if an admin renames a department.
      const department = await this.departmentRepository.findOne({
        where: [
          { name: topPrediction.department, isActive: true },
          { code: CLASS_TO_DEPARTMENT_CODE[topPrediction.department], isActive: true },
        ],
      });

      return {
        department: topPrediction.department,
        departmentId: department?.id,
        confidence: topPrediction.confidence,
        top3,
        priority,
        needsManualReview: topPrediction.confidence < this.CONFIDENCE_THRESHOLD,
      };
    } catch (error) {
      this.logger.error(`Classification error: ${error.message}`, error.stack);
      return null;
    }
  }

  private preprocessText(text: string): string {
    // Lowercase
    text = text.toLowerCase();

    // Remove punctuation and numbers
    text = text.replace(/[^a-z\s]/g, '');

    // Tokenize
    const tokens = text.split(/\s+/).filter((t) => t.length > 0);

    // Remove stopwords and short words
    const filtered = tokens.filter((t) => !STOP_WORDS.has(t) && t.length > 2);

    return filtered.join(' ');
  }

  private computeTfIdf(text: string): number[] {
    if (!this.model) {
      return [];
    }

    const words = text.split(/\s+/);
    const wordCounts: Record<string, number> = {};

    // Count word frequencies
    for (const word of words) {
      if (word in this.model.vocabulary) {
        wordCounts[word] = (wordCounts[word] || 0) + 1;
      }
    }

    // Compute TF-IDF vector
    const vocabSize = Object.keys(this.model.vocabulary).length;
    const vector = new Array(vocabSize).fill(0);

    const docLength = words.length || 1;

    for (const [word, count] of Object.entries(wordCounts)) {
      const idx = this.model.vocabulary[word];
      if (idx !== undefined && this.model.idf[word]) {
        const tf = count / docLength;
        const idf = this.model.idf[word];
        vector[idx] = tf * idf;
      }
    }

    // L2 normalization
    const norm = Math.sqrt(vector.reduce((sum, val) => sum + val * val, 0));
    if (norm > 0) {
      for (let i = 0; i < vector.length; i++) {
        vector[i] /= norm;
      }
    }

    return vector;
  }

  private predictPriority(text: string): Priority {
    const lowerText = text.toLowerCase();

    const urgentKeywords = ['urgent', 'emergency', 'critical', 'asap', 'immediately', 'dangerous'];
    const highKeywords = ['important', 'serious', 'major', 'significant', 'broken', 'not working'];
    const lowKeywords = ['minor', 'small', 'could', 'would', 'sometime'];

    if (urgentKeywords.some((kw) => lowerText.includes(kw))) {
      return Priority.URGENT;
    }
    if (highKeywords.some((kw) => lowerText.includes(kw))) {
      return Priority.HIGH;
    }
    if (lowKeywords.some((kw) => lowerText.includes(kw))) {
      return Priority.LOW;
    }

    return Priority.MEDIUM;
  }

  async detectDuplicate(
    title: string,
    description: string,
    departmentId: string,
  ): Promise<Complaint | null> {
    if (!this.model) {
      return null;
    }

    try {
      const text = `${title} ${description}`;
      const processed = this.preprocessText(text);
      const textVector = this.computeTfIdf(processed);

      // Find open complaints in same department
      const openComplaints = await this.complaintRepository.find({
        where: {
          departmentId,
          status: In([
            ComplaintStatus.SUBMITTED,
            ComplaintStatus.ASSIGNED,
            ComplaintStatus.IN_PROGRESS,
          ]),
        },
      });

      let bestMatch: { complaint: Complaint; similarity: number } | null = null;

      for (const complaint of openComplaints) {
        const complaintText = `${complaint.title} ${complaint.description}`;
        const complaintProcessed = this.preprocessText(complaintText);
        const complaintVector = this.computeTfIdf(complaintProcessed);

        const similarity = this.cosineSimilarity(textVector, complaintVector);

        if (
          similarity > this.DUPLICATE_SIMILARITY_THRESHOLD &&
          (!bestMatch || similarity > bestMatch.similarity)
        ) {
          bestMatch = { complaint, similarity };
        }
      }

      return bestMatch?.complaint || null;
    } catch (error) {
      this.logger.error(`Duplicate detection error: ${error.message}`);
      return null;
    }
  }

  private cosineSimilarity(a: number[], b: number[]): number {
    if (a.length !== b.length) {
      return 0;
    }

    let dotProduct = 0;
    let magnitudeA = 0;
    let magnitudeB = 0;

    for (let i = 0; i < a.length; i++) {
      dotProduct += a[i] * b[i];
      magnitudeA += a[i] * a[i];
      magnitudeB += b[i] * b[i];
    }

    magnitudeA = Math.sqrt(magnitudeA);
    magnitudeB = Math.sqrt(magnitudeB);

    if (magnitudeA === 0 || magnitudeB === 0) {
      return 0;
    }

    return dotProduct / (magnitudeA * magnitudeB);
  }

  async getModelMetrics() {
    const metricsPath = path.join(process.cwd(), '..', 'ai', 'model', 'metrics.json');

    if (!fs.existsSync(metricsPath)) {
      return null;
    }

    return JSON.parse(fs.readFileSync(metricsPath, 'utf8'));
  }

  isModelLoaded(): boolean {
    return this.model !== null;
  }

  /**
   * Decide on a submission without a person: clean content is published right
   * away, anything suspicious is held as SPAM for an admin to check.
   */
  async autoModerate(
    title: string,
    body = '',
  ): Promise<{
    moderationStatus: ModerationStatus.APPROVED | ModerationStatus.SPAM;
    aiSpamScore: number;
    aiReviewNote: string;
    reviewedAt: Date | null;
  }> {
    const review = await this.reviewContent(title, body);
    if (review.decision === 'SPAM') {
      return {
        moderationStatus: ModerationStatus.SPAM,
        aiSpamScore: review.score,
        aiReviewNote: `Held by AI: ${review.note}`,
        reviewedAt: null,
      };
    }
    return {
      moderationStatus: ModerationStatus.APPROVED,
      aiSpamScore: review.score,
      aiReviewNote: `Auto-approved by AI: ${review.note}`,
      reviewedAt: new Date(),
    };
  }

  /**
   * Heuristic spam / abuse review for user-submitted content.
   * APPROVE → looks legitimate. SPAM → held for an admin.
   */
  async reviewContent(
    title: string,
    body = '',
  ): Promise<{
    decision: 'APPROVE' | 'SPAM';
    score: number;
    note: string;
  }> {
    const text = `${title || ''} ${body || ''}`.trim();
    const lower = text.toLowerCase();

    const spamKeywords = [
      'free money',
      'click here',
      'crypto',
      'viagra',
      'casino',
      'lottery winner',
      'make money fast',
      'nigerian prince',
      'bitcoin giveaway',
      'double your',
      'work from home $$$',
    ];

    let score = 0;
    const hits: string[] = [];

    for (const kw of spamKeywords) {
      if (lower.includes(kw)) {
        score += 0.25;
        hits.push(kw);
      }
    }

    // http / url spam patterns (multiple links or suspicious shorteners)
    const urlMatches = text.match(/https?:\/\/\S+/gi) || [];
    if (urlMatches.length >= 2) {
      score += 0.3;
      hits.push('multiple_urls');
    } else if (/bit\.ly|tinyurl|t\.co|goo\.gl|spam/i.test(text) && urlMatches.length >= 1) {
      score += 0.2;
      hits.push('suspicious_short_url');
    }

    // Excessive caps (ignore short strings)
    const letters = text.replace(/[^a-zA-Z]/g, '');
    if (letters.length >= 20) {
      const caps = text.replace(/[^A-Z]/g, '').length;
      const capsRatio = caps / letters.length;
      if (capsRatio > 0.6) {
        score += 0.25;
        hits.push('excessive_caps');
      }
    }

    // Repeated characters (e.g. "!!!!!!", "loooool")
    if (/(.)\1{5,}/.test(text)) {
      score += 0.2;
      hits.push('repeated_chars');
    }

    // Abusive language: one hit is enough to hold it for a person.
    const abusive = [
      'idiot',
      'stupid',
      'bastard',
      'bitch',
      'fuck',
      'shit',
      'asshole',
      'dumbass',
      'kutta',
      'kamina',
      'gadha',
      'harami',
      'bakwas',
      'ullu',
    ];
    const abuseHits = abusive.filter((w) => new RegExp(`\\b${w}`, 'i').test(lower));
    if (abuseHits.length) {
      score += 0.5;
      hits.push('abusive_language');
    }

    // Promotion: ads, WhatsApp/DM lures, "earn" pitches.
    if (
      /\b(whats ?app|dm me|inbox me|earn \d+|per day income|join (my|our) (group|channel)|promo code|discount code|buy now|followers)\b/i.test(
        text,
      )
    ) {
      score += 0.3;
      hits.push('promotion');
    }

    // Keyboard mash / gibberish: long "words" with almost no vowels.
    const words: string[] = lower.match(/[a-z]{6,}/g) ?? [];
    const mash = words.filter((w) => (w.match(/[aeiouy]/g)?.length ?? 0) / w.length < 0.15);
    if (words.length && mash.length / words.length >= 0.5) {
      score += 0.45;
      hits.push('gibberish');
    }

    // The same word over and over.
    const tokens = lower.split(/\s+/).filter((w) => w.length > 2);
    if (tokens.length >= 6) {
      const counts = new Map<string, number>();
      tokens.forEach((w) => counts.set(w, (counts.get(w) ?? 0) + 1));
      if (Math.max(...counts.values()) / tokens.length > 0.5) {
        score += 0.3;
        hits.push('repeated_words');
      }
    }

    score = Math.min(1, Number(score.toFixed(3)));

    if (score >= 0.45) {
      return {
        decision: 'SPAM',
        score,
        note: `Flagged as spam (${hits.join(', ') || 'heuristic'})`,
      };
    }

    return {
      decision: 'APPROVE',
      score,
      note: hits.length > 0 ? `Low-risk signals: ${hits.join(', ')}` : 'No spam signals detected',
    };
  }
}

// Import ComplaintStatus after the class to avoid circular dependency issues
import { ComplaintStatus } from '../common/enums';
import { In } from 'typeorm';
