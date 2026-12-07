import { Body, Controller, Get, Header, HttpCode, Post, Req, Res, UseGuards } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  ApiBearerAuth,
  ApiCookieAuth,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import type { Request, Response } from 'express';
import {
  AuthenticatedAdmin,
  CurrentUser,
} from '../../../../common/decorators/current-user.decorator';
import { JwtGuard } from '../../../../common/guards/jwt.guard';
import { requestContext } from '../../../../common/http/request-context';
import {
  LOGIN_RATE_LIMIT,
  RateLimit,
  RateLimitGuard,
} from '../../../../common/rate-limit/rate-limit.guard';
import { AuthService } from '../../application/auth.service';
import { REFRESH_COOKIE_NAME, REFRESH_TTL_SECONDS } from '../../infrastructure/auth.config';
import { LoginDto } from './dto/login.dto';
import { refreshCookie, refreshCookieOptions } from './refresh-cookie';

@ApiTags('Auth')
@ApiUnauthorizedResponse({
  description: 'Invalid credentials, missing token, or expired/revoked session',
})
@Controller('auth')
export class AuthController {
  private readonly cookieOptions: ReturnType<typeof refreshCookieOptions>;

  constructor(
    private readonly auth: AuthService,
    config: ConfigService,
  ) {
    this.cookieOptions = refreshCookieOptions(config);
  }

  @Post('login')
  @UseGuards(RateLimitGuard)
  @RateLimit(LOGIN_RATE_LIMIT)
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  @ApiOperation({
    summary: 'Log in; receive a 15-minute access JWT and a 7-day httpOnly refresh cookie',
    description:
      'Limited to 5 attempts per minute per IP, in memory. Includes invalid submissions.',
  })
  @ApiTooManyRequestsResponse({
    description: '5 attempts per minute per IP; Retry-After header is seconds',
  })
  @ApiOkResponse({
    description:
      'accessToken, tokenType, expiresIn (seconds), and user; refresh_token via Set-Cookie',
  })
  async login(
    @Body() input: LoginDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const session = await this.auth.login(input.email, input.password, requestContext(req));
    res.cookie(REFRESH_COOKIE_NAME, session.refreshToken, {
      ...this.cookieOptions,
      maxAge: REFRESH_TTL_SECONDS * 1000,
    });
    return session.response;
  }

  @Post('refresh')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  @ApiCookieAuth('refresh_token')
  @ApiOperation({
    summary: 'Consume and rotate the refresh cookie; receive current roles and permissions',
  })
  @ApiOkResponse({
    description: 'Same body and cookie as login; previous refresh token is revoked',
  })
  async refresh(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    try {
      const session = await this.auth.refresh(refreshCookie(req), requestContext(req));
      res.cookie(REFRESH_COOKIE_NAME, session.refreshToken, {
        ...this.cookieOptions,
        maxAge: REFRESH_TTL_SECONDS * 1000,
      });
      return session.response;
    } catch (error) {
      res.clearCookie(REFRESH_COOKIE_NAME, this.cookieOptions);
      throw error;
    }
  }

  @Post('logout')
  @UseGuards(JwtGuard)
  @ApiBearerAuth()
  @ApiNoContentResponse({ description: 'Refresh token revoked and cookie cleared' })
  @HttpCode(204)
  async logout(
    @CurrentUser() user: AuthenticatedAdmin,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    await this.auth.logout(user.id, refreshCookie(req), requestContext(req));
    res.clearCookie(REFRESH_COOKIE_NAME, this.cookieOptions);
  }
}

@ApiTags('Auth')
@ApiBearerAuth()
@UseGuards(JwtGuard)
@Controller('admin')
export class AdminMeController {
  constructor(private readonly auth: AuthService) {}

  @Get('me')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Current admin profile, roles, and flattened permissions' })
  me(@CurrentUser() user: AuthenticatedAdmin) {
    return this.auth.me(user.id);
  }
}
