import { HttpStatus, Injectable, UnauthorizedException } from '@nestjs/common';
import type { AuthenticatedUser, Identity } from '../auth/authenticated-user';
import { ApiErrorCode } from '../common/errors/api-error.dto';
import { ApiException } from '../common/errors/api.exception';
import { isUniqueViolation } from '../database/prisma-errors';
import { PrismaService } from '../database/prisma.service';
import type { Prisma, User } from '../generated/prisma/client';
import { KeycloakAccountsService } from '../identity/keycloak-accounts.service';
import { SettingsService } from '../settings/settings.service';
import { AuthorDto } from './dto/author.dto';
import { CurrentUserDto } from './dto/current-user.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { isRegistrationAllowed } from './registration-rules';

type UserId = Pick<User, 'id'>;

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly settings: SettingsService,
    private readonly keycloakAccounts: KeycloakAccountsService,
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

  async updateProfile(
    user: AuthenticatedUser,
    { displayName, avatarUrl }: UpdateProfileDto,
  ): Promise<CurrentUserDto> {
    await this.prisma.user.update({
      where: { id: user.id },
      data: { displayName, avatarUrl },
      select: { id: true },
    });
    return this.getCurrentUser(user);
  }

  /** Keeps the row, so that requests and comments still have an author. */
  async anonymize(tx: Prisma.TransactionClient, id: string): Promise<void> {
    const { email } = await tx.user.findUniqueOrThrow({
      where: { id },
      select: { email: true },
    });
    if (email) await tx.invitation.deleteMany({ where: { email } });
    await tx.userPreferences.deleteMany({ where: { userId: id } });
    await tx.user.update({
      where: { id },
      data: {
        keycloakId: null,
        email: null,
        displayName: 'Deleted user',
        avatarUrl: null,
        deletedAt: new Date(),
      },
      select: { id: true },
    });
  }

  /** Public details only. The email stays private. */
  async getAuthors(ids: string[]): Promise<Map<string, AuthorDto>> {
    const authors = await this.prisma.user.findMany({
      where: { id: { in: ids } },
      select: { id: true, displayName: true, avatarUrl: true },
    });
    return new Map(authors.map((author) => [author.id, author]));
  }

  /** Only for sending email. Deleted accounts have no address. */
  async getEmail(id: string): Promise<string | null> {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: { email: true },
    });
    return user?.email ?? null;
  }

  private async register(identity: Identity): Promise<UserId> {
    const { keycloakId, email, displayName, isAdmin } = identity;
    // After an account is deleted, its last token stays valid for minutes.
    if (!(await this.keycloakAccounts.exists(keycloakId))) {
      throw new UnauthorizedException('This account no longer exists.');
    }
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
