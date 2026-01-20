import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor() {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: process.env.JWT_SECRET || 'anpr_super_secret',
    });
  }

  /**
   * Este método se ejecuta AUTOMÁTICAMENTE
   * cada vez que un endpoint protegido recibe un JWT válido.
   */
  async validate(payload: any) {
    // ✅ Útil en desarrollo, quitar en producción si deseas
    console.log('JWT VALIDATE EJECUTADO:', payload);

    return {
      userId: payload.sub,
      role: payload.role,
    };
  }
}
