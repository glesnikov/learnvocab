import type { INestApplication } from '@nestjs/common'
import { AuthenticationModule, PasswordHasher } from '@nestjs/authentication'
import { ConfigService } from '@nestjs/config'
import { Test } from '@nestjs/testing'
import request from 'supertest'
import type { App } from 'supertest/types.js'
import { PrismaService } from '../prisma/prisma.service.js'
import { AuthModule } from './auth.module.js'

describe('AuthController', () => {
  let app: INestApplication<App>
  const credentials = { email: 'user@example.com', password: 'test-password' }

  beforeAll(async () => {
    const user = { id: '123', passwordHash: '' }
    const module = await Test.createTestingModule({
      imports: [
        AuthenticationModule.forRoot({
          accessToken: { key: 'test-only-key-for-auth-controller-123456', ttl: '1h' },
          refreshToken: false,
        }),
        AuthModule,
      ],
    })
      .overrideProvider(PrismaService)
      .useValue({ user: { findUnique: () => user } })
      .useMocker((token) => (token === ConfigService ? { get: () => undefined } : undefined))
      .compile()

    app = module.createNestApplication()
    app.setGlobalPrefix('api')
    await app.init()
    user.passwordHash = await app.get(PasswordHasher).hash(credentials.password)
  })

  afterAll(async () => {
    await app.close()
  })

  it('sets a secure one-hour cookie by default', async () => {
    const result = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send(credentials)
      .expect(204)
    const cookie = result.get('Set-Cookie')?.[0]
    expect(cookie).toMatch(/^access_token=[^.]+\.[^.]+\.[^;]+;/)
    for (const option of ['HttpOnly', 'Secure', 'Path=/api', 'SameSite=Lax', 'Max-Age=3600']) {
      expect(cookie).toContain(option)
    }
  })

  it('rejects invalid credentials without setting a cookie', async () => {
    const result = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ ...credentials, password: 'wrong' })
      .expect(401)
    expect(result.get('Set-Cookie')).toBeUndefined()
  })

  it('rejects malformed credentials', () =>
    request(app.getHttpServer()).post('/api/auth/login').send({ email: 42 }).expect(400))

  it('clears even an invalid cookie on logout', async () => {
    const result = await request(app.getHttpServer())
      .post('/api/auth/logout')
      .set('Cookie', 'access_token=invalid')
      .expect(204)
    const cookie = result.get('Set-Cookie')?.[0]
    expect(cookie).toMatch(/^access_token=;/)
    expect(cookie).toContain('Path=/api')
    expect(cookie).toContain('Expires=Thu, 01 Jan 1970')
  })
})
