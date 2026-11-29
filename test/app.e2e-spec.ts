/**
 * End-to-end test against a real MongoDB. Runs when MONGO_URI is set
 * (CI starts a MongoDB service container); skipped otherwise.
 */
import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { getConnectionToken } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';
import type { Connection } from 'mongoose';
import request from 'supertest';

const run = process.env.MONGO_URI ? describe : describe.skip;

run('Rental Management API (e2e)', () => {
  let app: INestApplication;
  let http: ReturnType<typeof request>;
  let token: string;

  beforeAll(async () => {
    process.env.JWT_SECRET ??= 'e2e-secret-that-is-definitely-longer-than-32-chars';
    process.env.OVERDUE_GRACE_DAYS = '0';
    const { AppModule } = await import('../src/app.module.js');
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api/v1', { exclude: ['health'] });
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    await app.init();
    await app.get<Connection>(getConnectionToken()).dropDatabase();
    http = request(app.getHttpServer());
  });

  afterAll(async () => {
    await app?.close();
  });

  const auth = () => ({ Authorization: `Bearer ${token}` });

  it('reports health without auth', async () => {
    const res = await http.get('/health').expect(200);
    expect(res.body).toMatchObject({ status: 'ok', mongo: 'up' });
  });

  it('rejects requests without a token', async () => {
    await http.get('/api/v1/properties').expect(401);
  });

  it('registers and logs in', async () => {
    await http
      .post('/api/v1/auth/register')
      .send({ email: 'owner@example.com', password: 'S3cure-password!', fullName: 'Ayşe Yılmaz' })
      .expect(201);
    const res = await http
      .post('/api/v1/auth/login')
      .send({ email: 'owner@example.com', password: 'S3cure-password!' })
      .expect(200);
    token = res.body.accessToken;
    expect(token).toBeTruthy();
  });

  it('runs the full rent flow: property → tenant → lease → payment → reports', async () => {
    const property = await http
      .post('/api/v1/properties')
      .set(auth())
      .send({ title: 'Moda 2+1', type: 'apartment', address: 'Moda Cad. 10', city: 'İstanbul', rooms: '2+1' })
      .expect(201);

    const tenant = await http
      .post('/api/v1/tenants')
      .set(auth())
      .send({ fullName: 'Mehmet Demir', phone: '+905551112233' })
      .expect(201);

    const lease = await http
      .post('/api/v1/leases')
      .set(auth())
      .send({
        propertyId: property.body._id,
        tenantId: tenant.body._id,
        startDate: '2026-01-01',
        endDate: '2026-12-31',
        monthlyRent: 2_500_000,
        dueDay: 5,
      })
      .expect(201);

    // Same property, overlapping dates
    await http
      .post('/api/v1/leases')
      .set(auth())
      .send({
        propertyId: property.body._id,
        tenantId: tenant.body._id,
        startDate: '2026-06-01',
        endDate: '2027-05-31',
        monthlyRent: 2_500_000,
        dueDay: 5,
      })
      .expect(409);

    const installments = await http.get(`/api/v1/installments?leaseId=${lease.body._id}`).set(auth()).expect(200);
    expect(installments.body).toHaveLength(12);

    const payment = await http
      .post(`/api/v1/leases/${lease.body._id}/payments`)
      .set(auth())
      .send({ amount: 3_000_000, method: 'bank_transfer', paidAt: '2026-01-04' })
      .expect(201);
    expect(payment.body.allocations).toHaveLength(2);
    expect(payment.body.unallocated).toBe(0);

    const after = await http.get(`/api/v1/installments?leaseId=${lease.body._id}`).set(auth()).expect(200);
    expect(after.body[0]).toMatchObject({ period: '2026-01', paidAmount: 2_500_000, status: 'paid' });
    expect(after.body[1]).toMatchObject({ period: '2026-02', paidAmount: 500_000 });

    await http
      .post('/api/v1/expenses')
      .set(auth())
      .send({ propertyId: property.body._id, category: 'dues', amount: 150_000, date: '2026-01-10' })
      .expect(201);

    const report = await http.get('/api/v1/reports/income-expense?year=2026').set(auth()).expect(200);
    expect(report.body.months[0]).toMatchObject({ month: '2026-01', income: 3_000_000, expense: 150_000 });
    expect(report.body.totals.net).toBe(2_850_000);

    const dashboard = await http.get('/api/v1/reports/dashboard').set(auth()).expect(200);
    expect(dashboard.body).toMatchObject({ properties: 1, activeLeases: 1, occupancyRate: 1 });
  });

  it('isolates data between owners', async () => {
    const other = await http
      .post('/api/v1/auth/register')
      .send({ email: 'other@example.com', password: 'An0ther-password!', fullName: 'Other Owner' })
      .expect(201);
    const res = await http
      .get('/api/v1/properties')
      .set({ Authorization: `Bearer ${other.body.accessToken}` })
      .expect(200);
    expect(res.body).toEqual([]);
  });

  it('validates input', async () => {
    const res = await http
      .post('/api/v1/properties')
      .set(auth())
      .send({ title: 'x', type: 'castle', address: 'a', city: 'b', hacked: true })
      .expect(400);
    expect(JSON.stringify(res.body.message)).toMatch(/type|hacked/);
  });
});
