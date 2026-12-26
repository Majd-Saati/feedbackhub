import { HttpStatus, Injectable } from '@nestjs/common';
import { ApiErrorCode } from '../common/errors/api-error.dto';
import { ApiException } from '../common/errors/api.exception';
import { PageQueryDto } from '../common/pagination/page-query.dto';
import { isUniqueViolation } from '../database/prisma-errors';
import { PrismaService } from '../database/prisma.service';
import { InvitationDto } from './dto/invitation.dto';
import { InvitationsPageDto } from './dto/invitations-page.dto';

const invitationFields = {
  id: true,
  email: true,
  createdAt: true,
  acceptedAt: true,
};

@Injectable()
export class InvitationsService {
  constructor(private readonly prisma: PrismaService) {}

  async list({ page, pageSize }: PageQueryDto): Promise<InvitationsPageDto> {
    const [items, total] = await Promise.all([
      this.prisma.invitation.findMany({
        select: invitationFields,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.invitation.count(),
    ]);
    return { items, total, page, pageSize };
  }

  async create(email: string, invitedById: string): Promise<InvitationDto> {
    const existingUser = await this.prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });
    if (existingUser) {
      throw emailConflict(
        ApiErrorCode.AlreadyRegistered,
        'This person already has an account.',
      );
    }
    try {
      return await this.prisma.invitation.create({
        data: { email, invitedById },
        select: invitationFields,
      });
    } catch (error) {
      if (!isUniqueViolation(error)) throw error;
      throw emailConflict(
        ApiErrorCode.AlreadyInvited,
        'This email is already invited.',
      );
    }
  }

  /** People who already joined keep their account. */
  async remove(id: string): Promise<void> {
    await this.prisma.invitation.delete({
      where: { id },
      select: { id: true },
    });
  }
}

function emailConflict(code: ApiErrorCode, message: string) {
  return new ApiException(HttpStatus.CONFLICT, code, message, [
    { field: 'email', message },
  ]);
}
