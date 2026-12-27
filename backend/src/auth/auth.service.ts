import { Injectable, UnauthorizedException } from '@nestjs/common'
import { PasswordHasher, TokenService } from '@nestjs/authentication'
import { PrismaService } from '../prisma/prisma.service.js'

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly hasher: PasswordHasher,
    private readonly tokens: TokenService,
  ) {}

  async login(email: string, password: string) {
    const user = await this.prisma.user.findUnique({
      where: { email: email.trim().toLowerCase() },
      select: { id: true, passwordHash: true },
    })

    const valid = await this.hasher.verify(password, user?.passwordHash)

    if (!user || !valid) {
      throw new UnauthorizedException('Invalid email or password')
    }

    const { accessToken } = await this.tokens.issue(user.id, {
      method: 'pwd',
    })

    return accessToken
  }

  async getCurrentUser(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        name: true,
      },
    })

    if (!user) {
      throw new UnauthorizedException()
    }

    return user
  }
}
