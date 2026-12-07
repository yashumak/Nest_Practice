import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Request } from 'express';
import { AuthenticatedUser } from './authenticated-user.js';

type AuthenticatedHttpRequest = Request & { user?: AuthenticatedUser };

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly jwt: JwtService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context
      .switchToHttp()
      .getRequest<AuthenticatedHttpRequest>();
    const authorization = request.headers.authorization;
    const token = /^Bearer\s+([^\s]+)$/i.exec(authorization ?? '')?.[1];

    if (!token) {
      throw new UnauthorizedException('A bearer access token is required');
    }

    try {
      const claims = await this.jwt.verifyAsync<AuthenticatedUser>(token);

      if (
        typeof claims.sub !== 'string' ||
        typeof claims.email !== 'string' ||
        !claims.sub
      ) {
        throw new UnauthorizedException('Invalid access token');
      }

      request.user = { sub: claims.sub, email: claims.email };
      return true;
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }

      throw new UnauthorizedException('Invalid or expired access token');
    }
  }
}
