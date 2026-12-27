import { BadRequestException, Body, Controller, HttpCode, Post, Res } from '@nestjs/common'
import { Public } from '@nestjs/authentication'
import { ConfigService } from '@nestjs/config'
import type { CookieOptions, Response } from 'express'
import { AuthService } from './auth.service.js'

@Controller('auth')
export class AuthController {
  private readonly cookieOptions: CookieOptions

  constructor(
    private readonly authService: AuthService,
    config: ConfigService,
  ) {
    this.cookieOptions = {
      httpOnly: true,
      secure: config.get<string>('COOKIE_SECURE') !== 'false',
      sameSite: 'lax',
      path: '/api',
    }
  }

  @Public()
  @Post('login')
  @HttpCode(204)
  async login(
    @Body() body: { email?: unknown; password?: unknown } | undefined,
    @Res({ passthrough: true }) response: Response,
  ) {
    if (
      typeof body?.email !== 'string' ||
      typeof body.password !== 'string' ||
      !body.email.trim() ||
      !body.password ||
      body.email.length > 254 ||
      body.password.length > 1024
    ) {
      throw new BadRequestException('Invalid credentials format')
    }

    const token = await this.authService.login(body.email, body.password)
    response.cookie('access_token', token, {
      ...this.cookieOptions,
      maxAge: 60 * 60 * 1000,
    })
  }

  @Public()
  @Post('logout')
  @HttpCode(204)
  logout(@Res({ passthrough: true }) response: Response) {
    response.clearCookie('access_token', this.cookieOptions)
  }
}
