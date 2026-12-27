import { Module } from '@nestjs/common'
import { PrismaModule } from '../prisma/prisma.module.js'
import { AuthService } from './auth.service.js'
import { AuthController } from './auth.controller.js'
import { JwtCookieProvider } from './jwt-cookie.provider.js'

@Module({
  imports: [PrismaModule],
  providers: [AuthService, JwtCookieProvider],
  controllers: [AuthController],
})
export class AuthModule {}
