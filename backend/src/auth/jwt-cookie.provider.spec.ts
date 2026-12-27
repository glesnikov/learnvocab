import { Controller, Get, type INestApplication } from '@nestjs/common'
import { AuthenticationModule, CurrentUser, TokenService } from '@nestjs/authentication'
import { Test } from '@nestjs/testing'
import request from 'supertest'
import type { App } from 'supertest/types.js'
import { JwtCookieProvider } from './jwt-cookie.provider.js'

@Controller()
class TestController {
  @Get()
  me(@CurrentUser() user: { id: string }) {
    return user
  }
}

describe('JwtCookieProvider', () => {
  let app: INestApplication<App>
  let token: string

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [
        AuthenticationModule.forRoot({
          accessToken: { key: 'test-only-key-for-cookie-provider-123456' },
          refreshToken: false,
        }),
      ],
      controllers: [TestController],
      providers: [JwtCookieProvider],
    }).compile()

    app = module.createNestApplication()
    await app.init()
    token = (await app.get(TokenService).issue('123', { method: 'pwd' })).accessToken
  })

  afterAll(async () => {
    await app.close()
  })

  it('returns the subject of a verified cookie', () =>
    request(app.getHttpServer())
      .get('/')
      .set('Cookie', `theme=dark; access_token=${token}`)
      .expect(200, { id: '123' }))

  it('rejects a tampered cookie', () =>
    request(app.getHttpServer()).get('/').set('Cookie', `access_token=${token}invalid`).expect(401))

  it('rejects requests without credentials', () =>
    request(app.getHttpServer()).get('/').expect(401))

  it('ignores a Bearer header without a cookie', () =>
    request(app.getHttpServer()).get('/').set('Authorization', `Bearer ${token}`).expect(401))
})
