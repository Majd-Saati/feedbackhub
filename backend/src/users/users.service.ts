import { HttpStatus, Injectable } from '@nestjs/common';
import type { AuthenticatedUser, Identity } from '../auth/authenticated-user';
import { ApiErrorCode } from '../common/errors/api-error.dto';
import { ApiException } from '../common/errors/api.exception';
import { isUniqueViolation } from '../database/prisma-errors';
import { PrismaService } from '../database/prisma.service';
import type { User } from '../generated/prisma/client';
import { SettingsService } from '../settings/settings.service';
import { AuthorDto } from './dto/author.dto';
import { CurrentUserDto } from './dto/current-user.dto';
import { isRegistrationAllowed } from './registration-rules';

type UserId = Pick<User, 'id'>;

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly settings: SettingsService,
  ) {}

  /** The registration policy applies to new users only. */
  async findOrRegister(identity: Identity): Promise<UserId> {
    const { keycloakId, email } = identity;
    const user = await this.prisma.user.findUnique({
      where: { keycloakId },
      select: { id: true, email: true },
    });
    if (!user) return this.register(identity);
    if (user.email === email) return user;

    return this.prisma.user.update({
      where: { keycloakId },
      data: { email },
      select: { id: true },
    });
  }

  async getCurrentUser(user: AuthenticatedUser): Promise<CurrentUserDto> {
    const { id, email, isAdmin } = user;
    const profile = await this.prisma.user.findUniqueOrThrow({
      where: { id },
      select: { displayName: true, avatarUrl: true },
    });
    return { id, email, isAdmin, ...profile };
  }

  /** Public details only. The email stays private. */
  async getAuthors(ids: string[]): Promise<Map<string, AuthorDto>> {
    const authors = await this.prisma.user.findMany({
      where: { id: { in: ids } },
      select: { id: true, displayName: true, avatarUrl: true },
    });
    return new Map(authors.map((author) => [author.id, author]));
  }

  private async register(identity: Identity): Promise<UserId> {
    const { keycloakId, email, displayName, isAdmin } = identity;
    const openInvitation = { email, acceptedAt: null };
    const [settings, invitations] = await Promise.all([
      this.settings.getMany([
        'registration.policy',
        'registration.allowedDomains',
      ]),
      this.prisma.invitation.count({ where: openInvitation }),
    ]);

    const attempt = { email, isAdmin, isInvited: invitations > 0 };
    if (
      !isRegistrationAllowed(
        attempt,
        settings['registration.policy'],
        settings['registration.allowedDomains'],
      )
    ) {
      throw new ApiException(
        HttpStatus.FORBIDDEN,
        ApiErrorCode.RegistrationNotAllowed,
        'Registration is limited. Ask an admin for an invitation.',
      );
    }

    try {
      const [user] = await this.prisma.$transaction([
        this.prisma.user.create({
          data: { keycloakId, email, displayName },
          select: { id: true },
        }),
        this.prisma.invitation.updateMany({
          where: openInvitation,
          data: { acceptedAt: new Date() },
        }),
      ]);
      return user;
    } catch (error) {
      if (!isUniqueViolation(error)) throw error;
      return this.resolveDuplicate(identity);
    }
  }

  /** The first page load can send several requests, which register together. */
  private async resolveDuplicate({ keycloakId }: Identity): Promise<UserId> {
    const user = await this.prisma.user.findUnique({
      where: { keycloakId },
      select: { id: true },
    });
    if (user) return user;

    // Linking by email could hand an old account to a new owner of the address.
    throw new ApiException(
      HttpStatus.CONFLICT,
      ApiErrorCode.EmailAlreadyUsed,
      'This email already belongs to another account. Contact an admin.',
    );
  }
}
