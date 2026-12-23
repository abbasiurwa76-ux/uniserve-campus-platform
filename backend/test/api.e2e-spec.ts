/**
 * API tests required by the lab guidelines: valid/invalid login, missing
 * fields, unauthorized, forbidden, invalid id, not found, plus the
 * object-level access control (IDOR) and complaint workflow.
 *
 * Needs a migrated PostgreSQL database (see backend/.env or the CI workflow).
 * Each run uses fresh random e-mail addresses, so it can be re-run safely.
 */
import { Test } from '@nestjs/testing';
import { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { randomUUID } from 'crypto';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
import { Booking } from '../src/database/entities/booking.entity';
import { Facility } from '../src/database/entities/facility.entity';

jest.setTimeout(60_000);

describe('UniServe API (e2e)', () => {
  let app: NestExpressApplication;
  const run = randomUUID().slice(0, 8);
  const password = 'Password123';

  const alice = { name: 'Alice Test', email: `alice.${run}@e2e.test`, password };
  const bob = { name: 'Bob Test', email: `bob.${run}@e2e.test`, password };
  let aliceToken: string;
  let bobToken: string;
  let complaintId: string;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication<NestExpressApplication>();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app?.close();
  });

  const api = () => request(app.getHttpServer());

  // ---------------------------------------------------------------- auth

  describe('Authentication', () => {
    it('registers a student (201) and never exposes the password', async () => {
      const res = await api().post('/api/auth/register').send(alice).expect(201);
      expect(res.body.user.role).toBe('STUDENT');
      expect(res.body.user.password).toBeUndefined();
      expect(res.body.accessToken).toBeDefined();
      aliceToken = res.body.accessToken;

      const res2 = await api().post('/api/auth/register').send(bob).expect(201);
      bobToken = res2.body.accessToken;
    });

    it('ignores privilege escalation: a "role" field is rejected (400)', async () => {
      await api()
        .post('/api/auth/register')
        .send({ ...alice, email: `evil.${run}@e2e.test`, role: 'ADMIN' })
        .expect(400);
    });

    it('rejects a duplicate email (409)', async () => {
      await api().post('/api/auth/register').send(alice).expect(409);
    });

    it('rejects missing fields with field messages (400)', async () => {
      const res = await api().post('/api/auth/register').send({ email: 'x@e2e.test' }).expect(400);
      expect(Array.isArray(res.body.message)).toBe(true);
      expect(res.body.message.join(' ')).toMatch(/name|password/i);
    });

    it('rejects a weak password (400)', async () => {
      await api()
        .post('/api/auth/register')
        .send({ name: 'Weak Pass', email: `weak.${run}@e2e.test`, password: 'password' })
        .expect(400);
    });

    it('valid login returns tokens (200)', async () => {
      const res = await api()
        .post('/api/auth/login')
        .send({ email: alice.email, password })
        .expect(200);
      expect(res.body.accessToken).toBeDefined();
      expect(res.body.refreshToken).toBeDefined();
    });

    it('invalid login returns 401 with a generic message', async () => {
      const wrong = await api()
        .post('/api/auth/login')
        .send({ email: alice.email, password: 'WrongPass123' })
        .expect(401);
      const unknown = await api()
        .post('/api/auth/login')
        .send({ email: `nobody.${run}@e2e.test`, password: 'WrongPass123' })
        .expect(401);
      expect(wrong.body.message).toBe(unknown.body.message);
    });

    it('password reset request never leaks a token', async () => {
      const res = await api().post('/api/auth/password-reset/request').send({ email: alice.email });
      expect([200, 201]).toContain(res.status);
      expect(JSON.stringify(res.body)).not.toMatch(/eyJ|token/i);
    });
  });

  // ---------------------------------------------------------------- authz

  describe('Authorization', () => {
    it('no token -> 401', async () => {
      await api().get('/api/complaints').expect(401);
    });

    it('garbage token -> 401', async () => {
      await api().get('/api/complaints').set('Authorization', 'Bearer not.a.jwt').expect(401);
    });

    it('student calling an admin endpoint -> 403', async () => {
      await api().get('/api/users').set('Authorization', `Bearer ${aliceToken}`).expect(403);
    });

    it('student changing a complaint status -> 403', async () => {
      await api()
        .patch(`/api/complaints/${randomUUID()}/status`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ status: 'RESOLVED' })
        .expect(403);
    });
  });

  // ---------------------------------------------------------------- complaints

  describe('Complaints', () => {
    it('creates a complaint and the AI classifies it (201)', async () => {
      const res = await api()
        .post('/api/complaints')
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({
          title: 'WiFi not working in the library',
          description:
            'The internet connection on the second floor of the library keeps dropping every few minutes.',
          location: 'Library, 2nd floor',
        })
        .expect(201);
      complaintId = res.body.id;
      expect(res.body.status).toBe('SUBMITTED');
      expect(res.body.predictedDepartment ?? res.body.department?.name).toBeDefined();
    });

    it('rejects a too-short description (400)', async () => {
      await api()
        .post('/api/complaints')
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ title: 'Broken', description: 'short' })
        .expect(400);
    });

    it('invalid id format -> 400', async () => {
      await api()
        .get('/api/complaints/not-a-uuid')
        .set('Authorization', `Bearer ${aliceToken}`)
        .expect(400);
    });

    it('unknown id -> 404', async () => {
      await api()
        .get(`/api/complaints/${randomUUID()}`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .expect(404);
    });

    it("another student cannot read Alice's complaint (IDOR -> 404)", async () => {
      await api()
        .get(`/api/complaints/${complaintId}`)
        .set('Authorization', `Bearer ${bobToken}`)
        .expect(404);
    });

    it("Bob's list does not contain Alice's complaint", async () => {
      const res = await api()
        .get('/api/complaints')
        .set('Authorization', `Bearer ${bobToken}`)
        .expect(200);
      expect(res.body.data.map((c: { id: string }) => c.id)).not.toContain(complaintId);
    });

    it('owner can comment (201); students cannot post internal notes (403)', async () => {
      await api()
        .post(`/api/complaints/${complaintId}/comments`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ content: 'Any update on this?' })
        .expect(201);
      await api()
        .post(`/api/complaints/${complaintId}/comments`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ content: 'Sneaky internal note', isInternal: true })
        .expect(403);
    });
  });

  // ---------------------------------------------------------------- other modules

  describe('Campus services', () => {
    it('dashboard stats are role-aware', async () => {
      const res = await api()
        .get('/api/dashboard/stats')
        .set('Authorization', `Bearer ${aliceToken}`)
        .expect(200);
      expect(res.body.scope).toBe('personal');
      expect(res.body.complaints.total).toBeGreaterThanOrEqual(1);
    });

    it('lost & found: report, then the reporter cannot claim their own item', async () => {
      const today = new Date().toISOString().slice(0, 10);
      const item = await api()
        .post('/api/lost-found')
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({
          type: 'FOUND',
          title: 'Blue water bottle',
          description: 'Found near the cafeteria entrance after lunch.',
          category: 'OTHER',
          location: 'Cafeteria',
          occurredOn: today,
        })
        .expect(201);

      await api()
        .post(`/api/lost-found/${item.body.id}/claim`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ message: 'This is my bottle, it has my name on it.' })
        .expect(400);

      await api()
        .post(`/api/lost-found/${item.body.id}/claim`)
        .set('Authorization', `Bearer ${bobToken}`)
        .send({ message: 'It is mine, it has a dent on the bottom and a sticker.' })
        .expect(201);
    });

    it('lost & found rejects SVG images (XSS vector)', async () => {
      await api()
        .post('/api/lost-found')
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({
          type: 'LOST',
          title: 'Wallet',
          description: 'Brown leather wallet lost near the library.',
          category: 'ACCESSORIES',
          location: 'Library',
          occurredOn: new Date().toISOString().slice(0, 10),
          imageUrl: 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=',
        })
        .expect(400);
    });

    it('transport: rejects too many passengers for a car', async () => {
      const departure = new Date(Date.now() + 3 * 86_400_000).toISOString();
      await api()
        .post('/api/transport')
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({
          vehicleType: 'CAR',
          pickupLocation: 'Main Gate',
          destination: 'Airport',
          departureTime: departure,
          passengers: 10,
          purpose: 'Conference delegation pickup',
        })
        .expect(400);
    });

    it("bookings: another student's booking looks missing (404) and only the owner can cancel", async () => {
      // Its own facility, so the test needs no seed data and the slot is always free.
      const db = app.get(DataSource);
      const facility = await db
        .getRepository(Facility)
        .save({ name: `E2E Room ${run}`, type: 'Room', capacity: 10 });

      try {
        const start = new Date();
        start.setDate(start.getDate() + 14);
        start.setHours(10, 0, 0, 0);
        const booking = await api()
          .post('/api/bookings')
          .set('Authorization', `Bearer ${aliceToken}`)
          .send({
            facilityId: facility.id,
            startTime: start.toISOString(),
            endTime: new Date(start.getTime() + 3_600_000).toISOString(),
            purpose: 'E2E study group session',
          })
          .expect(201);

        await api()
          .get(`/api/bookings/${booking.body.id}`)
          .set('Authorization', `Bearer ${bobToken}`)
          .expect(404);
        await api()
          .delete(`/api/bookings/${booking.body.id}`)
          .set('Authorization', `Bearer ${bobToken}`)
          .expect(404);
        const cancelled = await api()
          .delete(`/api/bookings/${booking.body.id}`)
          .set('Authorization', `Bearer ${aliceToken}`)
          .expect(200);
        expect(cancelled.body.status).toBe('CANCELLED');
      } finally {
        await db.getRepository(Booking).delete({ facilityId: facility.id });
        await db.getRepository(Facility).delete(facility.id);
      }
    });

    it('transport: student cannot approve requests (403)', async () => {
      await api()
        .patch(`/api/transport/${randomUUID()}/approve`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ vehicleNumber: 'LEA-1234', driverName: 'Driver', driverPhone: '0300-1234567' })
        .expect(403);
    });
  });
});
