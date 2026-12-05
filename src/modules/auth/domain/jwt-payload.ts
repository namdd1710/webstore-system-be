export interface AccessPayload {
  sub: string;
  email: string;
  roles: string[];
  permissions: string[];
  jti: string;
  tokenType: 'access';
  iat?: number;
  exp?: number;
}

export interface RefreshPayload {
  sub: string;
  jti: string;
  tokenType: 'refresh';
  iat?: number;
  exp?: number;
}
