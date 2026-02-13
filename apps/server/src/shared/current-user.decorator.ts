import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export interface JwtUser {
  uid: string;
  nickname: string;
}

export const CurrentUser = createParamDecorator((_: unknown, ctx: ExecutionContext): JwtUser => {
  const request = ctx.switchToHttp().getRequest<{ user: JwtUser }>();
  return request.user;
});

