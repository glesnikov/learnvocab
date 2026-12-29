import { Test, TestingModule } from '@nestjs/testing'
import { INestApplication } from '@nestjs/common'
import request from 'supertest'
import { App } from 'supertest/types.js'
import { AppModule } from './../src/app.module.js'
import { PrismaService } from '../src/prisma/prisma.service.js'

describe('AppController (e2e)', () => {
  let app: INestApplication<App>

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue({})
      .compile()

    app = moduleFixture.createNestApplication()
    app.setGlobalPrefix('api')
    app.enableCsrfProtection()
    await app.init()
  })

  it('/api (GET)', () => {
    return request(app.getHttpServer()).get('/api').expect(200).expect('Hello World!')
  })

  it('allows same-origin browser requests', async () => {
    await request(app.getHttpServer())
      .post('/api/auth/logout')
      .set('Sec-Fetch-Site', 'same-origin')
      .expect(204)
  })

  it.each(['login', 'logout'])('rejects cross-site %s before authentication', async (route) => {
    await request(app.getHttpServer())
      .post('/api/auth/' + route)
      .set('Sec-Fetch-Site', 'cross-site')
      .expect(403)
  })

  it.each([
    ['https://learnvocab.app', 204],
    ['https://learnvocab.app.example.org', 403],
    ['null', 403],
  ] as const)('checks Origin %s against Host without Fetch Metadata', async (origin, status) => {
    await request(app.getHttpServer())
      .post('/api/auth/logout')
      .set('Host', 'learnvocab.app')
      .set('Origin', origin)
      .expect(status)
  })

  it('allows clients without browser origin headers', async () => {
    await request(app.getHttpServer()).post('/api/auth/logout').expect(204)
  })

  afterEach(async () => {
    await app.close()
  })
})
