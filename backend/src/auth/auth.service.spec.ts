import { Test } from '@nestjs/testing'
import { UnauthorizedException } from '@nestjs/common'
import { AuthenticationModule, PasswordHasher } from '@nestjs/authentication'
import { PrismaService } from '../prisma/prisma.service.js'
import { AuthService } from './auth.service.js'

it('accepts only valid credentials', async () => {
  const user = { id: '123', passwordHash: '' }

  const module = await Test.createTestingModule({
    imports: [
      AuthenticationModule.forRoot({
        accessToken: { key: 'test-only-key-for-auth-service-123456' },
        refreshToken: false,
      }),
    ],
    providers: [
      AuthService,
      {
        provide: PrismaService,
        useValue: {
          user: { findUnique: () => user },
        },
      },
    ],
  }).compile()

  const auth = module.get(AuthService)

  user.passwordHash = await module.get(PasswordHasher).hash('test-password')

  const email = 'user@example.com'

  await expect(auth.login(email, 'test-password')).resolves.toEqual(expect.any(String))

  await expect(auth.login(email, 'wrong')).rejects.toThrow(UnauthorizedException)

  await module.close()
})
