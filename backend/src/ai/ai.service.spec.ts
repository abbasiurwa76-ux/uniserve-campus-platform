import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { AiService } from './ai.service';
import { Complaint } from '../database/entities/complaint.entity';
import { Department } from '../database/entities/department.entity';
import * as fs from 'fs';
import * as path from 'path';

/** Private helpers exercised directly by these unit tests. */
interface AiInternals {
  preprocessText(text: string): string;
  predictPriority(text: string): string;
  cosineSimilarity(a: number[], b: number[]): number;
}

describe('AiService', () => {
  let service: AiService;

  const mockComplaintRepository = {
    find: jest.fn(),
  };

  const mockDepartmentRepository = {
    findOne: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AiService,
        {
          provide: getRepositoryToken(Complaint),
          useValue: mockComplaintRepository,
        },
        {
          provide: getRepositoryToken(Department),
          useValue: mockDepartmentRepository,
        },
      ],
    }).compile();

    service = module.get<AiService>(AiService);

    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('classifyComplaint', () => {
    it('should return null if model not loaded', async () => {
      const result = await service.classifyComplaint('Test title', 'Test description');

      expect(result).toBeNull();
    });

    it('should preprocess text correctly', () => {
      const text = 'WiFi NOT Working! 123 Please help...';
      const processed = (service as unknown as AiInternals).preprocessText(text);

      // Should be lowercase, no punctuation, no numbers, no stopwords
      expect(processed).not.toContain('NOT');
      expect(processed).not.toContain('!');
      expect(processed).not.toContain('123');
      expect(processed).not.toContain('the');
      expect(processed.toLowerCase()).toBe(processed);
    });

    it('should predict priority based on keywords', () => {
      const urgentText = 'URGENT: System down immediately!';
      const highText = 'Important issue with broken equipment';
      const mediumText = 'Need help with something';
      const lowText = 'Minor issue, could wait';

      expect((service as unknown as AiInternals).predictPriority(urgentText)).toBe('URGENT');
      expect((service as unknown as AiInternals).predictPriority(highText)).toBe('HIGH');
      expect((service as unknown as AiInternals).predictPriority(mediumText)).toBe('MEDIUM');
      expect((service as unknown as AiInternals).predictPriority(lowText)).toBe('LOW');
    });
  });

  describe('parity test', () => {
    it('should match Python predictions on test cases', async () => {
      // Load parity test cases
      const parityPath = path.join(process.cwd(), '..', 'ai', 'model', 'parity_test_cases.json');

      if (!fs.existsSync(parityPath)) {
        console.log('⚠️  Parity test cases not found, skipping test');
        return;
      }

      const testCases = JSON.parse(fs.readFileSync(parityPath, 'utf8'));

      // Mock department repository
      mockDepartmentRepository.findOne.mockResolvedValue({
        id: 'mock-dept-id',
        name: 'IT Department',
      });

      let matches = 0;
      let total = 0;

      for (const testCase of testCases) {
        const result = await service.classifyComplaint(testCase.text, '');

        if (result) {
          total++;
          if (result.department === testCase.expected_department) {
            matches++;
          } else {
            console.log(
              `Mismatch: Expected ${testCase.expected_department}, got ${result.department}`,
            );
          }
        }
      }

      if (total > 0) {
        const accuracy = matches / total;
        console.log(
          `TypeScript/Python parity: ${matches}/${total} (${(accuracy * 100).toFixed(1)}%)`,
        );

        // Should match at least 80% of Python predictions
        expect(accuracy).toBeGreaterThanOrEqual(0.8);
      }
    });
  });

  describe('cosineSimilarity', () => {
    it('should return 1 for identical vectors', () => {
      const v1 = [1, 2, 3, 4, 5];
      const v2 = [1, 2, 3, 4, 5];

      const similarity = (service as unknown as AiInternals).cosineSimilarity(v1, v2);

      expect(similarity).toBeCloseTo(1.0, 2);
    });

    it('should return 0 for orthogonal vectors', () => {
      const v1 = [1, 0, 0];
      const v2 = [0, 1, 0];

      const similarity = (service as unknown as AiInternals).cosineSimilarity(v1, v2);

      expect(similarity).toBeCloseTo(0.0, 2);
    });

    it('should handle zero vectors', () => {
      const v1 = [0, 0, 0];
      const v2 = [1, 2, 3];

      const similarity = (service as unknown as AiInternals).cosineSimilarity(v1, v2);

      expect(similarity).toBe(0);
    });
  });

  describe('autoModerate', () => {
    it('publishes a normal complaint straight away', async () => {
      const r = await service.autoModerate(
        'Projector not working in Room 204',
        'The projector in Block B room 204 shows no signal since Monday morning.',
      );
      expect(r.moderationStatus).toBe('APPROVED');
      expect(r.aiReviewNote).toMatch(/^Auto-approved by AI/);
      expect(r.reviewedAt).toBeInstanceOf(Date);
    });

    it('holds spam with links and money lures', async () => {
      const r = await service.autoModerate(
        'FREE MONEY click here',
        'Win crypto now http://a.example http://b.example',
      );
      expect(r.moderationStatus).toBe('SPAM');
      expect(r.aiSpamScore).toBeGreaterThanOrEqual(0.45);
      expect(r.aiReviewNote).toMatch(/^Held by AI/);
      expect(r.reviewedAt).toBeNull();
    });

    it('holds abusive language, including Roman Urdu', async () => {
      const r = await service.autoModerate(
        'Teacher review',
        'This course is bakwas and he is an idiot',
      );
      expect(r.moderationStatus).toBe('SPAM');
      expect(r.aiReviewNote).toContain('abusive_language');
    });

    it('holds keyboard-mash gibberish', async () => {
      const r = await service.autoModerate('asdfghjkl qwrtzxcv', 'zxcvbnm qwrtyp');
      expect(r.moderationStatus).toBe('SPAM');
      expect(r.aiReviewNote).toContain('gibberish');
    });
  });
});
