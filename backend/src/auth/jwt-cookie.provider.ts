import { Injectable, type ExecutionContext } from '@nestjs/common'
import { AuthenticationRegistry, JwtBearerProvider, type JwtClaims } from '@nestjs/authentication'
import { parse } from 'cookie'

@Injectable()
export class JwtCookieProvider extends JwtBearerProvider<{ id: string }> {
  constructor(registry: AuthenticationRegistry) {
    super()
    registry.registerProvider(this)
  }

  protected override header(context: ExecutionContext, name: string): string | undefined {
    if (name !== 'authorization') {
      return super.header(context, name)
    }

    const token = parse(super.header(context, 'cookie') ?? '').access_token
    return token ? `Bearer ${token}` : undefined
  }

  protected override validate(claims: JwtClaims) {
    return claims.sub ? { id: claims.sub } : null
  }
}
